import { create } from 'zustand';
import { request, config } from '../lib/api';
import type {
  BuildType,
  ProjectBuild,
  UserExpoTokenInfo,
} from '../types/build';

interface BuildState {
  builds: ProjectBuild[];
  isLoadingBuilds: boolean;
  isTriggeringBuild: boolean;
  cancelingBuildId: string | null;
  buildError: string | null;

  expoToken: UserExpoTokenInfo | null;
  isLoadingToken: boolean;
  isSavingToken: boolean;
  isDeletingToken: boolean;
  tokenError: string | null;

  // Expo Token actions
  fetchExpoToken: () => Promise<void>;
  saveExpoToken: (token: string, username?: string) => Promise<boolean>;
  deleteExpoToken: () => Promise<boolean>;

  // Build actions
  fetchBuilds: (projectId: string, isSilent?: boolean) => Promise<void>;
  triggerBuild: (
    projectId: string,
    buildType: BuildType
  ) => Promise<{ success: boolean; build?: ProjectBuild; error?: string }>;
  cancelBuild: (projectId: string, buildId: string) => Promise<boolean>;
  clearBuildError: () => void;
}

export const useBuildStore = create<BuildState>((set, get) => ({
  builds: [],
  isLoadingBuilds: false,
  isTriggeringBuild: false,
  cancelingBuildId: null,
  buildError: null,

  expoToken: null,
  isLoadingToken: false,
  isSavingToken: false,
  isDeletingToken: false,
  tokenError: null,

  fetchExpoToken: async () => {
    set({ isLoadingToken: true, tokenError: null });
    try {
      const { data } = await request<{
        success: boolean;
        expoToken: UserExpoTokenInfo | null;
        message?: string;
      }>({
        endpoint: '/api/user/expo-token',
        baseUrl: config.webUrl,
        method: 'GET',
      });

      if (data.success) {
        set({ expoToken: data.expoToken || null, isLoadingToken: false, tokenError: null });
      } else {
        set({
          expoToken: null,
          isLoadingToken: false,
          tokenError: data.message || 'Failed to verify Expo token status',
        });
      }
    } catch (err: any) {
      set({
        expoToken: null,
        isLoadingToken: false,
        tokenError: err?.message || 'Failed to verify Expo token status',
      });
    }
  },

  saveExpoToken: async (token: string, username?: string) => {
    set({ isSavingToken: true, tokenError: null });
    try {
      const { data } = await request<{
        success: boolean;
        expoToken?: UserExpoTokenInfo;
        message?: string;
      }>({
        endpoint: '/api/user/expo-token',
        baseUrl: config.webUrl,
        method: 'POST',
        body: JSON.stringify({
          token: token.trim(),
          username: username?.trim() || undefined,
        }),
      });

      if (data.success && data.expoToken) {
        set({ expoToken: data.expoToken, isSavingToken: false });
        return true;
      }
      set({
        isSavingToken: false,
        tokenError: data.message || 'Failed to save Expo token',
      });
      return false;
    } catch (err: any) {
      set({
        isSavingToken: false,
        tokenError: err?.message || 'Failed to verify and save Expo token',
      });
      return false;
    }
  },

  deleteExpoToken: async () => {
    set({ isDeletingToken: true, tokenError: null });
    try {
      const { data } = await request<{ success: boolean; message?: string }>({
        endpoint: '/api/user/expo-token',
        baseUrl: config.webUrl,
        method: 'DELETE',
      });

      if (data.success) {
        set({ expoToken: null, isDeletingToken: false });
        return true;
      }
      set({
        isDeletingToken: false,
        tokenError: data.message || 'Failed to remove Expo token',
      });
      return false;
    } catch (err: any) {
      set({
        isDeletingToken: false,
        tokenError: err?.message || 'Failed to remove Expo token',
      });
      return false;
    }
  },

  fetchBuilds: async (projectId: string, isSilent = false) => {
    if (!isSilent) {
      set({ isLoadingBuilds: true, buildError: null });
    }
    try {
      const { data } = await request<{
        success: boolean;
        builds: ProjectBuild[];
        totalCount: number;
        message?: string;
      }>({
        endpoint: `/api/projects/${projectId}/builds`,
        baseUrl: config.backendUrl,
        method: 'GET',
      });

      if (data.success) {
        set({ builds: data.builds || [], isLoadingBuilds: false });
      } else {
        set({
          isLoadingBuilds: false,
          buildError: data.message || 'Failed to fetch builds',
        });
      }
    } catch (err: any) {
      set({
        isLoadingBuilds: false,
        buildError: err?.message || 'Network error fetching project builds',
      });
    }
  },

  triggerBuild: async (projectId: string, buildType: BuildType) => {
    set({ isTriggeringBuild: true, buildError: null });
    try {
      const { data } = await request<{
        success: boolean;
        build?: ProjectBuild;
        message?: string;
        code?: string;
      }>({
        endpoint: `/api/projects/${projectId}/build`,
        baseUrl: config.backendUrl,
        method: 'POST',
        body: JSON.stringify({ buildType }),
      });

      if (data.success && data.build) {
        set((state) => ({
          builds: [data.build!, ...state.builds],
          isTriggeringBuild: false,
        }));
        return { success: true, build: data.build };
      }

      const errMsg = data.message || 'Failed to trigger cloud build';
      set({ isTriggeringBuild: false, buildError: errMsg });
      return { success: false, error: errMsg };
    } catch (err: any) {
      const errMsg = err?.message || 'Failed to trigger EAS build';
      set({ isTriggeringBuild: false, buildError: errMsg });
      return { success: false, error: errMsg };
    }
  },

  cancelBuild: async (projectId: string, buildId: string) => {
    set({ cancelingBuildId: buildId });
    try {
      const { data } = await request<{ success: boolean; message?: string }>({
        endpoint: `/api/projects/${projectId}/builds/${buildId}/cancel`,
        baseUrl: config.backendUrl,
        method: 'POST',
      });

      if (data.success) {
        set((state) => ({
          builds: state.builds.map((b) =>
            b.id === buildId ? { ...b, status: 'CANCELED' } : b
          ),
          cancelingBuildId: null,
        }));
        return true;
      }
      set({ cancelingBuildId: null, buildError: data.message || 'Failed to cancel build' });
      return false;
    } catch (err: any) {
      set({
        cancelingBuildId: null,
        buildError: err?.message || 'Failed to cancel build',
      });
      return false;
    }
  },

  clearBuildError: () => set({ buildError: null, tokenError: null }),
}));
