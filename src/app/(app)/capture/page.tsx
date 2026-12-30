import { and, eq } from "drizzle-orm";
import { CaptureForm } from "@/components/CaptureForm";
import { getDb } from "@/db";
import { concepts } from "@/db/schema";
import { requireUserId } from "@/lib/user";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CapturePage({ searchParams }: PageProps<"/capture">) {
  const userId = await requireUserId();
  const { saved, added, n, from } = await searchParams;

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
    <div className="flex min-h-full items-center justify-center p-4 md:p-12">
      <div className="flex w-full max-w-xl flex-col gap-5 rounded-[20px] bg-panel p-6 md:p-8">
        <h1 className="display text-[30px] leading-[38px]">Quick Capture</h1>
        {name && (
          <p role="status" className="rounded-[4px] bg-raised px-4 py-3 text-soft">
            {added ? `Added to “${name}”.` : `Saved “${name}”.`} What’s next?
          </p>
        )}
        {/* The key resets the form after "Save and add another". */}
        <CaptureForm key={`${n}`} exploring={exploring} />
      </div>
    </div>
  );
}
