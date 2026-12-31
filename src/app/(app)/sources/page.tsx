import { ComingSoon } from "@/components/ComingSoon";
import { PageTransition } from "@/components/PageTransition";

export default function SourcesPage() {
  return (
    <PageTransition>
      <ComingSoon title="Sources" milestone="Later">
        The source library. Links you add in Quick Capture are already saved and shown on each concept.
      </ComingSoon>
    </PageTransition>
  );
}
