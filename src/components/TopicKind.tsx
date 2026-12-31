import { Segments } from "@/components/Segments";

export type Kind = "master" | "child" | "later";

const KINDS: { value: Kind; label: string; hint: string }[] = [
  { value: "master", label: "Master topic", hint: "Where an exploration starts" },
  { value: "child", label: "Child topic", hint: "Found along the way" },
  { value: "later", label: "Explore later", hint: "Goes to your Rabbit Holes" },
];

/** The Master / Child toggle, submitted under `kind`. `compact` leaves out the explanations, and `later` adds saving to the Rabbit Holes. */
export function TopicKind({ kind = "child", compact, later, onChange }: { kind?: Kind; compact?: boolean; later?: boolean; onChange?: (kind: Kind) => void }) {
  const options = KINDS.filter(({ value }) => later || value !== "later").map((option) => (compact ? { value: option.value, label: option.label } : option));
  return <Segments name="kind" label="Topic type" bare={compact} options={options} initial={kind} onChange={onChange} />;
}
