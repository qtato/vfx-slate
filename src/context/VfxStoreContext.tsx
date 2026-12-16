import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createChecklistFromTemplate,
  createDemoProject,
  EMPTY_CAMERA_DATA,
  makeId,
} from '../data/templates';
import {
  loadLastSyncedAt,
  loadProjects,
  loadSelection,
  loadSyncConfig,
  saveLastSyncedAt,
  saveProjects,
  saveSelection,
  saveSyncConfig,
} from '../storage/localStore';
import {
  isSyncConfigured,
  pullAllProjects,
  pushAllProjects,
  syncProjectsTwoWay,
  testCloudConnection,
} from '../sync/cloudSync';
import type {
  CameraData,
  ChecklistCategory,
  MediaReference,
  Project,
  Scene,
  Shot,
  ShotStatus,
  ShotTemplateType,
  SyncConfig,
  SyncStatus,
} from '../types/vfx';

interface VfxStoreContextValue {
  isLoaded: boolean;
  projects: Project[];
  activeProjectId: string | null;
  activeSceneId: string | null;
  activeShotId: string | null;
  activeProject: Project | null;
  activeScene: Scene | null;
  activeShot: Shot | null;
  previousShotInScene: Shot | null;
  syncConfig: SyncConfig;
  syncStatus: SyncStatus;

  selectProject: (projectId: string | null) => void;
  selectShot: (projectId: string, sceneId: string, shotId: string) => void;

  addProject: (input: {
    name: string;
    productionCode: string;
    director: string;
    vfxSupervisor: string;
    shootDate: string;
    location: string;
  }) => string;
  deleteProject: (projectId: string) => void;
  resetDemoProject: () => void;

  addScene: (
    projectId: string,
    input: {
      sceneNumber: string;
      title: string;
      intExt: Scene['intExt'];
      timeOfDay: Scene['timeOfDay'];
      location: string;
    }
  ) => string;
  deleteScene: (projectId: string, sceneId: string) => void;

  addShot: (
    projectId: string,
    sceneId: string,
    input: {
      shotCode: string;
      description: string;
      slateNumber: string;
      vfxTags: string[];
      templateType: ShotTemplateType;
    }
  ) => string;
  deleteShot: (projectId: string, sceneId: string, shotId: string) => void;
  setShotStatus: (status: ShotStatus) => void;
  incrementTake: (delta?: number) => void;
  updateShotNotes: (notes: string, postNotes: string) => void;

  toggleChecklistItem: (itemId: string) => void;
  toggleChecklistNA: (itemId: string) => void;
  updateChecklistNote: (itemId: string, note: string) => void;
  addCustomChecklistItem: (input: {
    category: ChecklistCategory;
    title: string;
    subtitle: string;
    critical: boolean;
  }) => void;
  deleteChecklistItem: (itemId: string) => void;

  updateCameraData: (patch: Partial<CameraData>) => void;
  copyPreviousShotCameraData: () => boolean;

  addMediaReference: (media: Omit<MediaReference, 'id' | 'createdAt'>) => void;
  deleteMediaReference: (mediaId: string) => void;
  updateMediaCaption: (mediaId: string, caption: string) => void;

  importProjectsFromJson: (imported: Project[]) => number;

  updateSyncConfig: (patch: Partial<SyncConfig>) => void;
  runTestConnection: () => Promise<{ ok: boolean; message: string }>;
  runTwoWaySync: () => Promise<void>;
  runPushSync: () => Promise<void>;
  runPullSync: () => Promise<void>;
}

const DEFAULT_SYNC_CONFIG: SyncConfig = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  workspaceCode: '',
  autoSync: false,
};

const VfxStoreContext = createContext<VfxStoreContextValue | null>(null);

