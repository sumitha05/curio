import release from "@/app-release.json";
import { supportLinks } from "@/lib/support";

type Release = { versionCode: number; version: string; notes: string; url: string; size: number };

/** What the phone app checks when it opens: the newest version, how to offer Google sign-in, where to support Curio and find its code, and who to write to. */
export function GET() {
  // Google's own sign-in screen only works once this app is registered in Google Cloud (see mobile/README.md).
  const nativeGoogle = process.env.AUTH_GOOGLE_NATIVE === "true";
  const { support, source } = supportLinks();
  return Response.json(
    { android: release as Release | null, googleClientId: nativeGoogle ? (process.env.AUTH_GOOGLE_ID ?? null) : null, supportUrl: support, sourceUrl: source, contactEmail: process.env.CONTACT_EMAIL || null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
