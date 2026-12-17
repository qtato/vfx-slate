import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createDemoProject,
  createListFromPreset,
  makeId,
  normalizeProject,
  type VfxListPresetId,
} from '../data/templates';
import { isFirebaseConfigured } from '../config/firebaseConfig';
import {
  completeRedirectSignIn,
  signInWithGoogle,
  signOutGoogle,
  subscribeToAuthState,
  updateFirebaseDisplayName,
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
  loadCustomDisplayName,
  loadProjects,
  loadSelection,
  loadUserProjectsCache,
  saveCustomDisplayName,
  saveProjects,
  saveSelection,
  saveUserProjectsCache,
} from '../storage/localStore';
import type {
  ChecklistComment,
  ChecklistTask,
  CloudSyncStatus,
  ListMode,
  Project,
  SubTask,
  UserProfile,
  VfxList,
  WorkerRef,
} from '../types/vfx';

interface VfxStoreContextValue {
  isLoaded: boolean;
  firebaseConfigured: boolean;
  user: UserProfile | null;
  displayName: string;
  currentWorkerId: string;
  authLoading: boolean;
  authError: string | null;
  cloudStatus: CloudSyncStatus;
  localGuestProjectsCount: number;

  projects: Project[];
  activeProjectId: string | null;
  activeProject: Project | null;

  signInGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateDisplayName: (newName: string) => Promise<void>;
  importLocalProjectsToCloud: () => Promise<number>;
  generateProjectShareCode: (projectId: string) => Promise<string>;
  disableSharing: (projectId: string) => Promise<void>;
  joinByShareCode: (code: string) => Promise<{ projectId: string; projectName: string }>;
  removeCollaborator: (projectId: string, memberUid: string) => Promise<void>;
  leaveSharedProject: (projectId: string) => Promise<void>;

  selectProject: (projectId: string | null) => void;
  addProject: (input: {
    name: string;
    notes: string;
    starterTemplate?: 'blank' | 'vfx_starter';
  }) => string;
  updateProject: (projectId: string, patch: { name: string; notes: string }) => void;
  deleteProject: (projectId: string) => void;
  resetDemoProject: () => void;
  importProjectsFromJson: (imported: Project[]) => number;

  addList: (input: {
    title: string;
    description: string;
    mode?: ListMode;
    presetId?: VfxListPresetId;
  }) => string;
  updateList: (
    listId: string,
    patch: { title: string; description: string; mode?: ListMode }
  ) => void;
  toggleListCollapsed: (listId: string) => void;
  reorderList: (listId: string, direction: 'up' | 'down') => void;
  deleteList: (listId: string) => void;

  addTask: (
    listId: string,
    input: { title: string; description?: string; important?: boolean }
  ) => string;
  updateTask: (
    listId: string,
    taskId: string,
    patch: { title?: string; description?: string; important?: boolean }
  ) => void;
  toggleTaskDone: (listId: string, taskId: string) => void;
  deleteTask: (listId: string, taskId: string) => void;

  addSubTask: (listId: string, taskId: string, title: string) => void;
  addNestedSubTask: (
    listId: string,
    taskId: string,
    parentSubId: string | null,
    title: string
  ) => void;
  toggleSubTaskDone: (listId: string, taskId: string, subTaskId: string) => void;
  deleteSubTask: (listId: string, taskId: string, subTaskId: string) => void;
  toggleTaskCollapsed: (listId: string, taskId: string) => void;
  toggleSubTaskCollapsed: (listId: string, taskId: string, subTaskId: string) => void;
  updateSubTaskTitle: (
    listId: string,
    taskId: string,
    subTaskId: string,
    title: string
  ) => void;
  updateSubTask: (
    listId: string,
    taskId: string,
    subTaskId: string,
    patch: { title?: string; description?: string }
  ) => void;

  toggleWorkingOnTask: (
    listId: string,
    taskId: string,
    targetMember?: { uid: string; name: string; email?: string }
  ) => void;
  toggleWorkingOnSubTask: (
    listId: string,
    taskId: string,
    subTaskId: string,
    targetMember?: { uid: string; name: string; email?: string }
  ) => void;

