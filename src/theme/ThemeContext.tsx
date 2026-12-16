import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ACCENT_SWATCHES,
  VIBE_THEMES,
  type AccentColorId,
  type AppTheme,
  type ThemeVibeId,
} from './themes';

const THEME_STORAGE_KEY = '@vfx_slate/theme_v1';

interface ThemeContextValue {
  vibe: ThemeVibeId;
  accentId: AccentColorId;
  theme: AppTheme;
  setVibe: (vibe: ThemeVibeId) => void;
  setAccentId: (accentId: AccentColorId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [vibe, setVibeState] = useState<ThemeVibeId>('modern');
  const [accentId, setAccentIdState] = useState<AccentColorId>('vibe');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as { vibe?: ThemeVibeId; accentId?: AccentColorId };
        if (parsed.vibe && VIBE_THEMES[parsed.vibe]) setVibeState(parsed.vibe);
        if (parsed.accentId) setAccentIdState(parsed.accentId);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({ vibe, accentId })).catch(() => {});
  }, [vibe, accentId, loaded]);

  const theme = useMemo<AppTheme>(() => {
    const base = VIBE_THEMES[vibe] || VIBE_THEMES.modern;
    if (accentId === 'vibe') return base;
    const swatch = ACCENT_SWATCHES.find((s) => s.id === accentId);
    if (!swatch || !swatch.hex) return base;
    return {
      ...base,
      accent: swatch.hex,
      accentSoft: swatch.soft,
      accentText: swatch.textOnAccent,
    };
  }, [vibe, accentId]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = theme.bg;
    document.body.style.backgroundColor = theme.bg;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme.headerBg);
    }
  }, [theme.bg, theme.headerBg]);

  return (
    <ThemeContext.Provider
      value={{
        vibe,
        accentId,
        theme,
        setVibe: setVibeState,
        setAccentId: setAccentIdState,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
