// Works out the topic a web page is about, from its address or its title.

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", middot: "·", raquo: "»", laquo: "«", eacute: "é", bull: "•" };

function decode(text: string) {
  return text
    .replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (whole, hex, dec, name) => {
      if (name) return NAMED[name.toLowerCase()] ?? whole;
      const code = hex ? parseInt(hex, 16) : Number(dec);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function parse(address: string) {
  try {
    return new URL(address);
  } catch {
    return null;
  }
}

/** Some addresses already name the topic, so there is no need to open the page. */
export function titleFromAddress(address: string): string | null {
  const url = parse(address);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  let topic: string | null = null;
  if (/(^|\.)(wikipedia|wiktionary|wikibooks|wikiquote|wikiversity|wikivoyage)\.org$/.test(host)) {
    topic = url.pathname.match(/^\/(?:wiki|zh-[a-z]+)\/(.+)$/)?.[1] ?? null;
    if (!topic && url.searchParams.get("title")) return url.searchParams.get("title")!.replace(/_/g, " ").trim();
  } else if (/^(www\.)?google\.[a-z.]+$/.test(host) && url.pathname === "/search") {
    return url.searchParams.get("q")?.trim() || null;
  }
  if (!topic) return null;
  try {
    topic = decodeURIComponent(topic);
  } catch {
    // keep it as it is
  }
  return topic.replace(/_/g, " ").trim() || null;
}

function meta(html: string, key: string) {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const name = tag.match(/\b(?:property|name)\s*=\s*["']?([^"'\s>]+)/i)?.[1];
    if (name?.toLowerCase() !== key) continue;
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const value = decode(content?.[1] ?? content?.[2] ?? "");
    if (value) return value;
  }
  return null;
}

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Takes the site's own name off a title: "Black hole | Britannica" becomes "Black hole". */
function withoutSite(title: string, site: string | null, host: string) {
  const parts = title.split(/\s+[|·•»«–—-]\s+|\s*\|\s*/).filter(Boolean);
  const names = [site ? plain(site) : "", ...host.split(".").filter((part) => part.length > 2 && part !== "www").map(plain)].filter(Boolean);
  const isSite = (part: string) => {
    const p = plain(part);
    return p !== "" && names.some((name) => p === name || (name.length > 3 && p.startsWith(name)) || (p.length > 3 && name.startsWith(p)));
  };
  let start = 0;
  let end = parts.length;
  while (end - start > 1 && isSite(parts[end - 1])) end--;
  while (end - start > 1 && isSite(parts[start])) start++;
  if (start === 0 && end === parts.length) return title;
  // Cut from the original so the separators inside the title are kept.
  const from = title.indexOf(parts[start]);
  const last = parts[end - 1];
  return title.slice(from, title.lastIndexOf(last) + last.length).trim();
}

export function titleFromHtml(html: string, address: string): string | null {
  const host = parse(address)?.hostname.toLowerCase() ?? "";
  const raw = meta(html, "og:title") ?? meta(html, "twitter:title") ?? decode(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  if (!raw || /^(just a moment|access denied|attention required|are you a robot|page not found|404\b|before you continue)/i.test(raw)) return null;
  return withoutSite(raw, meta(html, "og:site_name"), host).slice(0, 200) || null;
}

/** A guess from the address, for sites that don't let apps read them: ".../science/black-hole" is "Black hole". */
export function titleFromSlug(address: string): string | null {
  const last = parse(address)?.pathname.split("/").filter(Boolean).pop() ?? "";
  let words = last;
  try {
    words = decodeURIComponent(last);
  } catch {
    // keep it as it is
  }
  words = words
    .replace(/\.[a-z]{2,5}$/i, "")
    .split(/[-_+\s]+/)
    .filter((word, i, all) => word && !(all.length > 1 && (/^\d{5,}$/.test(word) || (/^[0-9a-f]{8,}$/i.test(word) && /\d/.test(word)))))
    .join(" ");
  if (!/\p{L}{3}/u.test(words) || (!words.includes(" ") && /\d/.test(words)) || words.length > 120) return null;
  return words[0].toUpperCase() + words.slice(1);
}

/** The topic of a page, or null if the page can't be read. Never throws. */
export async function findTitle(address: string): Promise<string | null> {
  const known = titleFromAddress(address);
  if (known) return known;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 8000);
  try {
    const response = await fetch(address, { signal: abort.signal, headers: { Accept: "text/html" }, credentials: "omit" });
    const final = response.url || address;
    // Short links (w.wiki, share.google) lead to an address that names the topic.
    const named = titleFromAddress(final);
    if (named) return named;
    const readable = response.ok && /html/i.test(response.headers.get("content-type") ?? "");
    return (readable && titleFromHtml(await response.text(), final)) || titleFromSlug(final);
  } catch {
    return titleFromSlug(address);
  } finally {
    clearTimeout(timer);
  }
}

/** Splits text shared from another app into a link and a note. */
export function readShare(text: string) {
  const url = text.match(/https?:\/\/[^\s<>"“”]+/)?.[0] ?? "";
  const words = text.replace(url, "").trim();
  const quote = words.match(/^["“]([\s\S]+)["”]$/)?.[1]?.trim();
  return { url, words: quote ?? words };
}

/** Whether shared words are only the topic's name ("Black hole - Wikipedia"), so they needn't be kept as a note. */
export function repeatsTitle(words: string, title: string) {
  if (plain(words) === plain(title)) return true;
  const rest = words.toLowerCase().startsWith(title.toLowerCase()) ? words.slice(title.length) : "";
  return /^\s*[|·–—-]\s/.test(rest) && rest.length < 40;
}
