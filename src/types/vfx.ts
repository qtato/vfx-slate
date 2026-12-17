export interface WorkerRef {
  uid: string;
  name: string;
  email?: string;
  startedAt: string;
}

export interface ChecklistComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
  description?: string;
  checkedBy?: string;
  workingBy?: WorkerRef[];
  collapsed?: boolean;
  children?: SubTask[];
}

export interface ChecklistTask {
  id: string;
  title: string;
  description: string;
  done: boolean;
  important?: boolean;
  checkedBy?: string;
  checkedAt?: string;
  workingBy?: WorkerRef[];
  collapsed?: boolean;
  comments: ChecklistComment[];
  children: SubTask[];
  createdAt: string;
}

export type ListMode = 'checklist' | 'single_choice' | 'multi_choice' | 'outline';

export interface VfxList {
  id: string;
  title: string;
  description: string;
  mode?: ListMode;
  collapsed?: boolean;
  items: ChecklistTask[];
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}

export interface ProjectMember {
  uid: string;
  name: string;
  email: string;
  photoURL?: string | null;
  role: 'owner' | 'editor';
  joinedAt: string;
}

export interface CloudSyncStatus {
  mode: 'offline' | 'connecting' | 'live' | 'error';
  message: string;
  lastSyncedAt: string | null;
}

export interface Project {
  id: string;
  name: string;
  notes: string;
  lists: VfxList[];
  updatedAt: string;
  deleted?: boolean;
  ownerUid?: string;
  ownerName?: string;
  ownerEmail?: string;
  memberUids?: string[];
  members?: Record<string, ProjectMember>;
  shareCode?: string | null;
  lastEditedBy?: { uid: string; name: string; email: string };
  productionCode?: string;
  director?: string;
  vfxSupervisor?: string;
  shootDate?: string;
  location?: string;
}
