// The words of the welcome. The app has the same file (mobile/src/lib/first-steps.ts).

/** To start from, for someone who can't think of anything right now. */
const LEADS_TO: Record<string, string[]> = {
  "Why cats purr": ["Do tigers purr too?", "How cats talk to people", "Can purring heal bones?"],
  "How octopuses think": ["Do octopuses dream?", "Why octopuses have three hearts", "How octopuses change colour"],
  "Black holes": ["What is inside a black hole?", "Why time slows near a black hole", "How we photographed a black hole"],
  Sourdough: ["What wild yeast is", "Why dough rises", "Who baked the first bread"],
  "Who built Stonehenge": ["How the stones got there", "Why Stonehenge faces the sun", "What Stonehenge was for"],
};
export const IDEAS = Object.keys(LEADS_TO);

/** What one of the ideas could lead to. Nothing for a topic someone came up with. */
export const leadsTo = (title: string) => LEADS_TO[IDEAS.find((idea) => idea.toLowerCase() === title.trim().toLowerCase()) ?? ""] ?? [];

/** A username made from a name: "Maya Rao" becomes maya_rao. Empty when the name has no letters it could use. */
export function handleFrom(name: string) {
  const plain = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .slice(0, 20)
    .replace(/^_+|_+$/g, "");
  return plain.length >= 3 ? plain : "";
}

/** What someone may type as a username. */
export const asHandle = (value: string) => value.replace(/^@|\s/g, "").toLowerCase();

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";
