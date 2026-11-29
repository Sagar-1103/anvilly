import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '../../hooks/use-theme';
import { PreviewToolbar } from './PreviewToolbar';
import type { DeviceViewport } from '../../types/files';

const WebViewComponent = WebView as any;

interface WebPreviewProps {
  url: string;
}

export function WebPreview({ url }: WebPreviewProps) {
  const { colors } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const webViewRef = useRef<any>(null);
  const [viewport, setViewport] = useState<DeviceViewport>('mobile');
  const [loading, setLoading] = useState(true);

  // Viewport width sizing
  let containerWidth: number | string = '100%';
  if (viewport === 'mobile') {
    containerWidth = Math.min(375, windowWidth - 24);
  } else if (viewport === 'tablet') {
    containerWidth = Math.min(768, windowWidth - 16);
  }

  const isConstrained = viewport !== 'desktop';

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <PreviewToolbar
        url={url}
        viewport={viewport}
        onViewportChange={setViewport}
        onReload={() => webViewRef.current?.reload()}
      />

      <View style={styles.previewStage}>
        <View
          style={[
            styles.webviewContainer,
            isConstrained && {
              width: containerWidth,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 16,
              overflow: 'hidden',
              marginVertical: 12,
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
    width: '100%',
    position: 'relative',
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
