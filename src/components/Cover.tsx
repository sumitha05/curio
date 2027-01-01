import { DotArt } from "@/components/Dots";
import type { ConceptStatus } from "@/db/schema";
import { DOT_SET } from "@/lib/halftone";

export type Covered = { title: string; image?: string | null; dots?: string | null; status: ConceptStatus; isMaster: boolean; exploreLater?: boolean };

/** Someone's own view is pink, Master topics are blue, and the rest stays quiet. A Rabbit Hole is a blue spiral. */
const look = ({ status, isMaster, exploreLater }: Covered) => (exploreLater ? "bg-panel text-accent" : status === "personal" ? "bg-personal-tint text-personal" : isMaster ? "bg-tint text-accent" : "bg-raised text-muted");

/** A topic's image, or dots when it has none: a pattern from the set, or else its own. `className` gives it its size. */
export function Cover({ topic, gap, className = "" }: { topic: Covered; gap?: number; className?: string }) {
  const chosen = DOT_SET.find(({ id }) => id === topic.dots);
  return (
    <div className={`relative overflow-hidden ${topic.image ? "bg-raised" : look(topic)} ${className}`}>
      {topic.image ? (
        // Private pictures are served by our own route, so the image optimizer can't fetch them.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/images/${topic.image}`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      ) : (
        <DotArt words={chosen?.words ?? topic.title} form={chosen?.form ?? (topic.exploreLater ? "hole" : undefined)} gap={gap} />
      )}
    </div>
  );
}
