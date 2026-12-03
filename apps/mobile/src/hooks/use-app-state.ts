import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

export function useAppState(
  onForeground?: () => void,
  onBackground?: () => void
): void {
  const appStateRef = useRef<string>(AppState.currentState || 'active');
  const onForegroundRef = useRef(onForeground);
  const onBackgroundRef = useRef(onBackground);

  useEffect(() => {
    onForegroundRef.current = onForeground;
  }, [onForeground]);

  useEffect(() => {
    onBackgroundRef.current = onBackground;
  }, [onBackground]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const prev = appStateRef.current;
        if (prev.match(/inactive|background/) && nextState === 'active') {
          onForegroundRef.current?.();
        } else if (prev === 'active' && nextState.match(/inactive|background/)) {
          onBackgroundRef.current?.();
        }
        appStateRef.current = nextState;
      }
    );

    return () => subscription.remove();
  }, []);
}
