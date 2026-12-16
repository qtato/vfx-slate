import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_TEMPLATE_ITEMS,
  createChecklistFromCategories,
  createChecklistFromTemplate,
  createChecklistItemFromDef,
  createDemoProject,
  EMPTY_CAMERA_DATA,
  makeId,
} from '../data/templates';
import { isFirebaseConfigured } from '../config/firebaseConfig';
import {
  completeRedirectSignIn,
  signInWithGoogle,
  signOutGoogle,
  subscribeToAuthState,
} from '../services/firebase';
import {
  createOrRotateShareCode,
  deleteCloudProject,
  disableProjectSharing,
  joinProjectByShareCode,
  removeProjectMember,
  subscribeToUserProjects,
  upsertCloudProject,
} from '../services/firestoreSync';
import {
  loadProjects,
  loadSelection,
  loadUserProjectsCache,
  saveProjects,
  saveSelection,
  saveUserProjectsCache,
} from '../storage/localStore';
import type {
  CameraData,
  ChecklistCategory,
  CloudSyncStatus,
  MediaReference,
  Project,
  Scene,
  Shot,
  ShotStatus,
  ShotTemplateType,
  UserProfile,
} from '../types/vfx';

interface VfxStoreContextValue {
  isLoaded: boolean;
  firebaseConfigured: boolean;
  user: UserProfile | null;
  authLoading: boolean;
  authError: string | null;
  cloudStatus: CloudSyncStatus;
  localGuestProjectsCount: number;

  projects: Project[];
  activeProjectId: string | null;
  activeSceneId: string | null;
  activeShotId: string | null;
  activeProject: Project | null;
  activeScene: Scene | null;
  activeShot: Shot | null;
  previousShotInScene: Shot | null;

  signInGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  importLocalProjectsToCloud: () => Promise<number>;
  generateProjectShareCode: (projectId: string) => Promise<string>;
  disableSharing: (projectId: string) => Promise<void>;
  joinByShareCode: (code: string) => Promise<{ projectId: string; projectName: string }>;
  removeCollaborator: (projectId: string, memberUid: string) => Promise<void>;
  leaveSharedProject: (projectId: string) => Promise<void>;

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
      notes?: string;
      starterShotCategories?: ChecklistCategory[];
    }
  ) => string;
  updateScene: (
    projectId: string,
    sceneId: string,
    patch: Partial<
      Pick<Scene, 'sceneNumber' | 'title' | 'intExt' | 'timeOfDay' | 'location' | 'notes'>
    >
  ) => void;
  reorderScene: (projectId: string, sceneId: string, direction: 'up' | 'down') => void;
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
      selectedCategories?: ChecklistCategory[];
    }
  ) => string;
  updateShotInfo: (
    projectId: string,
    sceneId: string,
    shotId: string,
    patch: Partial<Pick<Shot, 'shotCode' | 'slateNumber' | 'description' | 'vfxTags'>>
  ) => void;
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
  toggleStandardChecklistItem: (templateKey: string) => void;
  toggleChecklistCategoryOnActiveShot: (category: ChecklistCategory) => void;

  updateCameraData: (patch: Partial<CameraData>) => void;
  copyPreviousShotCameraData: () => boolean;

  addMediaReference: (media: Omit<MediaReference, 'id' | 'createdAt'>) => void;
  deleteMediaReference: (mediaId: string) => void;
  updateMediaCaption: (mediaId: string, caption: string) => void;

  importProjectsFromJson: (imported: Project[]) => number;
}

const VfxStoreContext = createContext<VfxStoreContextValue | null>(null);

