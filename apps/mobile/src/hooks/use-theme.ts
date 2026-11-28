import { useThemeStore } from '../stores/theme-store';

export function useTheme() {
  const colors = useThemeStore((s) => s.colors);
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme);
  const themeMode = useThemeStore((s) => s.themeMode);
  const setThemeMode = useThemeStore((s) => s.setThemeMode);

  return {
    colors,
    theme: resolvedTheme,
    isDark: resolvedTheme === 'dark',
    themeMode,
    setThemeMode,
  };
}
