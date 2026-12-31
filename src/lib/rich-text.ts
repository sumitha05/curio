import "server-only";
import sanitizeHtml from "sanitize-html";

// Notes are kept as a small, flat kind of HTML that the phone's editor reads and writes. The website's editor
// is set up to use the same (components/RichEditor.tsx). Everything passes through here before it is saved.

const MAX_LENGTH = 100_000;

export function cleanNote(html: string) {
  const inner = html.slice(0, MAX_LENGTH).replace(/<\/?html>/g, "");
  const clean = sanitizeHtml(inner, {
    allowedTags: ["p", "br", "b", "i", "u", "s", "code", "codeblock", "blockquote", "h1", "h2", "h3", "ul", "ol", "li", "a"],
    allowedAttributes: { a: ["href"], ul: [{ name: "data-type", values: ["checkbox"] }], li: ["checked"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: { strong: "b", em: "i", del: "s", strike: "s", h4: "h3", h5: "h3", h6: "h3" },
  })
    .replace(/<li checked="[^"]*">/g, "<li checked>")
    .replace(/<li( checked)?><p>([\s\S]*?)<\/p><\/li>/g, "<li$1>$2</li>")
    .replace(/>\s*\n\s*</g, "><") // the phone puts each block on its own line
    .replace(/<p><\/p>|<br ?\/>/g, "<br>")
    .trim()
    .replace(/(<br>)+$/, ""); // the website's editor keeps an empty line at the end
  return textOf(clean) ? clean : "";
}

/** The words of a note, without its formatting. */
export const textOf = (html: string) => sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).trim();

/** Turns plain text into a note. */
export const fromPlainText = (text: string) =>
  text
    .trim()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .split(/\r?\n/)
    .map((line) => (line.trim() ? `<p>${line}</p>` : "<br>"))
    .join("");
