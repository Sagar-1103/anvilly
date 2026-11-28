import { create } from 'zustand';
import { Appearance } from 'react-native';
import { Colors, type ThemePalette } from '../constants/theme';
import { secureStore } from '../lib/secure-store';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeState {
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  colors: ThemePalette;
  isHydrated: boolean;

  setThemeMode: (mode: ThemeMode) => Promise<void>;
  hydrateTheme: () => Promise<void>;
}

function resolveScheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    return Appearance.getColorScheme() === 'light' ? 'light' : 'dark';
  }
  return mode;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  themeMode: 'dark',
  resolvedTheme: 'dark',
  colors: Colors.dark,
  isHydrated: false,

  hydrateTheme: async () => {
    try {
      const saved = await secureStore.getThemeMode();
      const resolved = resolveScheme(saved);
      set({
        themeMode: saved,
        resolvedTheme: resolved,
        colors: Colors[resolved],
        isHydrated: true,
      });
    } catch {
      set({ isHydrated: true });
    }
  },

  setThemeMode: async (mode: ThemeMode) => {
    const resolved = resolveScheme(mode);
    set({
      themeMode: mode,
      resolvedTheme: resolved,
      colors: Colors[resolved],
    });
    await secureStore.setThemeMode(mode);
  },
}));

// Listen to system changes if in system mode
Appearance.addChangeListener(({ colorScheme }) => {
  const currentMode = useThemeStore.getState().themeMode;
  if (currentMode === 'system') {
    const resolved = colorScheme === 'light' ? 'light' : 'dark';
    useThemeStore.setState({
      resolvedTheme: resolved,
      colors: Colors[resolved],
    });
  }
});
