import { StackPage } from "@/components/StackPage";
import { StillBrain } from "@/components/StillBrain";
import { supportLinks } from "@/lib/support";
import { requireUserId } from "@/lib/user";

/** How to help Curio, for those who want to. Nothing depends on it. */
export default async function SupportPage() {
  await requireUserId();
  const { support, source } = supportLinks();
  return (
    <StackPage title="Support Curio" back="/profile">
      <StillBrain />
      <div className="flex flex-col gap-2">
        <h2 className="display text-4xl">Curio is free</h2>
        <p className="text-base leading-6 text-soft">Everything in it is open to everyone, and nothing is held back. If you enjoy it and want to help keep it running, you can chip in. If not, that’s fine too.</p>
      </div>
      {support && <a href={support} target="_blank" rel="noreferrer" className="btn btn-primary min-h-12">Support Curio</a>}
      {source && <a href={source} target="_blank" rel="noreferrer" className="btn btn-outline min-h-12">See how it’s made</a>}
    </StackPage>
  );
}
