import release from "@/app-release.json";

type Release = { versionCode: number; version: string; notes: string; url: string; size: number };

/** Only a proper https link from the settings. */
const link = (value?: string) => (value?.startsWith("https://") ? value : null);

/** What the phone app checks when it opens: the newest version, how to offer Google sign-in, and where to support Curio and find its code. */
export function GET() {
  // Google's own sign-in screen only works once this app is registered in Google Cloud (see mobile/README.md).
  const nativeGoogle = process.env.AUTH_GOOGLE_NATIVE === "true";
  return Response.json(
    { android: release as Release | null, googleClientId: nativeGoogle ? (process.env.AUTH_GOOGLE_ID ?? null) : null, supportUrl: link(process.env.SUPPORT_URL), sourceUrl: link(process.env.SOURCE_URL) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
