import { useCallback, useState } from 'react';
import { shareWebProject } from '../lib/share';
import type { Project } from '../types/project';
import type { AppAlertConfig } from '../components/ui/AppAlert';

export function useProjectShare(
  onAlert: (config: AppAlertConfig) => void
) {
  const [shareProject, setShareProject] = useState<Project | null>(null);
  const [isSharingWeb, setIsSharingWeb] = useState(false);

  const handleShareProject = useCallback(
    async (target: Project) => {
      if (target.template === 'node_react_native_expo') {
        setShareProject(target);
        return;
      }

      if (isSharingWeb) return;
      setIsSharingWeb(true);

      try {
        const res = await shareWebProject({
          projectId: target.id,
          title: target.title,
          initialUrl: target.tunnelUrl,
        });

        if (res.status === 'copied') {
          onAlert({
            kind: 'info',
            title: 'Link Copied',
            message: 'Preview link copied to your clipboard.',
            buttons: [{ label: 'OK', onPress: () => {} }],
          });
        } else if (res.status === 'offline') {
          onAlert({
            kind: 'info',
            title: 'No Cached Link',
            message:
              'Connect to the internet once to wake and share this web app.',
            buttons: [{ label: 'OK', onPress: () => {} }],
          });
        } else if (res.status === 'not_ready') {
          onAlert({
            kind: 'info',
            title: 'Preview Not Ready',
            message:
              'The dev server is not running yet. Open the project Preview tab first.',
            buttons: [{ label: 'OK', onPress: () => {} }],
          });
        }
      } catch {
        // Share sheet dismissed
      } finally {
        setIsSharingWeb(false);
      }
    },
    [isSharingWeb, onAlert]
  );

  return {
    shareProject,
    closeShareSheet: () => setShareProject(null),
    handleShareProject,
  };
}
