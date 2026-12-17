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
    document.documentElement.setAttribute('data-vibe', vibe);
    document.documentElement.style.backgroundColor = theme.bg;
    document.body.style.backgroundColor = theme.bg;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme.headerBg);
    }

    let styleEl = document.getElementById('vfx-vibe-styles') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'vfx-vibe-styles';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      [data-safe="top"] {
        padding-top: calc(env(safe-area-inset-top, 0px) + 18px) !important;
      }
      [data-safe="bottom"] {
        padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 12px) !important;
      }
      [data-role="progress-fill"] {
        transition: width 320ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      /* Modern Liquid Glass */
      @keyframes liquidDrift {
        0% { background-position: 0% 0%; }
        50% { background-position: 100% 100%; }
        100% { background-position: 0% 0%; }
      }
      [data-vibe="modern"] [data-role="canvas"] {
        background: radial-gradient(circle at 18% 12%, rgba(56, 189, 248, 0.24), transparent 44%),
                    radial-gradient(circle at 84% 26%, rgba(139, 92, 246, 0.22), transparent 46%),
                    radial-gradient(circle at 42% 88%, rgba(59, 130, 246, 0.20), transparent 50%),
                    #070B14 !important;
        background-size: 140% 140% !important;
        animation: liquidDrift 16s ease-in-out infinite;
      }
      [data-vibe="modern"] [data-role="card"] {
        backdrop-filter: blur(26px) saturate(180%);
        -webkit-backdrop-filter: blur(26px) saturate(180%);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 12px 32px rgba(0, 0, 0, 0.34);
        transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease, border-color 200ms ease;
      }
      [data-vibe="modern"] [data-role="header"] {
        backdrop-filter: blur(28px) saturate(190%);
        -webkit-backdrop-filter: blur(28px) saturate(190%);
        box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.12);
      }
      [data-vibe="modern"] [data-role="tabbar"] {
        backdrop-filter: blur(28px) saturate(190%);
        -webkit-backdrop-filter: blur(28px) saturate(190%);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
      }
      [data-vibe="modern"] [data-role="pressable"]:active {
        transform: scale(0.975);
      }

      /* Traditional 90s Software UI */
      [data-vibe="traditional"] * {
        font-family: "MS Sans Serif", Tahoma, Geneva, Verdana, sans-serif !important;
      }
      [data-vibe="traditional"] [data-role="card"] {
        border-radius: 0px !important;
        border-top: 2px solid #FFFFFF !important;
        border-left: 2px solid #FFFFFF !important;
        border-right: 2px solid #404040 !important;
        border-bottom: 2px solid #404040 !important;
        box-shadow: inset -1px -1px 0 #808080, inset 1px 1px 0 #DFDFDF;
      }
      [data-vibe="traditional"] [data-role="header"] {
        border-bottom: 2px solid #404040 !important;
        background: linear-gradient(90deg, #000080 0%, #1084D0 100%) !important;
      }
      [data-vibe="traditional"] [data-role="tabbar"] {
        border-top: 2px solid #FFFFFF !important;
        box-shadow: inset 0 1px 0 #DFDFDF;
      }
      [data-vibe="traditional"] [data-role="button"] {
        border-radius: 0px !important;
        border-top: 2px solid #FFFFFF !important;
        border-left: 2px solid #FFFFFF !important;
        border-right: 2px solid #404040 !important;
        border-bottom: 2px solid #404040 !important;
        box-shadow: inset -1px -1px 0 #808080;
      }
      [data-vibe="traditional"] [data-role="button"]:active {
        border-top: 2px solid #404040 !important;
        border-left: 2px solid #404040 !important;
        border-right: 2px solid #FFFFFF !important;
        border-bottom: 2px solid #FFFFFF !important;
      }
      [data-vibe="traditional"] [data-role="input"] {
        border-radius: 0px !important;
        background-color: #FFFFFF !important;
        border-top: 2px solid #808080 !important;
        border-left: 2px solid #808080 !important;
        border-right: 2px solid #FFFFFF !important;
        border-bottom: 2px solid #FFFFFF !important;
        box-shadow: inset 1px 1px 0 #404040;
      }

      /* Vibe Coded */
      [data-vibe="vibe_coded"] [data-role="card"] {
        box-shadow: 0 0 18px rgba(168, 85, 247, 0.16), inset 0 1px 0 rgba(34, 211, 238, 0.18);
        transition: transform 160ms ease;
      }

      /* Desktop (>= 900px) */
      @media (min-width: 900px) {
        [data-safe="top"] {
          padding-top: 16px !important;
        }
        [data-vibe="modern"] [data-role="sidebar"] {
          backdrop-filter: blur(28px) saturate(190%);
          -webkit-backdrop-filter: blur(28px) saturate(190%);
          box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.14);
        }
        [data-vibe="traditional"] [data-role="sidebar"] {
          border-right: 2px solid #404040 !important;
          box-shadow: inset -1px 0 0 #808080;
        }
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(148, 163, 184, 0.25);
          border-radius: 999px;
        }
      }
    `;
  }, [vibe, theme.bg, theme.headerBg]);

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
