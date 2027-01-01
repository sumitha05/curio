// What to do with words that were spoken. The website and the app keep the same copy of this file.

/** Joins pieces of speech, or adds them after what is already written. */
export const join = (before: string, words: string) => (before && words && !/\s$/.test(before) ? `${before} ${words.trim()}` : before + words.trim());

const OPENINGS = /^(?:so|okay|ok|um+|uh+|hey|note to self|today i learned|i (?:just )?(?:learned|read|heard|found out|remembered|realised|realized)|i was (?:just )?(?:thinking|reading|wondering)|i(?:'m| am) thinking|remember|did you know)\b[\s,:]*(?:(?:about|that)\b\s*)?/i;
const LOOSE_END = /\s+(?:a|an|the|of|and|or|but|to|in|on|at|for|with|from|by|is|are|was|were|that|which|who|how|why|because|its|their|has|have|can)$/i;

function withoutOpening(words: string) {
  let rest = words.trim();
  for (let before = ""; before !== rest; ) {
    before = rest;
    rest = rest.replace(OPENINGS, "");
  }
  return rest;
}

/** A name for a topic from the first words said about it: those before the first pause, if they say enough. */
export function nameFrom(words: string, beforePause = "") {
  const first = withoutOpening(beforePause);
  let name = (/\S\s+\S/.test(first) ? first : withoutOpening(words) || words.trim()).split(/[.!?\n]/)[0].split(/\s+/).slice(0, 6).join(" ").slice(0, 60);
  while (LOOSE_END.test(name)) name = name.replace(LOOSE_END, "");
  name = name.replace(/[\s,;:–—-]+$/, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}
