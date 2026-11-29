export type DeviceViewport = 'mobile' | 'tablet' | 'desktop';

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: FileNode[];
}

export interface ProjectPreviewState {
  url: string | null;
  tunnelUrl: string | null;
  expoUrl: string | null;
  isLoading: boolean;
  error: string | null;
}
