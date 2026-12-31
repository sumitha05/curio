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
- `src/lib/session.tsx`: sign-in. It opens the phone's browser, because Google does not allow its sign-in inside apps.
- `src/lib/api.ts`: requests to the website.
