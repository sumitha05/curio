import { Check, Trash2 } from "lucide-react-native";
import { View } from "react-native";
import { DotArt } from "@/components/Dots";
import { Button, Title, Txt } from "@/components/ui";
import { api, type GraphNode } from "@/lib/api";
import { useColor } from "@/lib/theme";
import { useAction } from "@/lib/use-action";

/** Says which topics someone new didn't add themselves, and what to do with them. The website has the same card (in GraphView). */
export function Examples({ concepts, onChange }: { concepts: GraphNode[]; onChange: () => void }) {
  const color = useColor();
  const keeping = useAction();
  const clearing = useAction();
  const samples = concepts.filter((c) => c.isSample);
  const holes = samples.every((c) => c.exploreLater);
  const error = clearing.error ?? keeping.error;
  return (
    <View style={{ flexDirection: "row", overflow: "hidden", borderRadius: 22, backgroundColor: color.panel }}>
      <View style={{ width: 92, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: color.tint }}>
        <DotArt words="The Voynich manuscript" form="hole" width={92} height={176} gap={8} color={color.accent} />
      </View>
      <View style={{ flex: 1, gap: 3, padding: 14 }}>
        <Title size={23} style={{ lineHeight: 27 }}>{!holes ? "Some examples to start" : samples.length === 1 ? "A Rabbit Hole to start" : "Two Rabbit Holes to start"}</Title>
        <Txt size={13} tone={error ? "personal" : "soft"} accessibilityLiveRegion="polite" style={{ lineHeight: 19 }}>
          {error ?? (holes ? "Curious things to look into later. We picked these, so keep them or clear them out." : "We added these to show how Curio works. Keep them or clear them out.")}
        </Txt>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
          <Button look="tinted" icon={<Check color={color.accent} size={17} />} title="Keep" busy={keeping.busy} disabled={clearing.busy} onPress={() => keeping.run(() => api("/samples", "PATCH", {})).then((ok) => void (ok && onChange()))} style={{ flex: 1, minHeight: 44, gap: 6, paddingHorizontal: 8 }} />
          <Button icon={<Trash2 color={color.ink} size={16} />} title="Remove" busy={clearing.busy} disabled={keeping.busy} onPress={() => clearing.run(() => api("/samples", "DELETE")).then((ok) => void (ok && onChange()))} style={{ flex: 1, minHeight: 44, gap: 6, paddingHorizontal: 8 }} />
        </View>
      </View>
    </View>
  );
}
