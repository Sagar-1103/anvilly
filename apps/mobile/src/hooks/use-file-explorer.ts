import { useState, useEffect, useCallback } from 'react';
import { request, config } from '../lib/api';
import type { FileNode } from '../types/files';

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

      let existing = current.children?.find((c) => c.name === part);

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

  // Sort: folders first, then alphabetically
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

export function useFileExplorer(projectId: string) {
  const [flatFiles, setFlatFiles] = useState<string[]>([]);
  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(['src', 'app', 'components'])
  );
  const [activeFile, setActiveFile] = useState<{
    path: string;
    content: string;
  } | null>(null);
  const [isLoadingTree, setIsLoadingTree] = useState(false);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFiles = useCallback(async () => {
    if (!projectId) return;

    setIsLoadingTree(true);
    setError(null);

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

  const selectFile = useCallback(
    async (filePath: string) => {
      setIsLoadingContent(true);
      setError(null);

      try {
        const { data } = await request<{ success: boolean; content: string }>({
          endpoint: `/api/projects/${projectId}/files/read?path=${encodeURIComponent(
            filePath
          )}`,
          baseUrl: config.backendUrl,
          method: 'GET',
        });

        setActiveFile({
          path: filePath,
          content: data?.content ?? '',
        });
      } catch (err: any) {
        setError(err.message || `Failed to read ${filePath}`);
      } finally {
        setIsLoadingContent(false);
      }
    },
    [projectId]
  );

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

  const closeActiveFile = useCallback(() => {
    setActiveFile(null);
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  return {
    fileTree,
    flatFiles,
    expandedFolders,
    activeFile,
    isLoadingTree,
    isLoadingContent,
    error,
    refreshFiles: fetchFiles,
    selectFile,
    toggleFolder,
    closeActiveFile,
  };
}
