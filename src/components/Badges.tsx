import { BadgeCheck, Feather, FlaskConical, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ConceptStatus } from "@/db/schema";
import { TYPES, type TypedStatus } from "@/lib/types";

export const TYPE_LOOKS: Record<TypedStatus, { Icon: LucideIcon; look: string }> = {
  verified: { Icon: BadgeCheck, look: "bg-verified text-verified-tint" },
  proposed: { Icon: FlaskConical, look: "bg-proposed text-proposed-tint" },
  personal: { Icon: Feather, look: "bg-personal text-personal-tint" },
};

/** A topic's type. Nothing when it has none. */
export function TypeBadge({ status }: { status: string }) {
  const type = TYPES.find(({ value }) => value === status);
  if (!type) return null;
  const { Icon, look } = TYPE_LOOKS[type.value];
  return (
    <span className={`inline-flex flex-none items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${look}`}>
      <Icon aria-hidden="true" size={12} />
      {type.label}
    </span>
  );
}

/** The colour of a topic's card: someone's own view stands apart from everything else. */
export const cardColor = (topic: { isMaster: boolean; status: ConceptStatus }) => (topic.status === "personal" ? "bg-personal-tint" : topic.isMaster ? "bg-tint" : "");

/** What a topic is and how it is tagged, in one line. Tags are plain text where the whole card is already a link. */
export function Badges({ isMaster, status, tags, linked }: { isMaster?: boolean; status: string; tags: string[]; linked?: boolean }) {
  if (!isMaster && status === "unverified" && tags.length === 0) return null;
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      {isMaster && <span className="text-xs font-semibold text-accent">Master topic</span>}
      <TypeBadge status={status} />
      {tags.map((tag) =>
        linked ? (
          <Link key={tag} href={`/concepts?tag=${encodeURIComponent(tag)}`} className="text-xs text-muted hover:text-accent">
            #{tag}
          </Link>
        ) : (
          <span key={tag} className="text-xs text-muted">
            #{tag}
          </span>
        ),
      )}
    </span>
  );
}
