import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";
import { EnrichedText, type HtmlStyle } from "react-native-enriched-html";
import { font, makeStyles } from "@/lib/theme";

/** The editor and the reader only treat text as formatted when it is wrapped like this. */
export const asDocument = (html: string) => `<html>${html}</html>`;

/** How notes look, both while reading and writing. */
export const useNoteLook = makeStyles((color) => ({
  html: {
    h1: { fontSize: 26, bold: true },
    h2: { fontSize: 21, bold: true },
    h3: { fontSize: 18, bold: true },
    blockquote: { borderColor: color.accent, borderWidth: 3, gapWidth: 12, color: color.soft },
    codeblock: { color: color.ink, borderRadius: 10, backgroundColor: color.chip },
    code: { color: color.ink, backgroundColor: color.chip },
    a: { color: color.accent, textDecorationLine: "underline" },
    ol: { gapWidth: 10, marginLeft: 14, markerColor: color.muted },
    ul: { bulletColor: color.muted, bulletSize: 6, marginLeft: 8, gapWidth: 12 },
    ulCheckbox: { boxSize: 18, gapWidth: 10, marginLeft: 2, boxColor: color.accent },
  } satisfies HtmlStyle,
  text: { fontFamily: font.body, fontSize: 16, lineHeight: 30, color: color.ink },
}));

/** A saved note, to read. `short` can't be selected, for where touching it opens something. */
export function RichText({ html, short }: { html: string; short?: boolean }) {
  const look = useNoteLook();
  return (
    <EnrichedText selectable={!short} style={look.text} htmlStyle={look.html} onLinkPress={({ url }) => (/^https?:/i.test(url) ? WebBrowser.openBrowserAsync(url) : Linking.openURL(url)).catch(() => {})}>
      {asDocument(html)}
    </EnrichedText>
  );
}
