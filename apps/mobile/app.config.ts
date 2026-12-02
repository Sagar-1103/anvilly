import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme =
    process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME ||
    'com.googleusercontent.apps.anvilly-placeholder';

  return {
    ...config,
    name: config.name ?? 'Anvilly',
    slug: config.slug ?? 'anvilly',
    plugins: [
      ...(config.plugins ?? []),
      [
        '@react-native-google-signin/google-signin',
        { iosUrlScheme },
      ],
    ],
  };
};
