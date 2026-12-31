import { TopicKind } from "@/components/TopicKind";
import { CONCEPT_STATUSES, type ConceptStatus } from "@/db/schema";

const STATUS_LABELS: Record<ConceptStatus, string> = {
  unverified: "Unverified",
  verified: "Verified",
  proposed: "Proposed",
  personal: "Personal interpretation",
};

type Values = { title?: string; shortDescription?: string; detailedNotes?: string; status?: ConceptStatus; isMaster?: boolean };

export function ConceptFields({ values = {}, full }: { values?: Values; full: boolean }) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor="title" className="font-semibold">
          What did you find?
        </label>
        <input id="title" name="title" required autoFocus={!values.title} defaultValue={values.title} className="field !min-h-14 text-xl font-medium" />
      </div>
      <TopicKind isMaster={values.isMaster} />
      <div className="flex flex-col gap-2">
        <label htmlFor="shortDescription" className="label">
          Short note <span className="text-muted">· optional</span>
        </label>
        <textarea id="shortDescription" name="shortDescription" rows={2} defaultValue={values.shortDescription} placeholder="What is it, in your own words?" className="field py-3" />
      </div>
      {full && (
        <>
          <div className="flex flex-col gap-2">
            <label htmlFor="detailedNotes" className="label">
              Detailed notes <span className="text-muted">· optional</span>
            </label>
            <textarea id="detailedNotes" name="detailedNotes" rows={10} defaultValue={values.detailedNotes} className="field py-3 leading-6" />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="status" className="label">
              How sure is this?
            </label>
            <select id="status" name="status" defaultValue={values.status ?? "unverified"} className="field">
              {CONCEPT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
    </>
  );
}