export const VfxStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);
  const [activeShotId, setActiveShotId] = useState<string | null>(null);
  const [syncConfig, setSyncConfig] = useState<SyncConfig>(DEFAULT_SYNC_CONFIG);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    lastSyncedAt: null,
    pendingChanges: false,
    state: 'idle',
    message: 'Offline-first local storage active.',
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [storedProjects, storedSelection, storedSync, lastSync] = await Promise.all([
        loadProjects(),
        loadSelection(),
        loadSyncConfig(),
        loadLastSyncedAt(),
      ]);

      if (!mounted) return;

      const initialProjects =
        storedProjects && storedProjects.length > 0 ? storedProjects : [createDemoProject()];

      setProjects(initialProjects);

      const firstProj =
        initialProjects.find((p) => p.id === storedSelection?.projectId) || initialProjects[0] || null;
      const firstScene =
        firstProj?.scenes.find((s) => s.id === storedSelection?.sceneId) ||
        firstProj?.scenes[0] ||
        null;
      const firstShot =
        firstScene?.shots.find((sh) => sh.id === storedSelection?.shotId) ||
        firstScene?.shots[0] ||
        null;

      setActiveProjectId(firstProj?.id ?? null);
      setActiveSceneId(firstScene?.id ?? null);
      setActiveShotId(firstShot?.id ?? null);

      if (storedSync) setSyncConfig(storedSync);
      if (lastSync) {
        setSyncStatus((prev) => ({
          ...prev,
          lastSyncedAt: lastSync,
          state: 'synced',
          message: 'Last synced from cloud.',
        }));
      }

      setIsLoaded(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    saveProjects(projects);
  }, [projects, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    saveSelection({
      projectId: activeProjectId,
      sceneId: activeSceneId,
      shotId: activeShotId,
    });
  }, [activeProjectId, activeSceneId, activeShotId, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    saveSyncConfig(syncConfig);
  }, [syncConfig, isLoaded]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const activeScene = useMemo(
    () => activeProject?.scenes.find((s) => s.id === activeSceneId) || null,
    [activeProject, activeSceneId]
  );

  const activeShot = useMemo(
    () => activeScene?.shots.find((sh) => sh.id === activeShotId) || null,
    [activeScene, activeShotId]
  );

  const previousShotInScene = useMemo(() => {
    if (!activeScene || !activeShotId) return null;
    const idx = activeScene.shots.findIndex((sh) => sh.id === activeShotId);
    return idx > 0 ? activeScene.shots[idx - 1] : null;
  }, [activeScene, activeShotId]);

  const mutateProjects = (updater: (prev: Project[]) => Project[]) => {
    setProjects((prev) => updater(prev));
    setSyncStatus((prev) => ({
      ...prev,
      pendingChanges: true,
    }));
  };

  const updateActiveShot = (updater: (shot: Shot) => Shot) => {
    if (!activeProjectId || !activeSceneId || !activeShotId) return;
    const now = new Date().toISOString();
    mutateProjects((prev) =>
      prev.map((p) =>
        p.id !== activeProjectId
          ? p
          : {
              ...p,
              updatedAt: now,
              scenes: p.scenes.map((sc) =>
                sc.id !== activeSceneId
                  ? sc
                  : {
                      ...sc,
                      shots: sc.shots.map((sh) =>
                        sh.id !== activeShotId ? sh : { ...updater(sh), updatedAt: now }
                      ),
                    }
              ),
            }
      )
    );
  };

  const selectProject = (projectId: string | null) => {
    setActiveProjectId(projectId);
    if (!projectId) {
      setActiveSceneId(null);
      setActiveShotId(null);
      return;
    }
    const proj = projects.find((p) => p.id === projectId);
    const sc = proj?.scenes[0] || null;
    const sh = sc?.shots[0] || null;
    setActiveSceneId(sc?.id ?? null);
    setActiveShotId(sh?.id ?? null);
  };

  const selectShot = (projectId: string, sceneId: string, shotId: string) => {
    setActiveProjectId(projectId);
    setActiveSceneId(sceneId);
    setActiveShotId(shotId);
  };

  const addProject: VfxStoreContextValue['addProject'] = (input) => {
    const id = makeId('proj');
    const sceneId = makeId('sc');
    const shotId = makeId('sh');
    const now = new Date().toISOString();

    const newProj: Project = {
      id,
      name: input.name.trim() || 'Untitled Shoot',
      productionCode: input.productionCode.trim(),
      director: input.director.trim(),
      vfxSupervisor: input.vfxSupervisor.trim(),
      shootDate: input.shootDate.trim() || now.slice(0, 10),
      location: input.location.trim(),
      notes: '',
      updatedAt: now,
      scenes: [
        {
          id: sceneId,
          sceneNumber: '01',
          title: 'Main Setup',
          intExt: 'INT',
          timeOfDay: 'DAY',
          location: input.location.trim(),
          notes: '',
          shots: [
            {
              id: shotId,
              shotCode: 'SH 010',
              description: 'Primary VFX setup',
              vfxTags: ['HDRI', '3DGS'],
              status: 'prep',
              slateNumber: '01-1',
              takesCount: 0,
              templateType: 'full_vfx_3dgs',
              cameraData: { ...EMPTY_CAMERA_DATA },
              checklist: createChecklistFromTemplate('full_vfx_3dgs'),
              media: [],
              notes: '',
              postNotes: '',
              updatedAt: now,
            },
          ],
        },
      ],
    };

    mutateProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(id);
    setActiveSceneId(sceneId);
    setActiveShotId(shotId);
    return id;
  };

  const deleteProject = (projectId: string) => {
    mutateProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      if (activeProjectId === projectId) {
        const fallback = next[0] || null;
        setActiveProjectId(fallback?.id ?? null);
        setActiveSceneId(fallback?.scenes[0]?.id ?? null);
        setActiveShotId(fallback?.scenes[0]?.shots[0]?.id ?? null);
      }
      return next;
    });
  };

  const resetDemoProject = () => {
    const demo = createDemoProject();
    mutateProjects((prev) => [demo, ...prev.filter((p) => p.id !== demo.id)]);
    setActiveProjectId(demo.id);
    setActiveSceneId(demo.scenes[0].id);
    setActiveShotId(demo.scenes[0].shots[0].id);
  };

  const addScene: VfxStoreContextValue['addScene'] = (projectId, input) => {
    const id = makeId('sc');
    const now = new Date().toISOString();
    const newScene: Scene = {
      id,
      sceneNumber: input.sceneNumber.trim() || '01',
      title: input.title.trim() || 'New Scene',
      intExt: input.intExt,
      timeOfDay: input.timeOfDay,
      location: input.location.trim(),
      notes: '',
      shots: [],
    };
    mutateProjects((prev) =>
      prev.map((p) =>
        p.id !== projectId ? p : { ...p, updatedAt: now, scenes: [...p.scenes, newScene] }
      )
    );
    return id;
  };

  const deleteScene = (projectId: string, sceneId: string) => {
    const now = new Date().toISOString();
    mutateProjects((prev) =>
      prev.map((p) =>
        p.id !== projectId
          ? p
          : { ...p, updatedAt: now, scenes: p.scenes.filter((s) => s.id !== sceneId) }
      )
    );
    if (activeSceneId === sceneId) {
      setActiveSceneId(null);
      setActiveShotId(null);
    }
  };

  const addShot: VfxStoreContextValue['addShot'] = (projectId, sceneId, input) => {
    const id = makeId('sh');
    const now = new Date().toISOString();
    const newShot: Shot = {
      id,
      shotCode: input.shotCode.trim() || 'SH 010',
      description: input.description.trim(),
      vfxTags: input.vfxTags,
      status: 'prep',
      slateNumber: input.slateNumber.trim(),
      takesCount: 0,
      templateType: input.templateType,
      cameraData: { ...EMPTY_CAMERA_DATA },
      checklist: createChecklistFromTemplate(input.templateType),
      media: [],
      notes: '',
      postNotes: '',
      updatedAt: now,
    };

    mutateProjects((prev) =>
      prev.map((p) =>
        p.id !== projectId
          ? p
          : {
              ...p,
              updatedAt: now,
              scenes: p.scenes.map((sc) =>
                sc.id !== sceneId ? sc : { ...sc, shots: [...sc.shots, newShot] }
              ),
            }
      )
    );
    setActiveProjectId(projectId);
    setActiveSceneId(sceneId);
    setActiveShotId(id);
    return id;
  };

  const deleteShot = (projectId: string, sceneId: string, shotId: string) => {
    const now = new Date().toISOString();
    mutateProjects((prev) =>
      prev.map((p) =>
        p.id !== projectId
          ? p
          : {
              ...p,
              updatedAt: now,
              scenes: p.scenes.map((sc) =>
                sc.id !== sceneId
                  ? sc
                  : { ...sc, shots: sc.shots.filter((sh) => sh.id !== shotId) }
              ),
            }
      )
    );
    if (activeShotId === shotId) {
      setActiveShotId(null);
    }
  };

  const setShotStatus = (status: ShotStatus) => {
    updateActiveShot((sh) => ({ ...sh, status }));
  };

  const incrementTake = (delta = 1) => {
    updateActiveShot((sh) => ({
      ...sh,
      takesCount: Math.max(0, sh.takesCount + delta),
    }));
  };

  const updateShotNotes = (notes: string, postNotes: string) => {
    updateActiveShot((sh) => ({ ...sh, notes, postNotes }));
  };

  const toggleChecklistItem = (itemId: string) => {
    const now = new Date().toISOString();
    updateActiveShot((sh) => ({
      ...sh,
      checklist: sh.checklist.map((item) =>
        item.id !== itemId
          ? item
          : {
              ...item,
              checked: !item.checked,
              notApplicable: false,
              checkedAt: !item.checked ? now : undefined,
            }
      ),
    }));
  };

  const toggleChecklistNA = (itemId: string) => {
    updateActiveShot((sh) => ({
      ...sh,
      checklist: sh.checklist.map((item) =>
        item.id !== itemId
          ? item
          : {
              ...item,
              notApplicable: !item.notApplicable,
              checked: false,
            }
      ),
    }));
  };

  const updateChecklistNote = (itemId: string, note: string) => {
    updateActiveShot((sh) => ({
      ...sh,
      checklist: sh.checklist.map((item) => (item.id !== itemId ? item : { ...item, note })),
    }));
  };

  const addCustomChecklistItem: VfxStoreContextValue['addCustomChecklistItem'] = (input) => {
    updateActiveShot((sh) => ({
      ...sh,
      checklist: [
        ...sh.checklist,
        {
          id: makeId('chk'),
          category: input.category,
          title: input.title.trim() || 'Custom Check',
          subtitle: input.subtitle.trim() || 'Custom on-set verification item.',
          checked: false,
          critical: input.critical,
          notApplicable: false,
          note: '',
          custom: true,
        },
      ],
    }));
  };

  const deleteChecklistItem = (itemId: string) => {
    updateActiveShot((sh) => ({
      ...sh,
      checklist: sh.checklist.filter((item) => item.id !== itemId),
    }));
  };

  const updateCameraData = (patch: Partial<CameraData>) => {
    updateActiveShot((sh) => ({
      ...sh,
      cameraData: { ...sh.cameraData, ...patch },
    }));
  };

  const copyPreviousShotCameraData = () => {
    if (!previousShotInScene) return false;
    const prevCam = previousShotInScene.cameraData;
    updateActiveShot((sh) => ({
      ...sh,
      cameraData: { ...prevCam },
    }));
    return true;
  };

  const addMediaReference: VfxStoreContextValue['addMediaReference'] = (media) => {
    const newMedia: MediaReference = {
      ...media,
      id: makeId('med'),
      createdAt: new Date().toISOString(),
    };
    updateActiveShot((sh) => ({
      ...sh,
      media: [newMedia, ...sh.media],
    }));
  };

  const deleteMediaReference = (mediaId: string) => {
    updateActiveShot((sh) => ({
      ...sh,
      media: sh.media.filter((m) => m.id !== mediaId),
    }));
  };

  const updateMediaCaption = (mediaId: string, caption: string) => {
    updateActiveShot((sh) => ({
      ...sh,
      media: sh.media.map((m) => (m.id !== mediaId ? m : { ...m, caption })),
    }));
  };

  const importProjectsFromJson = (imported: Project[]) => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    imported.forEach((p) => map.set(p.id, p));
    const merged = Array.from(map.values());
    mutateProjects(() => merged);
    if (imported[0]) {
      setActiveProjectId(imported[0].id);
      setActiveSceneId(imported[0].scenes[0]?.id ?? null);
      setActiveShotId(imported[0].scenes[0]?.shots[0]?.id ?? null);
    }
    return imported.length;
  };

  const updateSyncConfig = (patch: Partial<SyncConfig>) => {
    setSyncConfig((prev) => ({ ...prev, ...patch }));
  };

  const runTestConnection = async () => {
    return testCloudConnection(syncConfig);
  };

  const runTwoWaySync = async () => {
    if (!isSyncConfigured(syncConfig)) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        message: 'Enter Supabase URL, Anon Key, and Workspace Code first.',
      }));
      return;
    }
    setSyncStatus((prev) => ({ ...prev, state: 'syncing', message: 'Syncing with cloud...' }));
    try {
      const res = await syncProjectsTwoWay(syncConfig, projects);
      setProjects(res.mergedProjects);
      await saveLastSyncedAt(res.syncedAt);
      setSyncStatus({
        lastSyncedAt: res.syncedAt,
        pendingChanges: false,
        state: 'synced',
        message: `Synced: ${res.pushedCount} pushed, ${res.pulledCount} pulled.`,
      });
    } catch (err) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        message: err instanceof Error ? err.message : 'Sync failed.',
      }));
    }
  };

  const runPushSync = async () => {
    setSyncStatus((prev) => ({ ...prev, state: 'syncing', message: 'Pushing to cloud...' }));
    try {
      const res = await pushAllProjects(syncConfig, projects);
      await saveLastSyncedAt(res.syncedAt);
      setSyncStatus({
        lastSyncedAt: res.syncedAt,
        pendingChanges: false,
        state: 'synced',
        message: `Pushed ${res.pushedCount} project(s) to cloud.`,
      });
    } catch (err) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        message: err instanceof Error ? err.message : 'Push failed.',
      }));
    }
  };

  const runPullSync = async () => {
    setSyncStatus((prev) => ({ ...prev, state: 'syncing', message: 'Pulling from cloud...' }));
    try {
      const res = await pullAllProjects(syncConfig);
      if (res.projects.length > 0) {
        setProjects(res.projects);
        const first = res.projects[0];
        setActiveProjectId(first.id);
        setActiveSceneId(first.scenes[0]?.id ?? null);
        setActiveShotId(first.scenes[0]?.shots[0]?.id ?? null);
      }
      await saveLastSyncedAt(res.syncedAt);
      setSyncStatus({
        lastSyncedAt: res.syncedAt,
        pendingChanges: false,
        state: 'synced',
        message: `Pulled ${res.projects.length} project(s) from cloud.`,
      });
    } catch (err) {
      setSyncStatus((prev) => ({
        ...prev,
        state: 'error',
        message: err instanceof Error ? err.message : 'Pull failed.',
      }));
    }
  };

  return (
    <VfxStoreContext.Provider
      value={{
        isLoaded,
        projects,
        activeProjectId,
        activeSceneId,
        activeShotId,
        activeProject,
        activeScene,
        activeShot,
        previousShotInScene,
        syncConfig,
        syncStatus,
        selectProject,
        selectShot,
        addProject,
        deleteProject,
        resetDemoProject,
        addScene,
        deleteScene,
        addShot,
        deleteShot,
        setShotStatus,
        incrementTake,
        updateShotNotes,
        toggleChecklistItem,
        toggleChecklistNA,
        updateChecklistNote,
        addCustomChecklistItem,
        deleteChecklistItem,
        updateCameraData,
        copyPreviousShotCameraData,
        addMediaReference,
        deleteMediaReference,
        updateMediaCaption,
        importProjectsFromJson,
        updateSyncConfig,
        runTestConnection,
        runTwoWaySync,
        runPushSync,
        runPullSync,
      }}
    >
      {children}
    </VfxStoreContext.Provider>
  );
};

export function useVfxStore(): VfxStoreContextValue {
  const ctx = useContext(VfxStoreContext);
  if (!ctx) throw new Error('useVfxStore must be used inside VfxStoreProvider');
  return ctx;
}
