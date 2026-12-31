// Finds links in what is typed or pasted into Quick Capture. The website and the app keep the same copy of this file.

const LINK = /https?:\/\/[^\s<>"“”]+\.[^\s<>"“”]+/i;

/** Takes a link out of text once it is complete: pasted, or typed and followed by a space. `before` is the text until now.
 * A link in the middle of a sentence is found too, but stays in the text. */
export function takeLink(text: string, before = "") {
  const found = text.match(LINK)?.[0];
  if (!found) return null;
  const url = found.replace(found.includes("(") ? /[.,;:!?]+$/ : /[.,;:!?)]+$/, "");
  const pasted = !before.includes(url) && text.length - before.length > 1;
  const typed = before.endsWith(found) && /\s$/.test(text);
  if (!pasted && !typed) return null;
  const at = text.indexOf(url);
  const start = text.slice(0, at).trim();
  const end = text.slice(at + url.length).trim();
  return { url, rest: start && end ? text : start || end };
}

export const siteOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").split(/[/?#]/)[0];
