import React, { useEffect, useRef, useState } from 'react';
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
  refreshTick?: number;
  isActive?: boolean;
}

export function WebPreview({
  url,
  refreshTick = 0,
  isActive = true,
}: WebPreviewProps) {
  const { colors, isDark } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const webViewRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const lastReloadedTickRef = useRef(refreshTick);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transientRetriesRef = useRef(0);

  const containerWidth = Math.min(375, windowWidth - 24);

  useEffect(() => {
    return () => {
      if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (refreshTick <= lastReloadedTickRef.current) return;
    if (!isActive) return;

    const wasImmediateSwitch = true;
    lastReloadedTickRef.current = refreshTick;
    transientRetriesRef.current = 0;

    if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
    // Give PM2/Bun a brief moment if restart_project just fired while already viewing Preview
    reloadTimerRef.current = setTimeout(
      () => {
        reloadTimerRef.current = null;
        webViewRef.current?.reload();
      },
      wasImmediateSwitch ? 900 : 0
    );
  }, [refreshTick, isActive]);

  const scheduleTransientRetry = () => {
    if (transientRetriesRef.current >= 2) return;
    transientRetriesRef.current += 1;
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    retryTimerRef.current = setTimeout(() => {
      retryTimerRef.current = null;
      webViewRef.current?.reload();
    }, 1500);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <PreviewToolbar
        url={url}
        onReload={() => {
          transientRetriesRef.current = 0;
          webViewRef.current?.reload();
        }}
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
            onLoadEnd={() => {
              setLoading(false);
            }}
            onLoad={() => {
              transientRetriesRef.current = 0;
            }}
            onError={() => {
              scheduleTransientRetry();
            }}
            onHttpError={(e: any) => {
              const status = e?.nativeEvent?.statusCode;
              if (typeof status === 'number' && status >= 500) {
                scheduleTransientRetry();
              }
            }}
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
