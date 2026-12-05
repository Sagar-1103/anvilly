import { useState, useEffect, useCallback, useRef } from 'react';
import { request, config } from '../lib/api';
import { networkManager } from '../lib/network';
import { useNetwork } from './use-network';
import type { FileNode } from '../types/files';

export interface ActiveCodeFile {
  path: string;
  content: string;
}

export function buildFileTree(paths: string[]): FileNode[] {
  const root: FileNode = {
    name: 'root',
    path: '',
    type: 'folder',
    children: [],
  };

  for (const rawPath of paths) {
    const cleanPath = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = cleanPath.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      const subPath = parts.slice(0, i + 1).join('/');

      const existing = current.children?.find((c) => c.name === part);

      if (existing) {
        current = existing;
      } else {
        const newNode: FileNode = {
          name: part,
          path: subPath,
          type: isFile ? 'file' : 'folder',
          children: isFile ? undefined : [],
        };
        current.children = current.children || [];
        current.children.push(newNode);
        current = newNode;
      }
    }
  }

  const sortNodes = (nodes: FileNode[]) => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'folder' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
    for (const node of nodes) {
      if (node.children) {
        sortNodes(node.children);
      }
    }
  };

  if (root.children) {
    sortNodes(root.children);
  }

  return root.children || [];
}

function collectFolderPaths(nodes: FileNode[], acc: Set<string>) {
  for (const node of nodes) {
    if (node.type === 'folder') {
      acc.add(node.path);
      if (node.children) collectFolderPaths(node.children, acc);
    }
  }
}

export function useFileExplorer(projectId: string, isActive = true) {
  const [flatFiles, setFlatFiles] = useState<string[]>([]);
  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(['src', 'app', 'components'])
  );
  const [activeFile, setActiveFile] = useState<ActiveCodeFile | null>(null);
  const [openTabs, setOpenTabs] = useState<ActiveCodeFile[]>([]);
  const [lastViewedPath, setLastViewedPath] = useState<string | null>(null);
  const [isLoadingTree, setIsLoadingTree] = useState(false);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const contentCacheRef = useRef<Map<string, string>>(new Map());
  const requestIdRef = useRef(0);
  const openTabsRef = useRef<ActiveCodeFile[]>([]);
  const activeFileRef = useRef<ActiveCodeFile | null>(null);

  useEffect(() => {
    openTabsRef.current = openTabs;
  }, [openTabs]);

  useEffect(() => {
    activeFileRef.current = activeFile;
  }, [activeFile]);

  const fetchFiles = useCallback(async () => {
    if (!projectId) return;
    if (!networkManager.getIsOnline()) {
      setIsLoadingTree(false);
      return;
    }

    setIsLoadingTree(true);
    setError(null);
    contentCacheRef.current.clear();

    try {
      const { data } = await request<{ success: boolean; files: string[] }>({
        endpoint: `/api/projects/${projectId}/files`,
        baseUrl: config.backendUrl,
        method: 'GET',
      });

      if (data && Array.isArray(data.files)) {
        setFlatFiles(data.files);
        setFileTree(buildFileTree(data.files));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load file tree');
    } finally {
      setIsLoadingTree(false);
    }
  }, [projectId]);

  const upsertTab = useCallback((file: ActiveCodeFile) => {
    setOpenTabs((prev) => {
      const idx = prev.findIndex((t) => t.path === file.path);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = file;
        return next;
      }
      return [...prev, file];
    });
  }, []);

  const selectFile = useCallback(
    async (filePath: string) => {
      if (!projectId) return;

      const reqId = ++requestIdRef.current;
      setLastViewedPath(filePath);
      setError(null);

      const cached = contentCacheRef.current.get(filePath);
      if (cached !== undefined) {
        const file = { path: filePath, content: cached };
        setActiveFile(file);
        upsertTab(file);
        setIsLoadingContent(false);
        return;
      }

      if (!networkManager.getIsOnline()) {
        setIsLoadingContent(false);
        setError('Offline: connect to read uncached files.');
        return;
      }

      // Immediately open CodeViewer in loading state so user gets instant feedback
      setActiveFile({ path: filePath, content: '' });
      setIsLoadingContent(true);

      try {
        const { data } = await request<{ success: boolean; content: string }>({
          endpoint: `/api/projects/${projectId}/files/read?path=${encodeURIComponent(
            filePath
          )}`,
          baseUrl: config.backendUrl,
          method: 'GET',
        });

        const content = typeof data?.content === 'string' ? data.content : '';
        contentCacheRef.current.set(filePath, content);

        if (requestIdRef.current === reqId) {
          const loaded = { path: filePath, content };
          setActiveFile(loaded);
          upsertTab(loaded);
          setIsLoadingContent(false);
        }
      } catch (err: any) {
        if (requestIdRef.current === reqId) {
          setError(err.message || `Failed to read ${filePath}`);
          setActiveFile(null);
          setIsLoadingContent(false);
        }
      }
    },
    [projectId, upsertTab]
  );

  const closeTab = useCallback((filePath: string) => {
    const prev = openTabsRef.current;
    const idx = prev.findIndex((t) => t.path === filePath);
    if (idx === -1) return;

    const nextTabs = prev.filter((t) => t.path !== filePath);
    setOpenTabs(nextTabs);

    if (activeFileRef.current?.path === filePath) {
      if (nextTabs.length > 0) {
        const nextFile = nextTabs[Math.min(idx, nextTabs.length - 1)];
        setActiveFile(nextFile);
        setLastViewedPath(nextFile.path);
      } else {
        setActiveFile(null);
      }
    }
  }, []);

  const toggleFolder = useCallback((folderPath: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) {
        next.delete(folderPath);
      } else {
        next.add(folderPath);
      }
      return next;
    });
  }, []);

  const expandAll = useCallback(() => {
    const all = new Set<string>();
    collectFolderPaths(fileTree, all);
    setExpandedFolders(all);
  }, [fileTree]);

  const collapseAll = useCallback(() => {
    setExpandedFolders(new Set());
  }, []);

  const closeActiveFile = useCallback(() => {
    requestIdRef.current++;
    setIsLoadingContent(false);
    setActiveFile(null);
  }, []);

  const { isConnected } = useNetwork();
  const wasOfflineRef = useRef(!isConnected);

  useEffect(() => {
    if (!isConnected) {
      wasOfflineRef.current = true;
      return;
    }

    if (!isActive) {
      return;
    }

    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setError(null);
      if (flatFiles.length === 0) {
        void fetchFiles();
      }
      return;
    }

    if (isConnected && flatFiles.length === 0) {
      void fetchFiles();
    }
  }, [fetchFiles, isConnected, isActive, flatFiles.length]);

  return {
    fileTree,
    flatFiles,
    expandedFolders,
    activeFile,
    openTabs,
    lastViewedPath,
    isLoadingTree,
    isLoadingContent,
    error,
    refreshFiles: fetchFiles,
    selectFile,
    closeTab,
    toggleFolder,
    expandAll,
    collapseAll,
    closeActiveFile,
  };
}
