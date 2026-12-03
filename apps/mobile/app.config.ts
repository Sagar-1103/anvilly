import fs from 'node:fs';
import path from 'node:path';
import type { ConfigContext, ExpoConfig } from 'expo/config';

function normalizeIosUrlScheme(raw?: string): string {
  const value = raw?.trim();
  if (!value) {
    return 'com.googleusercontent.apps.anvilly-placeholder';
  }
  if (value.startsWith('com.googleusercontent.apps.')) {
    return value;
  }
  if (value.endsWith('.apps.googleusercontent.com')) {
    const clientIdPrefix = value.replace(/\.apps\.googleusercontent\.com$/, '');
    return `com.googleusercontent.apps.${clientIdPrefix}`;
  }
  return value;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = normalizeIosUrlScheme(
    process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME
  );
  const localGoogleServicesPath = path.resolve(__dirname, 'google-services.json');
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON?.trim() ||
    (fs.existsSync(localGoogleServicesPath) ? './google-services.json' : undefined);

  return {
    ...config,
    name: config.name ?? 'Anvilly',
    slug: config.slug ?? 'anvilly',
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    plugins: [
      ...(config.plugins ?? []),
      [
        '@react-native-google-signin/google-signin',
        { iosUrlScheme },
      ],
    ],
  };
};
