import { TagInput } from "@/components/TagInput";
import { TopicKind } from "@/components/TopicKind";
import { TypeTag } from "@/components/TypeTag";

/** The fields of a new concept. */
export function ConceptFields({ knownTags }: { knownTags: string[] }) {
  return (
    <>
      <TopicKind />
      <TypeTag />
      <div className="flex flex-col gap-2">
        <label htmlFor="title" className="font-semibold">
          What did you find?
        </label>
        <input id="title" name="title" required autoFocus autoComplete="off" className="field !min-h-14 text-xl font-medium" />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="shortDescription" className="label">
          Short note <span className="text-muted">· optional</span>
        </label>
        <textarea id="shortDescription" name="shortDescription" rows={2} placeholder="What is it, in your own words?" className="field py-3" />
      </div>
      <TagInput known={knownTags} />
    </>
  );
}
