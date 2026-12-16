import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Project, SyncConfig } from '../types/vfx';

const KEYS = {
  PROJECTS: '@vfx_slate/projects_v1',
  SELECTION: '@vfx_slate/selection_v1',
  SYNC_CONFIG: '@vfx_slate/sync_config_v1',
  LAST_SYNCED: '@vfx_slate/last_synced_v1',
};

export interface SavedSelection {
  projectId: string | null;
  sceneId: string | null;
  shotId: string | null;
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
    // Ignore storage write errors in restricted environments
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

export async function loadSyncConfig(): Promise<SyncConfig | null> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SYNC_CONFIG);
    if (!raw) return null;
    return JSON.parse(raw) as SyncConfig;
  } catch {
    return null;
  }
}

export async function saveSyncConfig(config: SyncConfig): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SYNC_CONFIG, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export async function loadLastSyncedAt(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEYS.LAST_SYNCED);
  } catch {
    return null;
  }
}

export async function saveLastSyncedAt(iso: string | null): Promise<void> {
  try {
    if (iso) {
      await AsyncStorage.setItem(KEYS.LAST_SYNCED, iso);
    } else {
      await AsyncStorage.removeItem(KEYS.LAST_SYNCED);
    }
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
