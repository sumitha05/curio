const NAMED: Record<string, string> = { lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", amp: "&" };

/** A saved note as plain text, with its paragraphs and lists kept. */
export function noteText(html: string) {
  return html
    .replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_, items: string) => {
      let count = 0;
      return `\n${items.replace(/<li[^>]*>/gi, () => `\n${++count}. `)}\n`;
    })
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<br\s*\/?>|<\/li>/gi, "\n")
    .replace(/<\/?(p|h[1-6]|blockquote|codeblock|pre|ul|div)\b[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (all, decimal?: string, hex?: string, name?: string) => (name ? (NAMED[name.toLowerCase()] ?? all) : String.fromCodePoint(decimal ? Number(decimal) : parseInt(hex!, 16))))
    .replace(/(^|\n)(•|\d+\.) *\n+/g, "$1$2 ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\n\n(?=(•|\d+\.) )/g, "\n")
    .trim();
}
