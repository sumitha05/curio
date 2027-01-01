import "server-only";
import { cookies, headers } from "next/headers";
import { knownZone } from "@/lib/progress";

/** The reader's time zone, which decides where their days begin. The browser tells it with a cookie (components/Zone.tsx). Before that, Vercel's guess is used. */
export async function getZone() {
  const told = (await cookies()).get("zone")?.value;
  return knownZone(told ? decodeURIComponent(told) : ((await headers()).get("x-vercel-ip-timezone") ?? "UTC"));
}
