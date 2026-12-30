import Link from "next/link";
import { createConcept } from "@/app/actions";
import { ConceptFields } from "@/components/ConceptFields";

export default function NewConceptPage() {
  return (
    <form action={createConcept} className="flex max-w-2xl flex-col gap-5 p-6 md:p-8">
      <h1 className="display text-[35px] leading-[43px]">New concept</h1>
      <ConceptFields full />
      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary">
          Save concept
        </button>
        <Link href="/concepts" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
