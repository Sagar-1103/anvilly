export type BuildPlatform = 'ANDROID' | 'IOS';
export type BuildType = 'APK' | 'AAB';
export type BuildProfile = 'PREVIEW' | 'PRODUCTION' | 'DEVELOPMENT';
export type BuildStatus =
  | 'QUEUED'
  | 'IN_PROGRESS'
  | 'FINISHED'
  | 'ERRORED'
  | 'CANCELED';

export interface ProjectBuild {
  id: string;
  projectId: string;
  platform: BuildPlatform;
  buildType: BuildType;
  profile: BuildProfile;
  status: BuildStatus;
  expoBuildId: string | null;
  expoBuildUrl: string | null;
  artifactUrl: string | null;
  errorDetails: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserExpoTokenInfo {
  id?: string;
  username?: string | null;
  tokenPreview: string;
  isActive?: boolean;
  createdAt?: string;
  lastUsedAt?: string | null;
}
