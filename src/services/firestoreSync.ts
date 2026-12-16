import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import { normalizeProject } from '../data/templates';
import type { Project, ProjectMember, UserProfile } from '../types/vfx';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateShareCode(): string {
  const pick = (len: number) =>
    Array.from({ length: len }, () =>
      CODE_ALPHABET.charAt(Math.floor(Math.random() * CODE_ALPHABET.length))
    ).join('');
  return `VFX-${pick(4)}-${pick(2)}`;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefined(v)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function sanitizeProjectForFirestore(project: Project): Record<string, unknown> {
  // Store `project.lists` under Firestore's `scenes` key to match published firestore.rules.
  const payload: Record<string, unknown> = {
    id: project.id,
    ownerUid: project.ownerUid,
    ownerName: project.ownerName,
    ownerEmail: project.ownerEmail,
    memberUids: project.memberUids,
    members: project.members,
    shareCode: project.shareCode ?? null,
    name: project.name,
    scenes: project.lists,
    updatedAt: project.updatedAt,
    notes: project.notes || '',
    lastEditedBy: project.lastEditedBy,
    productionCode: project.productionCode,
    director: project.director,
    vfxSupervisor: project.vfxSupervisor,
    shootDate: project.shootDate,
    location: project.location,
  };
  return stripUndefined(payload);
}

export function subscribeToUserProjects(
  uid: string,
  onUpdate: (projects: Project[]) => void,
  onError: (err: Error) => void
): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, 'projects'),
    where('memberUids', 'array-contains', uid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Project[] = [];
      snapshot.forEach((docSnap) => {
        const raw = docSnap.data();
        if (raw && !(raw as { deleted?: boolean }).deleted) {
          list.push(normalizeProject(raw));
        }
      });
      list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onUpdate(list);
    },
    (err) => {
      onError(err);
    }
  );
}

export async function upsertCloudProject(
  project: Project,
  user: UserProfile
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const now = new Date().toISOString();
  const ownerUid = project.ownerUid || user.uid;
  const existingMembers = project.members || {};
  const members: Record<string, ProjectMember> = {
    ...existingMembers,
    [ownerUid]: existingMembers[ownerUid] || {
      uid: ownerUid,
      name: project.ownerName || user.displayName,
      email: project.ownerEmail || user.email,
      photoURL: user.photoURL,
      role: 'owner',
      joinedAt: now,
    },
  };

  const memberUids = Array.from(
    new Set([...(project.memberUids || []), ownerUid, user.uid])
  );

  const enriched = sanitizeProjectForFirestore({
    ...project,
    ownerUid,
    ownerName: project.ownerName || user.displayName,
    ownerEmail: project.ownerEmail || user.email,
    memberUids,
    members,
    shareCode: project.shareCode ?? null,
    lastEditedBy: {
      uid: user.uid,
      name: user.displayName,
      email: user.email,
    },
    updatedAt: project.updatedAt || now,
  });

  await setDoc(doc(db, 'projects', project.id), enriched, { merge: true });
}

export async function deleteCloudProject(
  projectId: string,
  shareCode?: string | null
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  if (shareCode) {
    await deleteDoc(doc(db, 'shareCodes', shareCode)).catch(() => {});
  }
  await deleteDoc(doc(db, 'projects', projectId));
}

export async function createOrRotateShareCode(
  project: Project,
  user: UserProfile
): Promise<string> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured.');

  if (project.shareCode) {
    await updateDoc(doc(db, 'shareCodes', project.shareCode), {
      active: false,
    }).catch(() => {});
  }

  const newCode = generateShareCode();
  const now = new Date().toISOString();

  await setDoc(doc(db, 'shareCodes', newCode), {
    code: newCode,
    projectId: project.id,
    projectName: project.name,
    ownerUid: project.ownerUid || user.uid,
    ownerName: project.ownerName || user.displayName,
    active: true,
    createdAt: now,
  });

  await updateDoc(doc(db, 'projects', project.id), {
    shareCode: newCode,
    updatedAt: now,
  });

  return newCode;
}

export async function disableProjectSharing(project: Project): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  if (project.shareCode) {
    await updateDoc(doc(db, 'shareCodes', project.shareCode), {
      active: false,
    }).catch(() => {});
  }

  await updateDoc(doc(db, 'projects', project.id), {
    shareCode: null,
    updatedAt: new Date().toISOString(),
  });
}

export async function joinProjectByShareCode(
  rawCode: string,
  user: UserProfile
): Promise<{ projectId: string; projectName: string }> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured.');

  const code = rawCode.trim().toUpperCase();
  if (!code) throw new Error('Enter a Share Code.');

  const codeSnap = await getDoc(doc(db, 'shareCodes', code));
  if (!codeSnap.exists()) {
    throw new Error('Share code not found. Check the code and try again.');
  }

  const codeData = codeSnap.data() as {
    projectId: string;
    projectName: string;
    active: boolean;
  };
  if (!codeData.active) {
    throw new Error('This share code has been turned off by the project owner.');
  }

  const now = new Date().toISOString();
  const member: ProjectMember = {
    uid: user.uid,
    name: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    role: 'editor',
    joinedAt: now,
  };

  await updateDoc(doc(db, 'projects', codeData.projectId), {
    memberUids: arrayUnion(user.uid),
    [`members.${user.uid}`]: member,
    updatedAt: now,
  });

  return {
    projectId: codeData.projectId,
    projectName: codeData.projectName,
  };
}

export async function removeProjectMember(
  projectId: string,
  memberUid: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  await updateDoc(doc(db, 'projects', projectId), {
    memberUids: arrayRemove(memberUid),
    [`members.${memberUid}`]: deleteField(),
    updatedAt: new Date().toISOString(),
  });
}
