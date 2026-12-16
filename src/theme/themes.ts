import { Platform } from 'react-native';

export type ThemeVibeId =
  | 'modern'
  | 'vibe_coded'
  | 'traditional'
  | 'minimal_light'
  | 'cinema';

export type AccentColorId =
  | 'vibe'
  | 'amber'
  | 'blue'
  | 'emerald'
  | 'purple'
  | 'cyan'
  | 'coral'
  | 'rose';

export interface AppTheme {
  vibe: ThemeVibeId;
  label: string;
  tagline: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceElevated: string;
  headerBg: string;
  tabBarBg: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  cardRadius: number;
  inputRadius: number;
  buttonRadius: number;
  borderWidth: number;
  monoFont: string | undefined;
}

export const VIBE_THEMES: Record<ThemeVibeId, AppTheme> = {
  modern: {
    vibe: 'modern',
    label: 'Modern',
    tagline: 'Sleek midnight slate & crisp indigo',
    isDark: true,
    bg: '#0A0D14',
    surface: '#131824',
    surfaceElevated: '#1A2132',
    headerBg: '#0E121C',
    tabBarBg: '#0E121C',
    border: '#232B3D',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    accent: '#6366F1',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(99, 102, 241, 0.16)',
    success: '#22C55E',
    successSoft: 'rgba(34, 197, 94, 0.16)',
    danger: '#EF4444',
    dangerSoft: 'rgba(239, 68, 68, 0.16)',
    info: '#38BDF8',
    infoSoft: 'rgba(56, 189, 248, 0.16)',
    cardRadius: 16,
    inputRadius: 12,
    buttonRadius: 12,
    borderWidth: 1,
    monoFont: undefined,
  },
  vibe_coded: {
    vibe: 'vibe_coded',
    label: 'Vibe Coded',
    tagline: 'Obsidian neon glow & cyber accents',
    isDark: true,
    bg: '#05060B',
    surface: '#0E111D',
    surfaceElevated: '#161B2E',
    headerBg: '#090B14',
    tabBarBg: '#090B14',
    border: '#3B2667',
    textPrimary: '#F3F4F6',
    textSecondary: '#A5B4FC',
    textMuted: '#6D6A8A',
    accent: '#A855F7',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(168, 85, 247, 0.2)',
    success: '#10B981',
    successSoft: 'rgba(16, 185, 129, 0.18)',
    danger: '#F43F5E',
    dangerSoft: 'rgba(244, 63, 94, 0.18)',
    info: '#22D3EE',
    infoSoft: 'rgba(34, 211, 238, 0.18)',
    cardRadius: 12,
    inputRadius: 10,
    buttonRadius: 10,
    borderWidth: 1,
    monoFont: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  traditional: {
    vibe: 'traditional',
    label: 'Traditional',
    tagline: 'Warm production paper & classic ink',
    isDark: false,
    bg: '#F5F2EB',
    surface: '#FFFFFF',
    surfaceElevated: '#EFEAE0',
    headerBg: '#EAE4D7',
    tabBarBg: '#EAE4D7',
    border: '#D6CFC0',
    textPrimary: '#1C1917',
    textSecondary: '#57534E',
    textMuted: '#8C857B',
    accent: '#B45309',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(180, 83, 9, 0.12)',
    success: '#15803D',
    successSoft: 'rgba(21, 128, 61, 0.12)',
    danger: '#B91C1C',
    dangerSoft: 'rgba(185, 28, 28, 0.12)',
    info: '#0369A1',
    infoSoft: 'rgba(3, 105, 161, 0.12)',
    cardRadius: 8,
    inputRadius: 6,
    buttonRadius: 6,
    borderWidth: 1,
    monoFont: undefined,
  },
  minimal_light: {
    vibe: 'minimal_light',
    label: 'Minimal Light',
    tagline: 'Crisp iOS-clean white & royal blue',
    isDark: false,
    bg: '#F2F2F7',
    surface: '#FFFFFF',
    surfaceElevated: '#E8E9EF',
    headerBg: '#FFFFFF',
    tabBarBg: '#FFFFFF',
    border: '#E2E4EA',
    textPrimary: '#111827',
    textSecondary: '#4B5563',
    textMuted: '#9CA3AF',
    accent: '#2563EB',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(37, 99, 235, 0.12)',
    success: '#16A34A',
    successSoft: 'rgba(22, 163, 74, 0.12)',
    danger: '#DC2626',
    dangerSoft: 'rgba(220, 38, 38, 0.12)',
    info: '#0284C7',
    infoSoft: 'rgba(2, 132, 199, 0.12)',
    cardRadius: 16,
    inputRadius: 12,
    buttonRadius: 12,
    borderWidth: 1,
    monoFont: undefined,
  },
  cinema: {
    vibe: 'cinema',
    label: 'Cinema Gold',
    tagline: 'Classic dark soundstage & gold',
    isDark: true,
    bg: '#0B0E14',
    surface: '#141923',
    surfaceElevated: '#1C2331',
    headerBg: '#141923',
    tabBarBg: '#141923',
    border: '#263042',
    textPrimary: '#F4F7FB',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    accent: '#F5A623',
    accentText: '#0B0E14',
    accentSoft: 'rgba(245, 166, 35, 0.16)',
    success: '#22C55E',
    successSoft: 'rgba(34, 197, 94, 0.16)',
    danger: '#EF4444',
    dangerSoft: 'rgba(239, 68, 68, 0.16)',
    info: '#38BDF8',
    infoSoft: 'rgba(56, 189, 248, 0.16)',
    cardRadius: 14,
    inputRadius: 10,
    buttonRadius: 10,
    borderWidth: 1,
    monoFont: undefined,
  },
};

export interface AccentSwatch {
  id: AccentColorId;
  label: string;
  hex: string;
  soft: string;
  textOnAccent: string;
}

export const ACCENT_SWATCHES: AccentSwatch[] = [
  { id: 'vibe', label: 'Default', hex: '', soft: '', textOnAccent: '' },
  {
    id: 'amber',
    label: 'Gold',
    hex: '#F5A623',
    soft: 'rgba(245, 166, 35, 0.16)',
    textOnAccent: '#0B0E14',
  },
  {
    id: 'blue',
    label: 'Indigo',
    hex: '#6366F1',
    soft: 'rgba(99, 102, 241, 0.16)',
    textOnAccent: '#FFFFFF',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    hex: '#10B981',
    soft: 'rgba(16, 185, 129, 0.16)',
    textOnAccent: '#0B0E14',
  },
  {
    id: 'purple',
    label: 'Violet',
    hex: '#A855F7',
    soft: 'rgba(168, 85, 247, 0.18)',
    textOnAccent: '#FFFFFF',
  },
  {
    id: 'cyan',
    label: 'Cyan',
    hex: '#06B6D4',
    soft: 'rgba(6, 182, 212, 0.16)',
    textOnAccent: '#0B0E14',
  },
  {
    id: 'coral',
    label: 'Coral',
    hex: '#F97316',
    soft: 'rgba(249, 115, 22, 0.16)',
    textOnAccent: '#FFFFFF',
  },
  {
    id: 'rose',
    label: 'Rose',
    hex: '#F43F5E',
    soft: 'rgba(244, 63, 94, 0.16)',
    textOnAccent: '#FFFFFF',
  },
];

export const VIBE_ORDER: ThemeVibeId[] = [
  'modern',
  'vibe_coded',
  'traditional',
  'minimal_light',
  'cinema',
];
