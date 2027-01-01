import { and, eq } from "drizzle-orm";
import { CaptureForm } from "./CaptureForm";
import { getDb } from "@/db";
import { concepts } from "@/db/schema";
import { listTags } from "@/lib/concepts";
import { requireUserId } from "@/lib/user";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The Quick Capture form, shown as a sheet over the current page or as a page of its own. */
export async function Capture({ searchParams }: Pick<PageProps<"/capture">, "searchParams">) {
  const userId = await requireUserId();
  const { saved, added, n, from, first } = await searchParams;

  // Keep the topic being explored selected between captures.
  let exploring = null;
  if (typeof from === "string" && UUID.test(from)) {
    const db = await getDb();
    [exploring = null] = await db
      .select({ id: concepts.id, title: concepts.title })
      .from(concepts)
      .where(and(eq(concepts.id, from), eq(concepts.userId, userId)));
  }
  const name = typeof added === "string" ? added : typeof saved === "string" ? saved : null;
  return (
    <div className="flex flex-col gap-5">
      <h1 className="display text-[30px] leading-[38px]">Quick Capture</h1>
      {first && !name && <p className="-mt-2 text-soft">You haven’t added anything yet. Add your first note.</p>}
      {name && (
        <p role="status" className="notice">
          {added ? `Added to “${name}”.` : `Saved “${name}”.`} What’s next?
        </p>
      )}
      {/* The key resets the form after "Save and add another". */}
      <CaptureForm key={`${n}`} exploring={exploring} knownTags={await listTags(userId)} />
    </div>
  );
}
