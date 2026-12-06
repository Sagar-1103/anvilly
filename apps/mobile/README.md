# Anvilly Mobile

Native iOS and Android client for **Anvilly**, built with **Expo SDK 58** (`expo-router`) and **React Native 0.88**. Generate web and Expo mobile applications from prompts, answer interactive `Design Decision` Q&A cards, stream live agent tool actions, test apps in real time, inspect code, and trigger standalone EAS Android builds directly from your phone.

Demo Video: [YouTube Demo](https://youtu.be/6sNOzO7ARVs?si=fLzNEGlwbAeoV0Ez)

https://github.com/user-attachments/assets/21ee7358-5df4-4889-aad4-fddf16854b1a

---

## Features

- **Projects & Create Flow**: Filter projects (`All`, `Web`, `Mobile`), search sandboxes, randomize or pick prompt templates, and select between **OpenAI**, **DeepSeek**, and **OpenRouter** via your encrypted **API Key Vault**.
- **Real-Time SSE Chat & Interactive Q&A**: Uses `expo/fetch` (`ReadableStream`) for incremental SSE streaming of assistant text, grouped tool actions (`ActionGroupCard`), and `Design Decision` Q&A cards (`QnACard`) with custom answers.
- **Live Web & Expo Previews**:
  - **Web Apps**: Embedded mobile `WebPreview` (`react-native-webview`) that auto-reloads when the sandbox dev server restarts (`restart_project`).
  - **Expo Mobile Apps**: `ExpoPreview` with scannable QR code, one-tap `Open in Expo Go` (`exps://` tunnel), and shortcut to **Cloud Builds**.
- **Code Explorer & Viewer**: Browse the sandbox file tree, filter files, inspect syntax-formatted code with word wrap, search, and copy actions.
- **Cloud Builds (EAS APK / AAB)**: Save your Expo token, trigger cloud Android `APK`/`AAB` builds, track live build status, cancel builds, and download finished artifacts.
- **Offline Support & Action Queue**: MMKV-backed local cache for projects, chat history, and builds, plus automatic background queueing and foreground session reconciliation.
- **Push Notifications & OTA Updates**: `expo-notifications` alerts for build results, agent completion, and Q&A input, plus `expo-updates` in-app update modal.

---


## Environment & Firebase Setup

1. Create `apps/mobile/.env` from [.env.example](./.env.example):

   ```env
   EXPO_PUBLIC_WEB_URL=http://10.0.2.2:3000
   EXPO_PUBLIC_BACKEND_URL=http://10.0.2.2:3001

   # Public OAuth Client IDs (optional)
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your_google_web_client_id
   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your_google_ios_client_id
   EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME=com.googleusercontent.apps.your_google_ios_client_prefix
   EXPO_PUBLIC_GITHUB_CLIENT_ID=your_mobile_github_client_id
   EXPO_PUBLIC_DISCORD_CLIENT_ID=your_discord_client_id
   ```

   *(On a physical device over Wi-Fi, replace `10.0.2.2` with your machine's LAN IP or deployed HTTPS URLs.)*

2. **Android Push & Google Sign-In**: Place your Firebase `google-services.json` inside `apps/mobile/` (configured for package `com.anvilly.app` in the Expo app config), and configure your FCM V1 service account in EAS credentials if using cloud builds with push notifications.

---

## Development Commands

Run from `apps/mobile`:

```bash
# Start Expo with cleared Metro cache
bun run dev

# Launch directly on Android / iOS / Web
bun run android
bun run ios
bun run web

# Typecheck
bunx tsc --noEmit
```

---

## EAS Builds & OTA Updates

Always run EAS commands from inside `apps/mobile` so its `preview` APK and `production` EAS build profiles are used:

```bash
cd apps/mobile

# Build an internal Android preview APK
bunx eas-cli build --platform android --profile preview

# Build a production-channel Android APK (for direct device/emulator install)
bun run build:prod:apk

# Build a production Android App Bundle (.aab) for Play Store
bun run build:prod

# Publish a JS/TS OTA update to the preview channel
bunx eas-cli update --branch preview --message "your update summary"
```

* **OTA Update (`eas update`)** is enough for pure JS/TS changes when the installed app already shares the same Expo SDK and `version` (`runtimeVersion` policy `appVersion`).
* **Native Rebuild (`eas build`)** is required whenever native dependencies, `app.json` native config (such as Android manifest settings), or the app `version` changes.

### Required (Forced) OTA Updates

The mobile app supports blocking/required OTA updates (hides **Later**, blocks backdrop/back dismissal, and shows **Required Update Ready** → **Restart to Update**).

To publish a required OTA update:

1. Temporarily set `forceUpdate` (and optional `releaseNotes`) under `expo.extra` in [app.json](./app.json) (or via [app.config.ts](./app.config.ts)):

   ```json
   "extra": {
     "forceUpdate": true,
     "releaseNotes": "Critical fix for streaming and Q&A. Please restart to continue."
   }
   ```

2. Publish the update from `apps/mobile`:

   ```bash
   cd apps/mobile
   bunx eas-cli update --branch preview --message "critical fix"
   ```

   *(Use `--branch production` when targeting production builds.)*

3. **Reset `forceUpdate`** (remove it or set it back to `false` in [app.json](./app.json)) after publishing so future routine updates remain optional.
