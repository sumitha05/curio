// The type tag of a topic, and how lists are filtered and sorted. "unverified" is what a topic without a type has.
import type { ConceptStatus } from "@/db/schema";

export type TypedStatus = Exclude<ConceptStatus, "unverified">;
export const TYPES: { value: TypedStatus; label: string }[] = [
  { value: "verified", label: "Verified" },
  { value: "proposed", label: "Proposed" },
  { value: "personal", label: "Personal view" },
];

export const SORTS = [
  { value: "recent", label: "Last changed" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "A to Z" },
] as const;
export const KIND_FILTERS = [
  { value: "", label: "All" },
  { value: "master", label: "Master" },
  { value: "child", label: "Child" },
] as const;
export const TYPE_FILTERS = [{ value: "", label: "Any type" }, ...TYPES, { value: "unverified", label: "No type" }];
