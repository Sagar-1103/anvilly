import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '../../hooks/use-theme';
import { PreviewToolbar } from './PreviewToolbar';

const WebViewComponent = WebView as any;

interface WebPreviewProps {
  url: string;
}

export function WebPreview({ url }: WebPreviewProps) {
  const { colors, isDark } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const webViewRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);

  const containerWidth = Math.min(375, windowWidth - 24);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <PreviewToolbar
        url={url}
        onReload={() => webViewRef.current?.reload()}
      />

      <View style={styles.previewStage}>
        <View
          style={[
            styles.webviewContainer,
            {
              width: containerWidth,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 18,
              overflow: 'hidden',
              marginVertical: 12,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: isDark ? 0.45 : 0.12,
              shadowRadius: 18,
              elevation: 6,
            },
          ]}
        >
          <WebViewComponent
            ref={webViewRef}
            source={{ uri: url }}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            scalesPageToFit={false}
            startInLoadingState={false}
          />

          {loading && (
            <View
              style={[
                styles.loadingOverlay,
                { backgroundColor: colors.background },
              ]}
            >
              <ActivityIndicator size="small" color={colors.primary} />
              <Text
                style={[styles.loadingLabel, { color: colors.textSecondary }]}
              >
                Loading preview...
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  previewStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webviewContainer: {
    flex: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
});
