import Link from "next/link";
import { ConceptFields } from "@/components/ConceptFields";
import { CreateForm } from "@/components/CreateForm";
import { listTags } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";
import { PageTransition } from "@/components/PageTransition";

export default async function NewConceptPage() {
  const knownTags = await listTags(await requireUserId());
  return (
    <PageTransition>
      <CreateForm className="flex max-w-2xl flex-col gap-5 p-6 md:p-8">
        <h1 className="display text-[35px] leading-[43px]">New concept</h1>
        <ConceptFields knownTags={knownTags} />
        <div className="flex gap-3">
          <button type="submit" className="btn btn-primary">
            Save concept
          </button>
          <Link href="/concepts" transitionTypes={["nav-back"]} className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </CreateForm>
    </PageTransition>
  );
}
