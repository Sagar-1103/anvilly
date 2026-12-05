import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useProjectStore } from '../../stores/project-store';
import { useChatStore } from '../../stores/chat-store';
import { useNetwork } from '../../hooks/use-network';
import { offlineQueue } from '../../lib/queue';
import type { Project, Template, UserCredential } from '../../types/project';
import { Radius, Spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/use-theme';
import { getProviderDefaultModel } from '../../constants/providers';
import { WEB_SUGGESTIONS, MOBILE_SUGGESTIONS } from '../../constants/suggestions';
import { ModelVaultModal } from '../../components/modals/ModelVaultModal';
import { PromptComposerCard } from '../../components/create/PromptComposerCard';
import { RecentProjectsSection } from '../../components/create/RecentProjectsSection';
import { ProjectActionSheet } from '../../components/projects/ProjectActionSheet';
import { ProjectEditModal } from '../../components/projects/ProjectEditModal';
import { DeleteConfirmModal } from '../../components/projects/DeleteConfirmModal';
import { ProjectShareSheet } from '../../components/projects/ProjectShareSheet';
import { useProjectShare } from '../../hooks/use-project-share';
import { AppAlert, type AppAlertConfig } from '../../components/ui/AppAlert';

export default function CreateProjectScreen() {
  const {
    projects,
    credentials,
    fetchProjects,
    fetchCredentials,
    createProject,
    updateProjectMetadata,
    refreshProjectThumbnail,
    deleteProject,
    activeProvider,
    activeModel,
    setActiveModel,
  } = useProjectStore();
  const { colors, isDark } = useTheme();
  const { isConnected } = useNetwork();

  const [prompt, setPrompt] = useState('');
  const [template, setTemplate] = useState<Template>('bun_react_shadcn');
  const [selectedCred, setSelectedCred] = useState<UserCredential | null>(null);

  // Modal controls
  const [showModal, setShowModal] = useState(false);
  const [modalView, setModalView] = useState<'picker' | 'vault' | 'add'>('picker');
  const [actionProject, setActionProject] = useState<Project | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [refreshingProjectId, setRefreshingProjectId] = useState<string | null>(null);
  const [appAlert, setAppAlert] = useState<AppAlertConfig | null>(null);
  const { shareProject, closeShareSheet, handleShareProject } =
    useProjectShare(setAppAlert);

  const handleRefreshThumbnail = async (target: Project) => {
    if (refreshingProjectId) return;
    setRefreshingProjectId(target.id);
    try {
      await refreshProjectThumbnail(target.id);
    } catch (err: any) {
      setAppAlert({
        kind: 'error',
        title: 'Refresh failed',
        message: err?.message || 'Could not capture live preview screenshot.',
        buttons: [{ label: 'OK', onPress: () => {} }],
      });
    } finally {
      setRefreshingProjectId(null);
    }
  };

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchCredentials();
      fetchProjects();
    }, [fetchCredentials, fetchProjects])
  );

  useEffect(() => {
    if (credentials.length > 0) {
      const activeCred = credentials.find((c) => c.provider === activeProvider) || credentials[0];
      setSelectedCred(activeCred);
      if (!activeModel) {
        setActiveModel(activeCred.model || getProviderDefaultModel(activeCred.provider));
      }
    } else {
      setSelectedCred(null);
    }
  }, [credentials, activeProvider, activeModel]);

  const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style);
      } catch {}
    }
  };

  const handleSelectTemplate = (t: Template) => {
    triggerHaptic();
    setTemplate(t);
  };

  const handleApplySuggestion = (itemPrompt: string) => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setPrompt(itemPrompt);
    if (error) setError(null);
  };

  const handleRandomize = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    const pool = template === 'bun_react_shadcn' ? WEB_SUGGESTIONS : MOBILE_SUGGESTIONS;
    const randomItem = pool[Math.floor(Math.random() * pool.length)];
    if (randomItem) {
      setPrompt(randomItem.prompt);
      if (error) setError(null);
    }
  };

  const handleOpenModal = (view: 'picker' | 'vault' | 'add' = 'picker') => {
    if (!isConnected && (view === 'add' || credentials.length === 0)) {
      triggerHaptic();
      setError('Connect to the internet to add an API key first.');
      return;
    }
    triggerHaptic();
    setModalView(view);
    setShowModal(true);
  };

  const handleCreate = async () => {
    if (!prompt.trim() || creating) return;

    if (!selectedCred) {
      if (!isConnected) {
        setError('Connect to the internet to add an API key first.');
        return;
      }
      setError('Please add an API key before creating your project.');
      handleOpenModal('add');
      return;
    }

    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);

    if (!isConnected) {
      offlineQueue.enqueue({
        type: 'create_project',
        prompt: prompt.trim(),
        template,
        provider: selectedCred.provider,
        credentialId: selectedCred.id,
        model: activeModel || selectedCred.model || undefined,
      });
      setPrompt('');
      setError(null);
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const selectedModel = activeModel || selectedCred.model || undefined;
      const project = await createProject({
        userPrompt: prompt.trim(),
        template,
        provider: selectedCred.provider,
        credentialId: selectedCred.id,
        model: selectedModel,
      });

      useChatStore.getState().setPendingInitialRun(project.id, {
        provider: selectedCred.provider,
        credentialId: selectedCred.id,
        model: selectedModel,
      });

      setPrompt('');
      router.push(`/project/${project.id}` as any);
    } catch (err: any) {
      setError(err.message || 'Could not create project.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Create</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Forge full-stack web and mobile apps with Anvilly
            </Text>
          </View>

          {error ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: colors.dangerBg,
                  borderColor: colors.dangerBorder,
                },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {error}
              </Text>
            </View>
          ) : null}

          {/* Creation Canvas Card */}
          <PromptComposerCard
            template={template}
            onSelectTemplate={handleSelectTemplate}
            prompt={prompt}
            onChangePrompt={(t) => {
              if (error) setError(null);
              setPrompt(t);
            }}
            onRandomize={handleRandomize}
            onApplySuggestion={handleApplySuggestion}
            selectedCred={selectedCred}
            activeModel={activeModel}
            onOpenModelModal={handleOpenModal}
            onSubmit={handleCreate}
            isCreating={creating}
            isOffline={!isConnected}
          />

          {/* Dedicated "Your Projects" Section */}
          <RecentProjectsSection
            projects={projects}
            refreshingProjectId={refreshingProjectId}
            onSelectProject={(projectId) => {
              triggerHaptic();
              router.push(`/project/${projectId}` as any);
            }}
            onMenuPress={(project) => {
              triggerHaptic();
              setActionProject(project);
            }}
            onViewAll={() => {
              triggerHaptic();
              router.push('/(tabs)' as any);
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Model & Vault Modal */}
      <ModelVaultModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        initialView={modalView}
      />

      {/* Project Action Sheet & Edit/Delete Modals */}
      <ProjectActionSheet
        project={actionProject}
        onClose={() => setActionProject(null)}
        onEdit={(target) => setEditingProject(target)}
        onShare={(target) => {
          void handleShareProject(target);
        }}
        onRefreshThumbnail={handleRefreshThumbnail}
        onDelete={(target) => setDeletingProject(target)}
      />

      {shareProject && (
        <ProjectShareSheet
          visible={!!shareProject}
          onClose={closeShareSheet}
          projectId={shareProject.id}
          projectTitle={shareProject.title || undefined}
          tunnelUrl={shareProject.tunnelUrl}
          onOpenBuilds={() => {
            const targetId = shareProject.id;
            closeShareSheet();
            router.push(`/project/${targetId}/builds` as any);
          }}
        />
      )}

      <ProjectEditModal
        project={editingProject}
        isOffline={!isConnected}
        onClose={() => setEditingProject(null)}
        onSave={updateProjectMetadata}
      />

      <DeleteConfirmModal
        project={deletingProject}
        onClose={() => setDeletingProject(null)}
        onConfirm={deleteProject}
      />

      <AppAlert config={appAlert} onDismiss={() => setAppAlert(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl + 40,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13.5,
    marginTop: 3,
    lineHeight: 19,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: 12.5,
  },
});
