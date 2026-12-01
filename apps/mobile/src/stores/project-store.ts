import { create } from 'zustand';
import { request, config } from '../lib/api';
import type {
  Project,
  Template,
  UserCredential,
  CreateProjectPayload,
} from '../types/project';

interface ProjectState {
  projects: Project[];
  credentials: UserCredential[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  searchQuery: string;
  templateFilter: Template | 'all';
  activeProvider: string;
  activeModel: string;

  setActiveProvider: (p: string) => void;
  setActiveModel: (m: string) => void;

  fetchProjects: (refresh?: boolean) => Promise<void>;
  fetchCredentials: () => Promise<void>;
  addCredential: (payload: {
    provider: string;
    apiKey: string;
    model?: string;
    label?: string;
  }) => Promise<void>;
  deleteCredential: (id: string) => Promise<void>;
  createProject: (payload: CreateProjectPayload) => Promise<Project>;
  updateProjectMetadata: (
    id: string,
    title: string,
    description: string
  ) => Promise<void>;
  refreshProjectThumbnail: (id: string) => Promise<string>;
  deleteProject: (id: string) => Promise<void>;
  setSearchQuery: (q: string) => void;
  setTemplateFilter: (f: Template | 'all') => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  credentials: [],
  isLoading: false,
  isRefreshing: false,
  error: null,
  searchQuery: '',
  templateFilter: 'all',
  activeProvider: 'openai',
  activeModel: 'gpt-4o',

  setActiveProvider: (p: string) => set({ activeProvider: p }),
  setActiveModel: (m: string) => set({ activeModel: m }),

  fetchProjects: async (refresh = false) => {
    set({
      ...(refresh ? { isRefreshing: true } : { isLoading: get().projects.length === 0 }),
      error: null,
    });

    try {
      const { data } = await request<{ success: boolean; projects: Project[] }>({
        endpoint: '/api/projects',
        baseUrl: config.backendUrl,
        method: 'GET',
      });

      set({
        projects: data.projects || [],
        isLoading: false,
        isRefreshing: false,
        error: null,
      });
    } catch (err: any) {
      set({
        error: err.message || 'Could not load projects',
        isLoading: false,
        isRefreshing: false,
      });
    }
  },

  fetchCredentials: async () => {
    try {
      const { data } = await request<{
        success: boolean;
        credentials: UserCredential[];
      }>({
        endpoint: '/api/user/credentials',
        baseUrl: config.webUrl,
        method: 'GET',
      });

      if (data.success) {
        const activeCreds = (data.credentials || []).filter((c) => c.isActive);
        set((state) => {
          let prov = state.activeProvider;
          let mod = state.activeModel;
          if (activeCreds.length > 0 && !activeCreds.some((c) => c.provider === prov)) {
            prov = activeCreds[0].provider;
            mod = activeCreds[0].model || 'gpt-4o';
          }
          return {
            credentials: activeCreds,
            activeProvider: prov,
            activeModel: mod,
          };
        });
      }
    } catch {
      // Non-blocking: create screen handles missing credentials gracefully
    }
  },

  addCredential: async (payload) => {
    const { data } = await request<{
      success: boolean;
      credential?: UserCredential;
      message?: string;
    }>({
      endpoint: '/api/user/credentials',
      baseUrl: config.webUrl,
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (data.success) {
      await get().fetchCredentials();
    } else {
      throw new Error(data.message || 'Failed to save credential');
    }
  },

  deleteCredential: async (id: string) => {
    const { data } = await request<{ success: boolean; message?: string }>({
      endpoint: `/api/user/credentials?id=${id}`,
      baseUrl: config.webUrl,
      method: 'DELETE',
    });

    if (data.success) {
      set((state) => ({
        credentials: state.credentials.filter((c) => c.id !== id),
      }));
    } else {
      throw new Error(data.message || 'Failed to delete credential');
    }
  },

  createProject: async (payload: CreateProjectPayload) => {
    const { data } = await request<{ success: boolean; project: Project }>({
      endpoint: '/api/projects',
      baseUrl: config.backendUrl,
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const newProject = data.project;
    set((state) => ({
      projects: [newProject, ...state.projects],
    }));

    return newProject;
  },

  updateProjectMetadata: async (id: string, title: string, description: string) => {
    const { data } = await request<{ success: boolean; project: Project }>({
      endpoint: `/api/projects/${id}`,
      baseUrl: config.backendUrl,
      method: 'PATCH',
      body: JSON.stringify({ title, description }),
    });

    set((state) => ({
      projects: state.projects.map((p) => (p.id === id ? data.project : p)),
    }));
  },

  refreshProjectThumbnail: async (id: string) => {
    const { data } = await request<{
      success: boolean;
      previewImage?: string;
      message?: string;
    }>({
      endpoint: `/api/projects/${id}/refresh-thumbnail`,
      baseUrl: config.backendUrl,
      method: 'POST',
    });

    if (!data.success || !data.previewImage) {
      throw new Error(data.message || 'Could not refresh thumbnail');
    }

    const nextPreview = data.previewImage;
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, previewImage: nextPreview } : p
      ),
    }));

    return nextPreview;
  },

  deleteProject: async (id: string) => {
    const previous = get().projects;
    set({ projects: previous.filter((p) => p.id !== id) });

    try {
      await request({
        endpoint: `/api/projects/${id}`,
        baseUrl: config.backendUrl,
        method: 'DELETE',
      });
    } catch (err) {
      set({ projects: previous });
      throw err;
    }
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setTemplateFilter: (templateFilter) => set({ templateFilter }),
}));
