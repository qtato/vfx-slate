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
  headerText: string;
  headerSubText: string;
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
    label: 'Modern (Liquid Glass)',
    tagline: 'Frosted translucent glass & dynamic aurora',
    isDark: true,
    bg: '#070B14',
    surface: 'rgba(255, 255, 255, 0.08)',
    surfaceElevated: 'rgba(255, 255, 255, 0.11)',
    headerBg: 'rgba(12, 17, 30, 0.62)',
    headerText: '#F8FAFC',
    headerSubText: '#94A3B8',
    tabBarBg: 'rgba(12, 17, 30, 0.72)',
    border: 'rgba(255, 255, 255, 0.18)',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#64748B',
    accent: '#60A5FA',
    accentText: '#060A14',
    accentSoft: 'rgba(96, 165, 250, 0.20)',
    success: '#34D399',
    successSoft: 'rgba(52, 211, 153, 0.18)',
    danger: '#F87171',
    dangerSoft: 'rgba(248, 113, 113, 0.18)',
    info: '#38BDF8',
    infoSoft: 'rgba(56, 189, 248, 0.18)',
    cardRadius: 22,
    inputRadius: 14,
    buttonRadius: 14,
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
    headerText: '#F3F4F6',
    headerSubText: '#A5B4FC',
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
    label: 'Traditional (90s UI)',
    tagline: 'Classic 90s beveled chrome & teal desktop',
    isDark: false,
    bg: '#008080',
    surface: '#C0C0C0',
    surfaceElevated: '#FFFFFF',
    headerBg: '#000080',
    headerText: '#FFFFFF',
    headerSubText: '#D6E4FF',
    tabBarBg: '#C0C0C0',
    border: '#808080',
    textPrimary: '#000000',
    textSecondary: '#222222',
    textMuted: '#555555',
    accent: '#000080',
    accentText: '#FFFFFF',
    accentSoft: '#D6E4FF',
    success: '#008000',
    successSoft: '#D8F5D8',
    danger: '#AA0000',
    dangerSoft: '#FADBD8',
    info: '#000080',
    infoSoft: '#D6E4FF',
    cardRadius: 0,
    inputRadius: 0,
    buttonRadius: 0,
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
    headerText: '#111827',
    headerSubText: '#4B5563',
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
    headerText: '#F4F7FB',
    headerSubText: '#94A3B8',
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
