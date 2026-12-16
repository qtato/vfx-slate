export type ChecklistCategory =
  | 'lighting'
  | 'plates'
  | 'subject_ref'
  | 'capture_3dgs'
  | 'post_handoff';

export type ShotStatus = 'prep' | 'shooting' | 'wrapped';

export type ShotTemplateType =
  | 'full_vfx_3dgs'
  | 'capture_3dgs_asset'
  | 'standard_vfx_plate'
  | 'clean_plate_paint';

export type MediaTag =
  | 'Slate'
  | 'Chrome/Gray Ball'
  | 'Color Chart'
  | 'HDRI Ref'
  | 'Subject Angles'
  | '3DGS Sweep'
  | 'Set Layout'
  | 'Other';

export interface ChecklistItem {
  id: string;
  category: ChecklistCategory;
  title: string;
  subtitle: string;
  checked: boolean;
  critical: boolean;
  notApplicable: boolean;
  checkedAt?: string;
  note: string;
  custom?: boolean;
}

export interface CameraData {
  cameraBody: string;
  sensorMode: string;
  lensModel: string;
  focalLengthMm: string;
  tStop: string;
  shutterAngle: string;
  fps: string;
  iso: string;
  whiteBalanceK: string;
  ndFilter: string;
  focusDistance: string;
  cameraHeight: string;
  tiltDegrees: string;
  rollDegrees: string;
  distanceToSubject: string;
  rigType: string;
  lutApplied: string;
}

export interface MediaReference {
  id: string;
  uri: string;
  mediaType: 'image' | 'video';
  tag: MediaTag;
  caption: string;
  createdAt: string;
}

export interface Shot {
  id: string;
  shotCode: string;
  description: string;
  vfxTags: string[];
  status: ShotStatus;
  slateNumber: string;
  takesCount: number;
  templateType: ShotTemplateType;
  cameraData: CameraData;
  checklist: ChecklistItem[];
  media: MediaReference[];
  notes: string;
  postNotes: string;
  updatedAt: string;
}

export interface Scene {
  id: string;
  sceneNumber: string;
  title: string;
  intExt: 'INT' | 'EXT' | 'INT/EXT';
  timeOfDay: 'DAY' | 'NIGHT' | 'DUSK' | 'DAWN';
  location: string;
  notes: string;
  shots: Shot[];
}

export interface Project {
  id: string;
  name: string;
  productionCode: string;
  director: string;
  vfxSupervisor: string;
  shootDate: string;
  location: string;
  notes: string;
  scenes: Scene[];
  updatedAt: string;
  deleted?: boolean;
}

export interface SyncConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  workspaceCode: string;
  autoSync: boolean;
}

export interface SyncStatus {
  lastSyncedAt: string | null;
  pendingChanges: boolean;
  state: 'idle' | 'syncing' | 'error' | 'synced';
  message: string;
}
