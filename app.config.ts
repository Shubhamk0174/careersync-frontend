import type { ConfigContext, ExpoConfig } from 'expo/config';

function deriveIosUrlScheme(iosClientId?: string): string {
  const trimmed = iosClientId?.trim() || '';
  if (trimmed.endsWith('.apps.googleusercontent.com')) {
    const prefix = trimmed.slice(0, -'.apps.googleusercontent.com'.length);
    if (prefix) {
      return `com.googleusercontent.apps.${prefix}`;
    }
  }
  if (trimmed.startsWith('com.googleusercontent.apps.')) {
    return trimmed;
  }
  return 'com.googleusercontent.apps.REPLACE_WITH_IOS_CLIENT_ID';
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = deriveIosUrlScheme(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID);

  const plugins = (config.plugins ?? []).map((entry) => {
    const pluginName = Array.isArray(entry) ? entry[0] : entry;
    if (pluginName === '@react-native-google-signin/google-signin') {
      return [
        '@react-native-google-signin/google-signin',
        { iosUrlScheme },
      ] as [string, { iosUrlScheme: string }];
    }
    return entry;
  });

  return {
    ...config,
    name: config.name ?? 'CareerSync',
    slug: config.slug ?? 'careersync',
    plugins,
  };
};
