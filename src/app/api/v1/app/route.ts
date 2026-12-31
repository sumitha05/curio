import release from "@/app-release.json";

type Release = { versionCode: number; version: string; notes: string; url: string; size: number };

/** What the phone app checks when it opens: the newest version, and how to offer Google sign-in. */
export function GET() {
  // Google's own sign-in screen only works once this app is registered in Google Cloud (see mobile/README.md).
  const nativeGoogle = process.env.AUTH_GOOGLE_NATIVE === "true";
  return Response.json(
    { android: release as Release | null, googleClientId: nativeGoogle ? (process.env.AUTH_GOOGLE_ID ?? null) : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
