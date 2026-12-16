import type { ChecklistCategory } from '../types/vfx';

export const colors = {
  bg: '#0B0E14',
  surface: '#141923',
  surfaceElevated: '#1C2331',
  border: '#263042',
  textPrimary: '#F4F7FB',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  accent: '#F5A623',
  accentSoft: 'rgba(245, 166, 35, 0.16)',
  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.16)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.16)',
  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',
  purple: '#A855F7',
  purpleSoft: 'rgba(168, 85, 247, 0.16)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

export interface CategoryMeta {
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  softColor: string;
}

export const CATEGORY_META: Record<ChecklistCategory, CategoryMeta> = {
  lighting: {
    label: 'Lighting, HDRI & Color Ref',
    shortLabel: 'Lighting/HDRI',
    icon: 'sunny-outline',
    color: colors.accent,
    softColor: colors.accentSoft,
  },
  plates: {
    label: 'Plates, Camera & Matchmove',
    shortLabel: 'Plates/Cam',
    icon: 'videocam-outline',
    color: colors.success,
    softColor: colors.successSoft,
  },
  subject_ref: {
    label: 'Subject Reference (All Angles)',
    shortLabel: 'Subject Ref',
    icon: 'body-outline',
    color: colors.info,
    softColor: colors.infoSoft,
  },
  capture_3dgs: {
    label: '3DGS Video & Photogrammetry',
    shortLabel: '3DGS/Scan',
    icon: 'cube-outline',
    color: '#2DD4BF',
    softColor: 'rgba(45, 212, 191, 0.16)',
  },
  post_handoff: {
    label: 'Post-Production Turnover & DIT',
    shortLabel: 'Post Handoff',
    icon: 'layers-outline',
    color: colors.purple,
    softColor: colors.purpleSoft,
  },
};

export const CATEGORY_ORDER: ChecklistCategory[] = [
  'lighting',
  'plates',
  'subject_ref',
  'capture_3dgs',
  'post_handoff',
];
