import { Capture } from "@/components/Capture";
import { PageTransition } from "@/components/PageTransition";

export default function CapturePage({ searchParams }: PageProps<"/capture">) {
  return (
    <PageTransition>
      <div className="mx-auto max-w-xl p-6 pt-17 md:p-12">
        <Capture searchParams={searchParams} />
      </div>
    </PageTransition>
  );
}
