import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Share,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, router } from 'expo-router';
import {
  ArrowLeft,
  MessageSquare,
  Eye,
  Code2,
  Pencil,
  Share2,
  Check,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { request, config } from '../../lib/api';
import { useProjectStore } from '../../stores/project-store';
import { useChatStore } from '../../stores/chat-store';
import { Radius, Spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';
import { useAppState } from '../../hooks/use-app-state';
import { ChatView } from '../../components/chat/ChatView';
import { PreviewContainer } from '../../components/preview/PreviewContainer';
import { CodeContainer } from '../../components/code/CodeContainer';
import { ProjectEditModal } from '../../components/projects/ProjectEditModal';
import { ProjectShareSheet } from '../../components/projects/ProjectShareSheet';
import type { Project } from '../../types/project';

type ProjectTab = 'chat' | 'preview' | 'code';

export default function ProjectWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const project = useProjectStore((s) => s.projects.find((p) => p.id === id));
  const updateProjectMetadata = useProjectStore((s) => s.updateProjectMetadata);
  const {
    loadProjectAndHistory,
    projectDetails,
    isBusy,
    updateLocalProjectDetails,
    markBackgrounded,
    handleForegroundResume,
    abortStreaming,
  } = useChatStore();
  const { colors, isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<ProjectTab>('chat');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [copiedWebUrl, setCopiedWebUrl] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const title = projectDetails?.title || project?.title || 'Project workspace';
  const description = projectDetails?.description ?? project?.description ?? '';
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

  useAppState(
    () => {
      if (id) {
        void handleForegroundResume(id);
      }
    },
    () => {
      markBackgrounded();
    }
  );

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleTabChange = (tab: ProjectTab) => {
    try {
      Haptics.selectionAsync();
    } catch {}
    setActiveTab(tab);
  };

  const handleOpenEdit = () => {
    if (!id) return;
    triggerHaptic();
    setEditingProject({
      id,
      title,
      description,
      prompt: project?.prompt || '',
      sandboxId: project?.sandboxId || '',
      template: (template as Project['template']) || 'bun_react_shadcn',
      tunnelUrl: projectDetails?.tunnelUrl || project?.tunnelUrl || null,
      previewImage: project?.previewImage || null,
      createdAt: project?.createdAt || '',
      updatedAt: project?.updatedAt || '',
    });
  };

  const handleSharePress = async () => {
    if (!id || isSharing) return;
    triggerHaptic();

    if (isMobile) {
      setShowShareSheet(true);
      return;
    }

    setIsSharing(true);
    try {
      let rawUrl = projectDetails?.url || project?.tunnelUrl || null;

      if (!rawUrl) {
        try {
          const { data } = await request<{
            success: boolean;
            url?: string;
            expoUrl?: string;
            tunnelUrl?: string;
          }>({
            endpoint: `/api/projects/ping/${id}`,
            baseUrl: config.backendUrl,
            method: 'GET',
          });
          if (data?.url) {
            rawUrl = data.url;
            updateLocalProjectDetails({
              url: data.url,
              ...(data.tunnelUrl ? { tunnelUrl: data.tunnelUrl } : {}),
              ...(data.expoUrl ? { expoUrl: data.expoUrl } : {}),
            });
          }
        } catch {}
      }

      if (!rawUrl) {
        Alert.alert(
          'Preview Not Ready',
          'The dev server is not running yet. Open the Preview tab to start it first.'
        );
        return;
      }

      const safeUrl =
        rawUrl.startsWith('http://') && rawUrl.includes('.e2b.app')
          ? rawUrl.replace(/^http:\/\//i, 'https://')
          : rawUrl;

      if (Platform.OS === 'web') {
        await Clipboard.setStringAsync(safeUrl);
        setCopiedWebUrl(true);
        setTimeout(() => setCopiedWebUrl(false), 2000);
        return;
      }

      await Share.share(
        Platform.OS === 'ios'
          ? { title: title || 'Anvilly Web App', url: safeUrl }
          : { title: title || 'Anvilly Web App', message: safeUrl }
      );
    } catch {
      // Dismissed or share cancelled
    } finally {
      setIsSharing(false);
    }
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
            {isMobile ? 'Expo Mobile' : 'Web App'}
          </Text>
        </View>

        {/* Right Grouped Header Action Pill */}
        <View
          style={[
            styles.headerPill,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={handleOpenEdit}
            hitSlop={6}
            style={({ pressed }) => [
              styles.pillBtn,
              pressed && { opacity: 0.65 },
            ]}
          >
            <Pencil
              size={13.5}
              color={isDark ? '#C4B5FD' : '#6D28D9'}
              strokeWidth={1.9}
            />
          </Pressable>

          <View
            style={[styles.pillDivider, { backgroundColor: colors.border }]}
          />

          <Pressable
            onPress={handleSharePress}
            disabled={isSharing}
            hitSlop={6}
            style={({ pressed }) => [
              styles.pillBtn,
              pressed && { opacity: 0.65 },
            ]}
          >
            {isSharing ? (
              <ActivityIndicator size="small" color={colors.textSecondary} />
            ) : copiedWebUrl ? (
              <Check size={14} color="#10B981" strokeWidth={2.2} />
            ) : (
              <Share2
                size={13.5}
                color={colors.textSecondary}
                strokeWidth={1.9}
              />
            )}
          </Pressable>
        </View>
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
            {isBusy && <View style={styles.liveDot} />}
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
          {id ? <CodeContainer projectId={id} isAgentBusy={isBusy} /> : null}
        </View>
      </View>

      {/* Edit Project Modal */}
      <ProjectEditModal
        project={editingProject}
        onClose={() => setEditingProject(null)}
        onSave={async (projectId, newTitle, newDesc) => {
          await updateProjectMetadata(projectId, newTitle, newDesc);
          updateLocalProjectDetails({ title: newTitle, description: newDesc });
        }}
      />

      {/* Expo Share Sheet */}
      {id && isMobile && (
        <ProjectShareSheet
          visible={showShareSheet}
          onClose={() => setShowShareSheet(false)}
          projectId={id}
          projectTitle={title}
          expoUrl={projectDetails?.expoUrl}
          tunnelUrl={projectDetails?.tunnelUrl || project?.tunnelUrl}
          onUrlResolved={updateLocalProjectDetails}
          onOpenBuilds={() => {
            setShowShareSheet(false);
            router.push(`/project/${id}/builds` as any);
          }}
        />
      )}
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
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  badge: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.full,
    borderWidth: 1,
    overflow: 'hidden',
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  pillDivider: {
    width: 1,
    height: 14,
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
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#818CF8',
  },
  body: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
  },
});