  addTaskComment: (listId: string, taskId: string, text: string) => void;
  deleteTaskComment: (listId: string, taskId: string, commentId: string) => void;
}

const VfxStoreContext = createContext<VfxStoreContextValue | null>(null);

export const VfxStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const firebaseConfigured = isFirebaseConfigured();
  const [isLoaded, setIsLoaded] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [customName, setCustomName] = useState<string | null>(null);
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

  const userRef = useRef<UserProfile | null>(null);
  userRef.current = user;

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [storedProjects, storedSelection] = await Promise.all([
        loadProjects(),
        loadSelection(),
      ]);
      if (!mounted) return;

      const guestProjects =
        storedProjects && storedProjects.length > 0
          ? storedProjects.map(normalizeProject)
          : [createDemoProject()];
      setLocalGuestProjectsCount(storedProjects ? storedProjects.length : 0);
      setProjects(guestProjects);

      const firstProj =
        guestProjects.find((p) => p.id === storedSelection?.projectId) ||
        guestProjects[0] ||
        null;
      setActiveProjectId(firstProj?.id ?? null);
      setIsLoaded(true);
    })();

    if (!firebaseConfigured) {
      return () => {
        mounted = false;
      };
    }

    loadCustomDisplayName('guest').then((saved) => {
      if (mounted && saved) setCustomName(saved);
    });

    completeRedirectSignIn().catch(() => {});
    const unsubAuth = subscribeToAuthState((nextUser) => {
      if (!mounted) return;
      if (nextUser) {
        loadCustomDisplayName(nextUser.uid).then((saved) => {
          if (!mounted) return;
          if (saved) {
            setCustomName(saved);
            setUser({ ...nextUser, displayName: saved });
          } else {
            setCustomName(null);
            setUser(nextUser);
          }
        });
      } else {
        setUser(null);
        loadCustomDisplayName('guest').then((saved) => {
          if (mounted) setCustomName(saved);
        });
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
        setProjects(cached.map(normalizeProject));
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
          const found =
            cloudProjects.find((p) => p.id === currProjId) || cloudProjects[0] || null;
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

  useEffect(() => {
    if (!isLoaded || user) return;
    saveProjects(projects);
    setLocalGuestProjectsCount(projects.length);
  }, [projects, isLoaded, user]);

  useEffect(() => {
    if (!isLoaded) return;
    saveSelection({ projectId: activeProjectId });
  }, [activeProjectId, isLoaded]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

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

  const mutateActiveProject = (updater: (p: Project) => Project) => {
    if (!activeProjectId) return;
    mutateProjectById(activeProjectId, updater);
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

  const displayName =
    customName?.trim() || user?.displayName || user?.email?.split('@')[0] || 'You';

  const signOutUser = async () => {
    await signOutGoogle();
    const stored = await loadProjects();
    const guest =
      stored && stored.length > 0
        ? stored.map(normalizeProject)
        : [createDemoProject()];
    setProjects(guest);
    setActiveProjectId(guest[0]?.id ?? null);
  };

  const updateDisplayName = async (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) throw new Error('Display name cannot be empty.');
    setCustomName(clean);
    await saveCustomDisplayName(user ? user.uid : 'guest', clean);

    if (user && firebaseConfigured) {
      await updateFirebaseDisplayName(clean).catch(() => {});
      const updatedUser: UserProfile = { ...user, displayName: clean };
      setUser(updatedUser);

      // Update workingBy (and owner/member name only when current user owns the project)
      const now = new Date().toISOString();
      setProjects((prev) =>
        prev.map((p) => {
          const isOwner = p.ownerUid === user.uid;
          const nextLists = p.lists.map((l) => ({
            ...l,
            items: l.items.map((t) => ({
              ...t,
              workingBy: (t.workingBy || []).map((w) =>
                w.uid === user.uid ? { ...w, name: clean } : w
              ),
              children: t.children.map((s) => ({
                ...s,
                workingBy: (s.workingBy || []).map((w) =>
                  w.uid === user.uid ? { ...w, name: clean } : w
                ),
              })),
            })),
          }));

          const nextProject: Project = {
            ...p,
            lists: nextLists,
            updatedAt: now,
            ...(isOwner
              ? {
                  ownerName: clean,
                  members: p.members
                    ? {
                        ...p.members,
                        [user.uid]: {
                          ...p.members[user.uid],
                          name: clean,
                        },
                      }
                    : p.members,
                }
              : {}),
          };
          upsertCloudProject(nextProject, updatedUser).catch(() => {});
          return nextProject;
        })
      );
    }
  };

  const importLocalProjectsToCloud = async () => {
    if (!user) throw new Error('Sign in with Google first.');
    const local = ((await loadProjects()) || []).map(normalizeProject);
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
    }
  };

  const selectProject = (projectId: string | null) => {
    setActiveProjectId(projectId);
  };

  const addProject: VfxStoreContextValue['addProject'] = (input) => {
    const id = makeId('proj');
    const now = new Date().toISOString();
    const lists: VfxList[] =
      input.starterTemplate === 'vfx_starter'
        ? [
            createListFromPreset('hdri_lighting', 'Lighting & HDRI', ''),
            createListFromPreset('subject_angles', 'Subject All-Angle Photos', ''),
            createListFromPreset('capture_3dgs', '3DGS Video Capture', ''),
          ]
        : [createListFromPreset('blank', 'My VFX List', '')];

    const newProj: Project = {
      id,
      name: input.name.trim() || 'Untitled VFX Checklist',
      notes: input.notes.trim(),
      lists,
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
    };

    setProjects((prev) => [newProj, ...prev]);
    syncMutatedProject(newProj);
    setActiveProjectId(id);
    return id;
  };

  const updateProject: VfxStoreContextValue['updateProject'] = (projectId, patch) => {
    mutateProjectById(projectId, (p) => ({
      ...p,
      name: patch.name.trim() || p.name,
      notes: patch.notes,
    }));
  };

  const deleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      if (activeProjectId === projectId) {
        setActiveProjectId(next[0]?.id ?? null);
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
  };

  const importProjectsFromJson = (imported: Project[]) => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    imported.forEach((p) => {
      const norm = normalizeProject(p);
      map.set(norm.id, norm);
      syncMutatedProject(norm);
    });
    const merged = Array.from(map.values());
    setProjects(merged);
    if (imported[0]) {
      setActiveProjectId(imported[0].id);
    }
    return imported.length;
  };

  const addList: VfxStoreContextValue['addList'] = (input) => {
    const newList = createListFromPreset(
      input.presetId || 'blank',
      input.title,
      input.description,
      input.mode || 'checklist'
    );
    mutateActiveProject((p) => ({
      ...p,
      lists: [...p.lists, newList],
    }));
    return newList.id;
  };

  const updateList: VfxStoreContextValue['updateList'] = (listId, patch) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              title: patch.title.trim() || l.title,
              description: patch.description,
              mode: patch.mode !== undefined ? patch.mode : l.mode,
            }
      ),
    }));
  };

  const toggleListCollapsed = (listId: string) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId ? l : { ...l, collapsed: !l.collapsed }
      ),
    }));
  };

  const reorderList = (listId: string, direction: 'up' | 'down') => {
    mutateActiveProject((p) => {
      const idx = p.lists.findIndex((l) => l.id === listId);
      if (idx < 0) return p;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= p.lists.length) return p;
      const next = [...p.lists];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...p, lists: next };
    });
  };

  const deleteList = (listId: string) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.filter((l) => l.id !== listId),
    }));
  };

  const addTask: VfxStoreContextValue['addTask'] = (listId, input) => {
    const id = makeId('item');
    const now = new Date().toISOString();
    const newTask: ChecklistTask = {
      id,
      title: input.title.trim() || 'New Item',
      description: input.description?.trim() || '',
      done: false,
      important: Boolean(input.important),
      comments: [],
      children: [],
      createdAt: now,
    };
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId ? l : { ...l, collapsed: false, items: [...l.items, newTask] }
      ),
    }));
    return id;
  };

  const updateTask: VfxStoreContextValue['updateTask'] = (listId, taskId, patch) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : {
                      ...t,
                      title: patch.title !== undefined ? patch.title : t.title,
                      description:
                        patch.description !== undefined ? patch.description : t.description,
                      important:
                        patch.important !== undefined ? patch.important : t.important,
                    }
              ),
            }
      ),
    }));
  };

  const toggleTaskDone = (listId: string, taskId: string) => {
    const now = new Date().toISOString();
    const checker = displayName;
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) => {
        if (l.id !== listId) return l;
        const mode = l.mode || 'checklist';
        if (mode === 'single_choice') {
          return {
            ...l,
            items: l.items.map((t) => {
              if (t.id !== taskId) {
                return { ...t, done: false, checkedAt: undefined, checkedBy: undefined };
              }
              const nextDone = !t.done;
              return {
                ...t,
                done: nextDone,
                checkedAt: nextDone ? now : undefined,
                checkedBy: nextDone ? checker : undefined,
              };
            }),
          };
        }
        return {
          ...l,
          items: l.items.map((t) =>
            t.id !== taskId
              ? t
              : {
                  ...t,
                  done: !t.done,
                  checkedAt: !t.done ? now : undefined,
                  checkedBy: !t.done ? checker : undefined,
                  workingBy: !t.done ? [] : t.workingBy,
                }
          ),
        };
      }),
    }));
  };

  const deleteTask = (listId: string, taskId: string) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId ? l : { ...l, items: l.items.filter((t) => t.id !== taskId) }
      ),
    }));
  };

  const mapSubTree = (
    nodes: SubTask[] | undefined,
    targetId: string,
    updater: (node: SubTask) => SubTask
  ): SubTask[] => {
    if (!nodes || nodes.length === 0) return [];
    return nodes.map((n) => {
      if (n.id === targetId) return updater(n);
      if (n.children && n.children.length > 0) {
        return { ...n, children: mapSubTree(n.children, targetId, updater) };
      }
      return n;
    });
  };

  const removeSubTree = (nodes: SubTask[] | undefined, targetId: string): SubTask[] => {
    if (!nodes || nodes.length === 0) return [];
    return nodes
      .filter((n) => n.id !== targetId)
      .map((n) =>
        n.children && n.children.length > 0
          ? { ...n, children: removeSubTree(n.children, targetId) }
          : n
      );
  };

  const addNestedSubTask: VfxStoreContextValue['addNestedSubTask'] = (
    listId,
    taskId,
    parentSubId,
    title
  ) => {
    const clean = title.trim();
    if (!clean) return;
    const sub: SubTask = {
      id: makeId('sub'),
      title: clean,
      done: false,
      collapsed: false,
      children: [],
    };
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) => {
                if (t.id !== taskId) return t;
                if (!parentSubId) {
                  return {
                    ...t,
                    collapsed: false,
                    children: [...t.children, sub],
                  };
                }
                return {
                  ...t,
                  children: mapSubTree(t.children, parentSubId, (parent) => ({
                    ...parent,
                    collapsed: false,
                    children: [...(parent.children || []), sub],
                  })),
                };
              }),
            }
      ),
    }));
  };

  const addSubTask = (listId: string, taskId: string, title: string) => {
    addNestedSubTask(listId, taskId, null, title);
  };

  const toggleSubTaskDone = (listId: string, taskId: string, subTaskId: string) => {
    const checker = displayName;
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : {
                      ...t,
                      children: mapSubTree(t.children, subTaskId, (s) => ({
                        ...s,
                        done: !s.done,
                        checkedBy: !s.done ? checker : undefined,
                        workingBy: !s.done ? [] : s.workingBy,
                      })),
                    }
              ),
            }
      ),
    }));
  };

  const deleteSubTask = (listId: string, taskId: string, subTaskId: string) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : { ...t, children: removeSubTree(t.children, subTaskId) }
              ),
            }
      ),
    }));
  };

  const toggleTaskCollapsed = (listId: string, taskId: string) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId ? t : { ...t, collapsed: !t.collapsed }
              ),
            }
      ),
    }));
  };

  const toggleSubTaskCollapsed = (
    listId: string,
    taskId: string,
    subTaskId: string
  ) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : {
                      ...t,
                      children: mapSubTree(t.children, subTaskId, (s) => ({
                        ...s,
                        collapsed: !s.collapsed,
                      })),
                    }
              ),
            }
      ),
    }));
  };

  const updateSubTask: VfxStoreContextValue['updateSubTask'] = (
    listId,
    taskId,
    subTaskId,
    patch
  ) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : {
                      ...t,
                      children: mapSubTree(t.children, subTaskId, (s) => ({
                        ...s,
                        title: patch.title !== undefined ? patch.title : s.title,
                        description:
                          patch.description !== undefined ? patch.description : s.description,
                      })),
                    }
              ),
            }
      ),
    }));
  };

  const updateSubTaskTitle = (
    listId: string,
    taskId: string,
    subTaskId: string,
    title: string
  ) => {
    const clean = title.trim();
    if (!clean) return;
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : {
                      ...t,
                      children: mapSubTree(t.children, subTaskId, (s) => ({
                        ...s,
                        title: clean,
                      })),
                    }
              ),
            }
      ),
    }));
  };

  const currentWorkerId = user?.uid || 'local_user';

  const toggleWorkerList = (
    list: WorkerRef[] | undefined,
    targetMember?: { uid: string; name: string; email?: string }
  ): WorkerRef[] => {
    const uid = targetMember?.uid || currentWorkerId;
    const name = targetMember?.name || displayName;
    const email = targetMember?.email ?? user?.email ?? '';
    const existing = list || [];
    if (existing.some((w) => w.uid === uid)) {
      return existing.filter((w) => w.uid !== uid);
    }
    return [...existing, { uid, name, email, startedAt: new Date().toISOString() }];
  };

  const toggleWorkingOnTask: VfxStoreContextValue['toggleWorkingOnTask'] = (
    listId,
    taskId,
    targetMember
  ) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : { ...t, workingBy: toggleWorkerList(t.workingBy, targetMember) }
              ),
            }
      ),
    }));
  };

  const toggleWorkingOnSubTask: VfxStoreContextValue['toggleWorkingOnSubTask'] = (
    listId,
    taskId,
    subTaskId,
    targetMember
  ) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : {
                      ...t,
                      children: mapSubTree(t.children, subTaskId, (s) => ({
                        ...s,
                        workingBy: toggleWorkerList(s.workingBy, targetMember),
                      })),
                    }
              ),
            }
      ),
    }));
  };

  const addTaskComment = (listId: string, taskId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const comment: ChecklistComment = {
      id: makeId('cmt'),
      author: displayName,
      text: clean,
      createdAt: new Date().toISOString(),
    };
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId ? t : { ...t, comments: [...t.comments, comment] }
              ),
            }
      ),
    }));
  };

  const deleteTaskComment = (listId: string, taskId: string, commentId: string) => {
    mutateActiveProject((p) => ({
      ...p,
      lists: p.lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: l.items.map((t) =>
                t.id !== taskId
                  ? t
                  : { ...t, comments: t.comments.filter((c) => c.id !== commentId) }
              ),
            }
      ),
    }));
  };

  return (
    <VfxStoreContext.Provider
      value={{
        isLoaded,
        firebaseConfigured,
        user,
        displayName,
        currentWorkerId,
        authLoading,
        authError,
        cloudStatus,
        localGuestProjectsCount,
        projects,
        activeProjectId,
        activeProject,
        signInGoogle,
        signOutUser,
        updateDisplayName,
        importLocalProjectsToCloud,
        generateProjectShareCode,
        disableSharing,
        joinByShareCode,
        removeCollaborator,
        leaveSharedProject,
        selectProject,
        addProject,
        updateProject,
        deleteProject,
        resetDemoProject,
        importProjectsFromJson,
        addList,
        updateList,
        toggleListCollapsed,
        reorderList,
        deleteList,
        addTask,
        updateTask,
        toggleTaskDone,
        deleteTask,
        addSubTask,
        addNestedSubTask,
        toggleSubTaskDone,
        deleteSubTask,
        toggleTaskCollapsed,
        toggleSubTaskCollapsed,
        updateSubTaskTitle,
        updateSubTask,
        toggleWorkingOnTask,
        toggleWorkingOnSubTask,
        addTaskComment,
        deleteTaskComment,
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
