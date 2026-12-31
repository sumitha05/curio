# Curio for Android and iOS

An Expo (React Native) app. It uses the same accounts and data as the website, through `/api/v1`.

## Run it while developing

```bash
npm install
npm run android   # builds the app, installs it on a connected phone or emulator, and starts the dev server
npm start         # afterwards: just the dev server, on port 8082
```

Curio does not run in Expo Go: sign-in and "share to Curio" need its own build. Building needs Android Studio, with
`ANDROID_HOME` set to `~/Library/Android/sdk` and `JAVA_HOME` set to the Java that ships inside Android Studio.

The app talks to the live site. To use another server, set `EXPO_PUBLIC_SITE_URL`.

## Where things are

- `app.json`: name, icon, app ID and permissions. The `android` and `ios` folders are generated from it, so don't edit them.
- `src/app`: one file per screen.
- `src/lib/session.tsx`: sign-in. Google uses the phone's own account picker once it is set up (below). Otherwise the browser opens.
- `src/lib/theme.tsx`: the light and dark colours. The website has the same ones in `src/app/globals.css`.
- `src/lib/update.tsx`: looks for a new version, downloads it and opens Android's installer.
- `src/lib/api.ts`: requests to the website.

## Release a new version

1. Raise `version` and `versionCode` in `app.json`.
2. Run `npm run release -- "What's new, in a sentence or two."` It builds and signs the app, copies it to Downloads, uploads it
   and writes `src/app-release.json` for the website.
3. Commit and push. Once the site is live, phones show the update the next time Curio opens.

Releases are signed with Curio's own key, kept outside the project in `~/Documents/Curio signing key`. Keep a backup:
without it, installed apps can't be updated.

The app installs its own updates, which Google Play does not allow. Before publishing there, remove `src/lib/update.tsx`,
its pop-up and the `REQUEST_INSTALL_PACKAGES` permission: Play updates apps itself.

## Turn on Google's account picker

1. In Google Cloud, open the same project as the website's sign-in, then create an OAuth client of type **Android** with package
   `app.curio.mobile` and the signing key's SHA-1: `25:86:CC:C3:55:72:1E:B4:A1:70:EC:A9:A4:A1:92:C1:2A:83:33:4C`.
2. In Vercel, set `AUTH_GOOGLE_NATIVE` to `true` and redeploy. The app doesn't need a new version.

Google Play signs apps with its own key, so a Play release needs a second Android client with the SHA-1 shown in Play Console.
