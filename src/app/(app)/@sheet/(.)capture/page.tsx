import { Capture } from "@/components/Capture";
import { Sheet } from "@/components/Sheet";

// Opening Quick Capture from inside Curio shows it over the current page.
export default function CaptureSheet({ searchParams }: PageProps<"/capture">) {
  return (
    <Sheet path="/capture" label="Quick Capture">
      <Capture searchParams={searchParams} />
    </Sheet>
  );
}