export const VfxStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const firebaseConfigured = isFirebaseConfigured();
  const [isLoaded, setIsLoaded] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>({
    mode: 'offline',
    message: 'Offline local mode active.',
    lastSyncedAt: null,
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [localGuestProjectsCount, setLocalGuestProjectsCount] = useState(0);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);
  const [activeShotId, setActiveShotId] = useState<string | null>(null);

  const userRef = useRef<UserProfile | null>(null);
  userRef.current = user;

  // Initial local load + Firebase Auth subscription
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [storedProjects, storedSelection] = await Promise.all([
        loadProjects(),
        loadSelection(),
      ]);
      if (!mounted) return;

      const guestProjects =
        storedProjects && storedProjects.length > 0 ? storedProjects : [createDemoProject()];
      setLocalGuestProjectsCount(storedProjects ? storedProjects.length : 0);
      setProjects(guestProjects);

      const firstProj =
        guestProjects.find((p) => p.id === storedSelection?.projectId) || guestProjects[0] || null;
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
      setIsLoaded(true);
    })();

    if (!firebaseConfigured) {
      return () => {
        mounted = false;
      };
    }

    completeRedirectSignIn().catch(() => {});
    const unsubAuth = subscribeToAuthState((nextUser) => {
      if (!mounted) return;
      setUser(nextUser);
      if (!nextUser) {
        setCloudStatus({
          mode: 'offline',
          message: 'Sign in with Google for personal & shared sync.',
          lastSyncedAt: null,
        });
      }
    });

    return () => {
      mounted = false;
      unsubAuth();
    };
  }, [firebaseConfigured]);

  // Real-time Firestore subscription when signed in
  useEffect(() => {
    if (!user || !firebaseConfigured) return;

    let active = true;
    setCloudStatus({
      mode: 'connecting',
      message: 'Connecting to live Firestore sync...',
      lastSyncedAt: null,
    });

    loadUserProjectsCache(user.uid).then((cached) => {
      if (active && cached && cached.length > 0) {
        setProjects(cached);
      }
    });

    const unsub = subscribeToUserProjects(
      user.uid,
      (cloudProjects) => {
        if (!active) return;
        setProjects(cloudProjects);
        saveUserProjectsCache(user.uid, cloudProjects);
        setCloudStatus({
          mode: 'live',
          message: `Live Sync Active • ${cloudProjects.length} project(s)`,
          lastSyncedAt: new Date().toISOString(),
        });

        setActiveProjectId((currProjId) => {
          const found = cloudProjects.find((p) => p.id === currProjId) || cloudProjects[0] || null;
          if (found && found.id !== currProjId) {
            setActiveSceneId(found.scenes[0]?.id ?? null);
            setActiveShotId(found.scenes[0]?.shots[0]?.id ?? null);
          }
          return found?.id ?? null;
        });
      },
      (err) => {
        if (!active) return;
        setCloudStatus({
          mode: 'error',
          message: err.message || 'Firestore sync error.',
          lastSyncedAt: null,
        });
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [user, firebaseConfigured]);

  // Persist local guest storage when signed out
  useEffect(() => {
    if (!isLoaded || user) return;
    saveProjects(projects);
    setLocalGuestProjectsCount(projects.length);
  }, [projects, isLoaded, user]);

  useEffect(() => {
    if (!isLoaded) return;
    saveSelection({
      projectId: activeProjectId,
      sceneId: activeSceneId,
      shotId: activeShotId,
    });
  }, [activeProjectId, activeSceneId, activeShotId, isLoaded]);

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

  const syncMutatedProject = (updatedProject: Project) => {
    const currentUser = userRef.current;
    if (!currentUser || !firebaseConfigured) return;
    upsertCloudProject(updatedProject, currentUser).catch((err) => {
      setCloudStatus((prev) => ({
        ...prev,
        mode: 'error',
        message: err instanceof Error ? err.message : 'Cloud write failed (cached locally).',
      }));
    });
  };

  const mutateProjectById = (projectId: string, updater: (p: Project) => Project) => {
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const next = { ...updater(p), updatedAt: now };
        syncMutatedProject(next);
        return next;
      })
    );
  };

  const updateActiveShot = (updater: (shot: Shot) => Shot) => {
    if (!activeProjectId || !activeSceneId || !activeShotId) return;
    const now = new Date().toISOString();
    mutateProjectById(activeProjectId, (p) => ({
      ...p,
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
    }));
  };

  const signInGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const signOutUser = async () => {
    await signOutGoogle();
    const stored = await loadProjects();
    const guest = stored && stored.length > 0 ? stored : [createDemoProject()];
    setProjects(guest);
    setActiveProjectId(guest[0]?.id ?? null);
    setActiveSceneId(guest[0]?.scenes[0]?.id ?? null);
    setActiveShotId(guest[0]?.scenes[0]?.shots[0]?.id ?? null);
  };

  const importLocalProjectsToCloud = async () => {
    if (!user) throw new Error('Sign in with Google first.');
    const local = (await loadProjects()) || [];
    for (const proj of local) {
      await upsertCloudProject(proj, user);
    }
    return local.length;
  };

  const generateProjectShareCode = async (projectId: string) => {
    if (!user) throw new Error('Sign in with Google to generate a Share Code.');
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) throw new Error('Project not found.');
    const code = await createOrRotateShareCode(proj, user);
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, shareCode: code } : p))
    );
    return code;
  };

  const disableSharing = async (projectId: string) => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;
    await disableProjectSharing(proj);
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, shareCode: null } : p))
    );
  };

  const joinByShareCode = async (code: string) => {
    if (!user) throw new Error('Sign in with Google first to join a shared project.');
    const res = await joinProjectByShareCode(code, user);
    setActiveProjectId(res.projectId);
    return res;
  };

  const removeCollaborator = async (projectId: string, memberUid: string) => {
    await removeProjectMember(projectId, memberUid);
  };

  const leaveSharedProject = async (projectId: string) => {
    if (!user) return;
    await removeProjectMember(projectId, user.uid);
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
      setActiveSceneId(null);
      setActiveShotId(null);
    }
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
      vfxSupervisor: input.vfxSupervisor.trim() || user?.displayName || '',
      shootDate: input.shootDate.trim() || now.slice(0, 10),
      location: input.location.trim(),
      notes: '',
      updatedAt: now,
      ownerUid: user?.uid,
      ownerName: user?.displayName,
      ownerEmail: user?.email,
      memberUids: user ? [user.uid] : undefined,
      members: user
        ? {
            [user.uid]: {
              uid: user.uid,
              name: user.displayName,
              email: user.email,
              photoURL: user.photoURL,
              role: 'owner',
              joinedAt: now,
            },
          }
        : undefined,
      shareCode: null,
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

    setProjects((prev) => [newProj, ...prev]);
    syncMutatedProject(newProj);
    setActiveProjectId(id);
    setActiveSceneId(sceneId);
    setActiveShotId(shotId);
    return id;
  };

  const deleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      if (activeProjectId === projectId) {
        const fallback = next[0] || null;
        setActiveProjectId(fallback?.id ?? null);
        setActiveSceneId(fallback?.scenes[0]?.id ?? null);
        setActiveShotId(fallback?.scenes[0]?.shots[0]?.id ?? null);
      }
      return next;
    });
    if (user && firebaseConfigured && target) {
      deleteCloudProject(projectId, target.shareCode).catch(() => {});
    }
  };

  const resetDemoProject = () => {
    const demo = createDemoProject();
    setProjects((prev) => [demo, ...prev.filter((p) => p.id !== demo.id)]);
    syncMutatedProject(demo);
    setActiveProjectId(demo.id);
    setActiveSceneId(demo.scenes[0].id);
    setActiveShotId(demo.scenes[0].shots[0].id);
  };

  const addScene: VfxStoreContextValue['addScene'] = (projectId, input) => {
    const id = makeId('sc');
    const now = new Date().toISOString();
    const starterCats = input.starterShotCategories;
    const starterShot: Shot | null =
      starterCats && starterCats.length > 0
        ? {
            id: makeId('sh'),
            shotCode: 'SH 010',
            description: `${input.title.trim() || 'Scene'} primary setup`,
            vfxTags: ['HDRI'],
            status: 'prep',
            slateNumber: `${input.sceneNumber.trim() || '01'}-1`,
            takesCount: 0,
            templateType: 'full_vfx_3dgs',
            cameraData: { ...EMPTY_CAMERA_DATA },
            checklist: createChecklistFromCategories(starterCats),
            media: [],
            notes: '',
            postNotes: '',
            updatedAt: now,
          }
        : null;

    const newScene: Scene = {
      id,
      sceneNumber: input.sceneNumber.trim() || '01',
      title: input.title.trim() || 'New Scene',
      intExt: input.intExt,
      timeOfDay: input.timeOfDay,
      location: input.location.trim(),
      notes: input.notes?.trim() || '',
      shots: starterShot ? [starterShot] : [],
    };
    mutateProjectById(projectId, (p) => ({
      ...p,
      scenes: [...p.scenes, newScene],
    }));
    if (starterShot) {
      setActiveProjectId(projectId);
      setActiveSceneId(id);
      setActiveShotId(starterShot.id);
    }
    return id;
  };

  const updateScene: VfxStoreContextValue['updateScene'] = (projectId, sceneId, patch) => {
    mutateProjectById(projectId, (p) => ({
      ...p,
      scenes: p.scenes.map((s) => (s.id !== sceneId ? s : { ...s, ...patch })),
    }));
  };

  const reorderScene: VfxStoreContextValue['reorderScene'] = (
    projectId,
    sceneId,
    direction
  ) => {
    mutateProjectById(projectId, (p) => {
      const idx = p.scenes.findIndex((s) => s.id === sceneId);
      if (idx < 0) return p;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= p.scenes.length) return p;
      const next = [...p.scenes];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...p, scenes: next };
    });
  };

  const deleteScene = (projectId: string, sceneId: string) => {
    const proj = projects.find((p) => p.id === projectId);
    const remainingScenes = proj ? proj.scenes.filter((s) => s.id !== sceneId) : [];
    mutateProjectById(projectId, (p) => ({
      ...p,
      scenes: p.scenes.filter((s) => s.id !== sceneId),
    }));
    if (activeSceneId === sceneId) {
      const fallbackScene = remainingScenes[0] || null;
      setActiveSceneId(fallbackScene?.id ?? null);
      setActiveShotId(fallbackScene?.shots[0]?.id ?? null);
    }
  };

  const addShot: VfxStoreContextValue['addShot'] = (projectId, sceneId, input) => {
    const id = makeId('sh');
    const now = new Date().toISOString();
    const baseChecklist = createChecklistFromTemplate(input.templateType);
    const checklist = input.selectedCategories
      ? baseChecklist.filter((c) => input.selectedCategories!.includes(c.category))
      : baseChecklist;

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
      checklist,
      media: [],
      notes: '',
      postNotes: '',
      updatedAt: now,
    };

    mutateProjectById(projectId, (p) => ({
      ...p,
      scenes: p.scenes.map((sc) =>
        sc.id !== sceneId ? sc : { ...sc, shots: [...sc.shots, newShot] }
      ),
    }));
    setActiveProjectId(projectId);
    setActiveSceneId(sceneId);
    setActiveShotId(id);
    return id;
  };

  const updateShotInfo: VfxStoreContextValue['updateShotInfo'] = (
    projectId,
    sceneId,
    shotId,
    patch
  ) => {
    const now = new Date().toISOString();
    mutateProjectById(projectId, (p) => ({
      ...p,
      scenes: p.scenes.map((sc) =>
        sc.id !== sceneId
          ? sc
          : {
              ...sc,
              shots: sc.shots.map((sh) =>
                sh.id !== shotId ? sh : { ...sh, ...patch, updatedAt: now }
              ),
            }
      ),
    }));
  };

  const deleteShot = (projectId: string, sceneId: string, shotId: string) => {
    const proj = projects.find((p) => p.id === projectId);
    const sc = proj?.scenes.find((s) => s.id === sceneId);
    const remainingShots = sc ? sc.shots.filter((sh) => sh.id !== shotId) : [];
    mutateProjectById(projectId, (p) => ({
      ...p,
      scenes: p.scenes.map((s) =>
        s.id !== sceneId ? s : { ...s, shots: s.shots.filter((sh) => sh.id !== shotId) }
      ),
    }));
    if (activeShotId === shotId) {
      setActiveShotId(remainingShots[0]?.id ?? null);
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
    const checker = user?.displayName || user?.email || undefined;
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
              checkedBy: !item.checked ? checker : undefined,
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
              checkedBy: undefined,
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

  const toggleStandardChecklistItem = (templateKey: string) => {
    const def = ALL_TEMPLATE_ITEMS.find((d) => d.key === templateKey);
    if (!def) return;
    updateActiveShot((sh) => {
      const exists = sh.checklist.some((c) => c.title === def.title);
      if (exists) {
        return {
          ...sh,
          checklist: sh.checklist.filter((c) => c.title !== def.title),
        };
      }
      return {
        ...sh,
        checklist: [...sh.checklist, createChecklistItemFromDef(def)],
      };
    });
  };

  const toggleChecklistCategoryOnActiveShot = (category: ChecklistCategory) => {
    updateActiveShot((sh) => {
      const hasAny = sh.checklist.some((c) => c.category === category);
      if (hasAny) {
        return {
          ...sh,
          checklist: sh.checklist.filter((c) => c.category !== category),
        };
      }
      const toAdd = ALL_TEMPLATE_ITEMS.filter((d) => d.category === category).map(
        createChecklistItemFromDef
      );
      return {
        ...sh,
        checklist: [...sh.checklist, ...toAdd],
      };
    });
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
    imported.forEach((p) => {
      map.set(p.id, p);
      syncMutatedProject(p);
    });
    const merged = Array.from(map.values());
    setProjects(merged);
    if (imported[0]) {
      setActiveProjectId(imported[0].id);
      setActiveSceneId(imported[0].scenes[0]?.id ?? null);
      setActiveShotId(imported[0].scenes[0]?.shots[0]?.id ?? null);
    }
    return imported.length;
  };

  return (
    <VfxStoreContext.Provider
      value={{
        isLoaded,
        firebaseConfigured,
        user,
        authLoading,
        authError,
        cloudStatus,
        localGuestProjectsCount,
        projects,
        activeProjectId,
        activeSceneId,
        activeShotId,
        activeProject,
        activeScene,
        activeShot,
        previousShotInScene,
        signInGoogle,
        signOutUser,
        importLocalProjectsToCloud,
        generateProjectShareCode,
        disableSharing,
        joinByShareCode,
        removeCollaborator,
        leaveSharedProject,
        selectProject,
        selectShot,
        addProject,
        deleteProject,
        resetDemoProject,
        addScene,
        updateScene,
        reorderScene,
        deleteScene,
        addShot,
        updateShotInfo,
        deleteShot,
        setShotStatus,
        incrementTake,
        updateShotNotes,
        toggleChecklistItem,
        toggleChecklistNA,
        updateChecklistNote,
        addCustomChecklistItem,
        deleteChecklistItem,
        toggleStandardChecklistItem,
        toggleChecklistCategoryOnActiveShot,
        updateCameraData,
        copyPreviousShotCameraData,
        addMediaReference,
        deleteMediaReference,
        updateMediaCaption,
        importProjectsFromJson,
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
