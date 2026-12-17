import type {
  ChecklistTask,
  ListMode,
  Project,
  SubTask,
  VfxList,
  WorkerRef,
} from '../types/vfx';

export function countAllSubTasks(nodes: SubTask[] | undefined): number {
  if (!nodes || nodes.length === 0) return 0;
  return nodes.reduce((sum, n) => sum + 1 + countAllSubTasks(n.children), 0);
}

function normalizeSubTasks(raw: unknown): SubTask[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((s: unknown) => {
    const sub = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
    return {
      id: typeof sub.id === 'string' ? sub.id : makeId('sub'),
      title: typeof sub.title === 'string' ? sub.title : 'Sub-item',
      done: Boolean(sub.done),
      description: typeof sub.description === 'string' ? sub.description : undefined,
      checkedBy: typeof sub.checkedBy === 'string' ? sub.checkedBy : undefined,
      workingBy: Array.isArray(sub.workingBy) ? (sub.workingBy as WorkerRef[]) : [],
      collapsed: Boolean(sub.collapsed),
      children: normalizeSubTasks(sub.children),
    };
  });
}

export function formatWorkersLabel(
  workers: WorkerRef[] | undefined,
  currentUid: string
): string {
  if (!workers || workers.length === 0) return '';
  const names = workers.map((w) =>
    w.uid === currentUid ? 'You' : (w.name || 'Crew').split(' ')[0]
  );
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names[0]}, ${names[1]} +${names.length - 2}`;
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export type VfxListPresetId =
  | 'blank'
  | 'hdri_lighting'
  | 'subject_angles'
  | 'capture_3dgs'
  | 'post_vfx';

export interface VfxListPreset {
  id: VfxListPresetId;
  label: string;
  description: string;
  items: Array<{
    title: string;
    description: string;
    important?: boolean;
    children?: string[];
  }>;
}

export const VFX_LIST_PRESETS: VfxListPreset[] = [
  {
    id: 'blank',
    label: 'Blank List',
    description: 'Start empty and add your own items & children.',
    items: [],
  },
  {
    id: 'hdri_lighting',
    label: 'Lighting & HDRI',
    description: 'Chrome/Gray balls, ColorChecker, 360° HDRI.',
    items: [
      {
        title: 'Chrome & 18% Gray Spheres',
        description: 'Capture at subject position in hero lighting.',
        important: true,
      },
      {
        title: 'Macbeth ColorChecker Chart',
        description: 'Flat to key light, zero glare.',
        important: true,
      },
      {
        title: '360° Bracketed HDRI',
        description: '7–9 EV brackets in RAW at lens/subject height.',
        important: true,
      },
    ],
  },
  {
    id: 'subject_angles',
    label: 'Subject All-Angle Photos',
    description: 'Orthographic, 360° orbit, macro textures & scale.',
    items: [
      {
        title: 'Orthographic Subject Photos',
        description: 'Full subject in neutral lighting from all cardinal sides.',
        important: true,
        children: ['Front', 'Back', 'Left Side', 'Right Side'],
      },
      {
        title: '360° Orbit Stills',
        description: 'Overlapping photos every 15–20° at eye, high, and low angles.',
      },
      {
        title: 'Macro Texture & Material Close-Ups',
        description: 'Wardrobe weave, skin, decals, roughness, and wear.',
      },
    ],
  },
  {
    id: 'capture_3dgs',
    label: '3DGS Video Capture',
    description: 'Orbital video passes, set walk-through & locked exposure.',
    items: [
      {
        title: '3DGS Subject Orbital Video',
        description: '3 smooth 360° loops (low, eye, high).',
        important: true,
        children: ['Low angle loop', 'Eye-level loop', 'High 45° loop'],
      },
      {
        title: '3DGS Set Walk-Through Video',
        description: 'Inward & outward figure-8 sweeps covering floor & ceiling.',
        important: true,
      },
      {
        title: 'Exposure, WB & Focus Locked',
        description: 'Manual settings locked throughout all 3DGS passes.',
        important: true,
      },
    ],
  },
  {
    id: 'post_vfx',
    label: 'Post-Production VFX',
    description: 'Clean plate, lens grid, tracking markers & DIT backup.',
    items: [
      {
        title: 'Clean Plate',
        description: 'Empty pass for paint-out / rig removal.',
        important: true,
      },
      {
        title: 'Lens Distortion Grid',
        description: 'Checkerboard at matching focal length & focus.',
      },
      {
        title: 'DIT Offload & Backup Verified',
        description: 'Confirm all HDRIs, stills & 3DGS videos are backed up.',
      },
    ],
  },
];

export function createListFromPreset(
  presetId: VfxListPresetId,
  title: string,
  description = '',
  mode: ListMode = 'checklist'
): VfxList {
  const now = new Date().toISOString();
  const preset = VFX_LIST_PRESETS.find((p) => p.id === presetId) || VFX_LIST_PRESETS[0];

  const items: ChecklistTask[] = preset.items.map((def) => ({
    id: makeId('item'),
    title: def.title,
    description: def.description,
    done: false,
    important: Boolean(def.important),
    comments: [],
    children: (def.children || []).map((c) => ({
      id: makeId('sub'),
      title: c,
      done: false,
    })),
    createdAt: now,
  }));

  return {
    id: makeId('list'),
    title: title.trim() || (presetId === 'blank' ? 'New Checklist' : preset.label),
    description: description.trim(),
    mode,
    collapsed: false,
    items,
    createdAt: now,
  };
}

export function normalizeProject(raw: unknown): Project {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const now = new Date().toISOString();

  const rawLists = Array.isArray(obj.lists)
    ? obj.lists
    : Array.isArray(obj.scenes)
    ? obj.scenes
    : [];

  const lists: VfxList[] = rawLists.map((entry: unknown) => {
    const e = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    if (Array.isArray(e.items)) {
      const mode: ListMode =
        e.mode === 'single_choice' ||
        e.mode === 'multi_choice' ||
        e.mode === 'outline'
          ? e.mode
          : 'checklist';
      return {
        id: typeof e.id === 'string' ? e.id : makeId('list'),
        title: typeof e.title === 'string' ? e.title : 'Untitled List',
        description: typeof e.description === 'string' ? e.description : '',
        mode,
        collapsed: Boolean(e.collapsed),
        createdAt: typeof e.createdAt === 'string' ? e.createdAt : now,
        items: e.items.map((it: unknown) => {
          const item = (it && typeof it === 'object' ? it : {}) as Record<string, unknown>;
          return {
            id: typeof item.id === 'string' ? item.id : makeId('item'),
            title: typeof item.title === 'string' ? item.title : 'Untitled Item',
            description: typeof item.description === 'string' ? item.description : '',
            done: Boolean(item.done),
            important: Boolean(item.important),
            checkedBy: typeof item.checkedBy === 'string' ? item.checkedBy : undefined,
            checkedAt: typeof item.checkedAt === 'string' ? item.checkedAt : undefined,
            workingBy: Array.isArray(item.workingBy)
              ? (item.workingBy as WorkerRef[])
              : [],
            collapsed: Boolean(item.collapsed),
            comments: Array.isArray(item.comments) ? item.comments : [],
            children: normalizeSubTasks(item.children),
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
          };
        }),
      };
    }

    // Legacy scene -> list migration
    const legacyShots = Array.isArray(e.shots) ? e.shots : [];
    const items: ChecklistTask[] = legacyShots.map((sh: unknown) => {
      const s = (sh && typeof sh === 'object' ? sh : {}) as Record<string, unknown>;
      const legacyChecklist = Array.isArray(s.checklist) ? s.checklist : [];
      return {
        id: typeof s.id === 'string' ? s.id : makeId('item'),
        title:
          typeof s.shotCode === 'string'
            ? `${s.shotCode}${s.description ? ` — ${s.description}` : ''}`
            : 'VFX Item',
        description: typeof s.postNotes === 'string' ? s.postNotes : '',
        done: s.status === 'wrapped',
        important: false,
        comments: [],
        children: legacyChecklist.map((c: unknown) => {
          const chk = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
          return {
            id: typeof chk.id === 'string' ? chk.id : makeId('sub'),
            title: typeof chk.title === 'string' ? chk.title : 'Check',
            done: Boolean(chk.checked),
          };
        }),
        createdAt: now,
      };
    });

    return {
      id: typeof e.id === 'string' ? e.id : makeId('list'),
      title:
        typeof e.sceneNumber === 'string'
          ? `SC ${e.sceneNumber} — ${typeof e.title === 'string' ? e.title : 'Scene'}`
          : typeof e.title === 'string'
          ? e.title
          : 'VFX List',
      description: typeof e.notes === 'string' ? e.notes : '',
      collapsed: false,
      items,
      createdAt: now,
    };
  });

  return {
    id: typeof obj.id === 'string' ? obj.id : makeId('proj'),
    name: typeof obj.name === 'string' ? obj.name : 'My VFX Checklist',
    notes: typeof obj.notes === 'string' ? obj.notes : '',
    lists,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
    deleted: Boolean(obj.deleted),
    ownerUid: typeof obj.ownerUid === 'string' ? obj.ownerUid : undefined,
    ownerName: typeof obj.ownerName === 'string' ? obj.ownerName : undefined,
    ownerEmail: typeof obj.ownerEmail === 'string' ? obj.ownerEmail : undefined,
    memberUids: Array.isArray(obj.memberUids) ? (obj.memberUids as string[]) : undefined,
    members:
      obj.members && typeof obj.members === 'object'
        ? (obj.members as Project['members'])
        : undefined,
    shareCode:
      typeof obj.shareCode === 'string' || obj.shareCode === null
        ? (obj.shareCode as string | null)
        : undefined,
    lastEditedBy:
      obj.lastEditedBy && typeof obj.lastEditedBy === 'object'
        ? (obj.lastEditedBy as Project['lastEditedBy'])
        : undefined,
    productionCode:
      typeof obj.productionCode === 'string' ? obj.productionCode : undefined,
    director: typeof obj.director === 'string' ? obj.director : undefined,
    vfxSupervisor:
      typeof obj.vfxSupervisor === 'string' ? obj.vfxSupervisor : undefined,
    shootDate: typeof obj.shootDate === 'string' ? obj.shootDate : undefined,
    location: typeof obj.location === 'string' ? obj.location : undefined,
  };
}

export function createDemoProject(): Project {
  const now = new Date().toISOString();
  return {
    id: 'proj_demo_vfx',
    name: 'My VFX Checklist',
    notes: 'Tap any list or item to edit, add children, descriptions, and comments.',
    updatedAt: now,
    lists: [
      {
        id: 'list_onset_ref',
        title: 'On-Set VFX Reference',
        description: 'Lighting, HDRI & subject reference needed for post.',
        collapsed: false,
        createdAt: now,
        items: [
          {
            id: 'item_hdri',
            title: '360° Bracketed HDRI',
            description: '7–9 EV brackets in RAW at subject position.',
            done: true,
            important: true,
            checkedBy: 'Demo',
            checkedAt: now,
            comments: [
              {
                id: 'cmt_1',
                author: 'VFX Sup',
                text: 'Captured 9 brackets on Card #04.',
                createdAt: now,
              },
            ],
            children: [],
            createdAt: now,
          },
          {
            id: 'item_subject_angles',
            title: 'Subject Photos (All Angles)',
            description: 'Neutral lighting photos of hero subject for look-dev.',
            done: false,
            important: true,
            comments: [],
            children: [
              { id: 'sub_front', title: 'Front', done: true },
              { id: 'sub_back', title: 'Back', done: false },
              { id: 'sub_left', title: 'Left Side', done: false },
              { id: 'sub_right', title: 'Right Side', done: false },
            ],
            createdAt: now,
          },
        ],
      },
      {
        id: 'list_3dgs_post',
        title: '3DGS & Post Assets',
        description: 'Gaussian splat video passes & clean plates.',
        collapsed: false,
        createdAt: now,
        items: [
          {
            id: 'item_3dgs_vid',
            title: '3DGS Orbital Video Passes',
            description: 'Lock exposure, WB, and focus before recording.',
            done: false,
            important: true,
            comments: [],
            children: [
              { id: 'sub_low', title: 'Low angle 360° loop', done: false },
              { id: 'sub_eye', title: 'Eye-level 360° loop', done: false },
              { id: 'sub_high', title: 'High 45° 360° loop', done: false },
            ],
            createdAt: now,
          },
        ],
      },
    ],
  };
}

export interface ActiveWorkEntry {
  key: string;
  listId: string;
  listTitle: string;
  listMode: ListMode;
  taskId: string;
  subId?: string;
  title: string;
  parentPath?: string;
  description?: string;
  workers: WorkerRef[];
  isOutline: boolean;
}

export interface PersonWorkGroup {
  uid: string;
  name: string;
  email?: string;
  isMe: boolean;
  entries: ActiveWorkEntry[];
}

export function hasWorkingInSubTree(
  nodes: SubTask[] | undefined,
  isOutline: boolean
): boolean {
  if (!nodes || nodes.length === 0) return false;
  return nodes.some(
    (sub) =>
      ((isOutline || !sub.done) && (sub.workingBy?.length || 0) > 0) ||
      hasWorkingInSubTree(sub.children, isOutline)
  );
}

export function collectActiveWork(
  project: Project,
  currentWorkerId: string,
  searchQuery = ''
): { entries: ActiveWorkEntry[]; byPerson: PersonWorkGroup[] } {
  const allEntries: ActiveWorkEntry[] = [];

  for (const list of project.lists) {
    const listMode: ListMode = list.mode || 'checklist';
    const isOutline = listMode === 'outline';

    for (const item of list.items) {
      if ((isOutline || !item.done) && (item.workingBy?.length || 0) > 0) {
        allEntries.push({
          key: `${list.id}:${item.id}`,
          listId: list.id,
          listTitle: list.title,
          listMode,
          taskId: item.id,
          title: item.title,
          description: item.description,
          workers: item.workingBy!,
          isOutline,
        });
      }

      const walkSub = (nodes: SubTask[] | undefined, ancestors: string[]) => {
        if (!nodes || nodes.length === 0) return;
        for (const sub of nodes) {
          if ((isOutline || !sub.done) && (sub.workingBy?.length || 0) > 0) {
            allEntries.push({
              key: `${list.id}:${item.id}:${sub.id}`,
              listId: list.id,
              listTitle: list.title,
              listMode,
              taskId: item.id,
              subId: sub.id,
              title: sub.title,
              parentPath: ancestors.join(' › '),
              description: sub.description,
              workers: sub.workingBy!,
              isOutline,
            });
          }
          walkSub(sub.children, [...ancestors, sub.title]);
        }
      };

      walkSub(item.children, [item.title]);
    }
  }

  const q = searchQuery.trim().toLowerCase();
  const entries = q
    ? allEntries.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.listTitle.toLowerCase().includes(q) ||
          (e.parentPath || '').toLowerCase().includes(q) ||
          (e.description || '').toLowerCase().includes(q) ||
          e.workers.some((w) => w.name.toLowerCase().includes(q))
      )
    : allEntries;

  const map = new Map<string, PersonWorkGroup>();
  for (const entry of entries) {
    for (const w of entry.workers) {
      let group = map.get(w.uid);
      if (!group) {
        group = {
          uid: w.uid,
          name: w.name,
          email: w.email,
          isMe: w.uid === currentWorkerId,
          entries: [],
        };
        map.set(w.uid, group);
      }
      if (!group.entries.some((x) => x.key === entry.key)) {
        group.entries.push(entry);
      }
    }
  }

  const byPerson = Array.from(map.values()).sort((a, b) => {
    if (a.isMe !== b.isMe) return a.isMe ? -1 : 1;
    return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
  });

  return { entries, byPerson };
}
