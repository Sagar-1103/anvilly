import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, MessageSquare, Eye, Code2, Rocket } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useProjectStore } from '../../stores/project-store';
import { useChatStore } from '../../stores/chat-store';
import { Radius, Spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';
import { ChatView } from '../../components/chat/ChatView';
import { PreviewContainer } from '../../components/preview/PreviewContainer';
import { CodeContainer } from '../../components/code/CodeContainer';

type ProjectTab = 'chat' | 'preview' | 'code';

export default function ProjectWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const project = useProjectStore((s) => s.projects.find((p) => p.id === id));
  const { loadProjectAndHistory, projectDetails, abortStreaming } = useChatStore();
  const { colors, isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<ProjectTab>('chat');

  const title = projectDetails?.title || project?.title || 'Project workspace';
  const template = projectDetails?.template || project?.template;
  const isMobile = template === 'node_react_native_expo';

  useEffect(() => {
    if (id) {
      loadProjectAndHistory(id);
    }
    return () => {
      abortStreaming();
    };
  }, [id, loadProjectAndHistory, abortStreaming]);

  const handleTabChange = (tab: ProjectTab) => {
    try {
      Haptics.selectionAsync();
    } catch {}
    setActiveTab(tab);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            borderBottomColor: colors.border,
            backgroundColor: colors.surface,
          },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
            pressed && { opacity: 0.6 },
          ]}
        >
          <ArrowLeft size={18} color={colors.text} strokeWidth={1.8} />
        </Pressable>

        <View style={styles.headerInfo}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text style={[styles.badge, { color: colors.textSecondary }]}>
            {isMobile ? 'Mobile' : 'Web'}
          </Text>
        </View>

        {isMobile && (
          <Pressable
            onPress={() => {
              try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } catch {}
              router.push(`/project/${id}/builds` as any);
            }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.deployBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Rocket size={14} color={colors.text} strokeWidth={1.8} />
            <Text style={[styles.deployBtnText, { color: colors.text }]}>
              Deploy
            </Text>
          </Pressable>
        )}
      </View>

      {/* 3-Segment Control Bar */}
      <View
        style={[
          styles.tabBarWrapper,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.segmentedTrack,
            { backgroundColor: colors.surfaceElevated },
          ]}
        >
          <Pressable
            onPress={() => handleTabChange('chat')}
            style={[
              styles.tabBtn,
              activeTab === 'chat' && {
                backgroundColor: colors.surface,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isDark ? 0.35 : 0.08,
                shadowRadius: 2,
                elevation: 1,
              },
            ]}
          >
            <MessageSquare
              size={14}
              color={activeTab === 'chat' ? colors.text : colors.textSecondary}
              strokeWidth={activeTab === 'chat' ? 2.2 : 1.8}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color: activeTab === 'chat' ? colors.text : colors.textSecondary,
                  fontWeight: activeTab === 'chat' ? '600' : '500',
                },
              ]}
            >
              Chat
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleTabChange('preview')}
            style={[
              styles.tabBtn,
              activeTab === 'preview' && {
                backgroundColor: colors.surface,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isDark ? 0.35 : 0.08,
                shadowRadius: 2,
                elevation: 1,
              },
            ]}
          >
            <Eye
              size={14}
              color={activeTab === 'preview' ? colors.text : colors.textSecondary}
              strokeWidth={activeTab === 'preview' ? 2.2 : 1.8}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color: activeTab === 'preview' ? colors.text : colors.textSecondary,
                  fontWeight: activeTab === 'preview' ? '600' : '500',
                },
              ]}
            >
              Preview
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleTabChange('code')}
            style={[
              styles.tabBtn,
              activeTab === 'code' && {
                backgroundColor: colors.surface,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isDark ? 0.35 : 0.08,
                shadowRadius: 2,
                elevation: 1,
              },
            ]}
          >
            <Code2
              size={14}
              color={activeTab === 'code' ? colors.text : colors.textSecondary}
              strokeWidth={activeTab === 'code' ? 2.2 : 1.8}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color: activeTab === 'code' ? colors.text : colors.textSecondary,
                  fontWeight: activeTab === 'code' ? '600' : '500',
                },
              ]}
            >
              Code
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Tab Panels: Keep mounted to preserve streaming state */}
      <View style={styles.body}>
        <View
          style={[
            styles.tabContent,
            { display: activeTab === 'chat' ? 'flex' : 'none' },
          ]}
        >
          <ChatView />
        </View>

        <View
          style={[
            styles.tabContent,
            { display: activeTab === 'preview' ? 'flex' : 'none' },
          ]}
        >
          {id ? (
            <PreviewContainer
              projectId={id}
              template={template}
              initialUrl={projectDetails?.url || project?.tunnelUrl}
              initialTunnelUrl={projectDetails?.tunnelUrl || project?.tunnelUrl}
              initialExpoUrl={projectDetails?.expoUrl}
            />
          ) : null}
        </View>

        <View
          style={[
            styles.tabContent,
            { display: activeTab === 'code' ? 'flex' : 'none' },
          ]}
        >
          {id ? <CodeContainer projectId={id} /> : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  badge: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  deployBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  deployBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  tabBarWrapper: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 9,
    gap: 6,
  },
  tabText: {
    fontSize: 12.5,
  },
  body: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
  },
});
