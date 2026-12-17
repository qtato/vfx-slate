import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Project } from '../types/vfx';

const KEYS = {
  PROJECTS: '@vfx_slate/projects_v1',
  SELECTION: '@vfx_slate/selection_v1',
};

export interface SavedSelection {
  projectId: string | null;
}

export async function loadProjects(): Promise<Project[] | null> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.PROJECTS);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveProjects(projects: Project[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.PROJECTS, JSON.stringify(projects));
  } catch {
    // Ignore
  }
}

export async function loadSelection(): Promise<SavedSelection | null> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SELECTION);
    if (!raw) return null;
    return JSON.parse(raw) as SavedSelection;
  } catch {
    return null;
  }
}

export async function saveSelection(selection: SavedSelection): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SELECTION, JSON.stringify(selection));
  } catch {
    // Ignore
  }
}

export async function loadUserProjectsCache(uid: string): Promise<Project[] | null> {
  try {
    const raw = await AsyncStorage.getItem(`@vfx_slate/user_projects_${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveUserProjectsCache(
  uid: string,
  projects: Project[]
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `@vfx_slate/user_projects_${uid}`,
      JSON.stringify(projects)
    );
  } catch {
    // Ignore
  }
}

export async function loadCustomDisplayName(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(`@vfx_slate/display_name_${key}`);
  } catch {
    return null;
  }
}

export async function saveCustomDisplayName(
  key: string,
  name: string
): Promise<void> {
  try {
    await AsyncStorage.setItem(`@vfx_slate/display_name_${key}`, name);
  } catch {
    // Ignore
  }
}
