import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Project, SyncConfig } from '../types/vfx';

interface RemoteProjectRow {
  workspace_code: string;
  project_id: string;
  payload: Project;
  updated_at: string;
}

export function isSyncConfigured(config: SyncConfig): boolean {
  return Boolean(
    config.supabaseUrl.trim() &&
      config.supabaseAnonKey.trim() &&
      config.workspaceCode.trim()
  );
}

function getClient(config: SyncConfig): SupabaseClient {
  return createClient(config.supabaseUrl.trim(), config.supabaseAnonKey.trim(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function testCloudConnection(
  config: SyncConfig
): Promise<{ ok: boolean; message: string }> {
  if (!isSyncConfigured(config)) {
    return {
      ok: false,
      message: 'Enter Supabase URL, Anon Key, and Team Workspace Code first.',
    };
  }
  try {
    const client = getClient(config);
    const { error } = await client
      .from('vfx_projects')
      .select('project_id')
      .eq('workspace_code', config.workspaceCode.trim())
      .limit(1);

    if (error) {
      return {
        ok: false,
        message: `Supabase error: ${error.message}. Make sure supabase/schema.sql has been run.`,
      };
    }
    return { ok: true, message: 'Connected to Supabase vfx_projects table.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error connecting to Supabase.',
    };
  }
}

export async function syncProjectsTwoWay(
  config: SyncConfig,
  localProjects: Project[]
): Promise<{
  mergedProjects: Project[];
  pushedCount: number;
  pulledCount: number;
  syncedAt: string;
}> {
  if (!isSyncConfigured(config)) {
    throw new Error('Supabase sync is not configured.');
  }
  const client = getClient(config);
  const workspace = config.workspaceCode.trim();

  const { data, error } = await client
    .from('vfx_projects')
    .select('workspace_code, project_id, payload, updated_at')
    .eq('workspace_code', workspace);

  if (error) {
    throw new Error(error.message);
  }

  const remoteMap = new Map<string, Project>();
  ((data as RemoteProjectRow[]) || []).forEach((row) => {
    if (row?.payload?.id) {
      remoteMap.set(row.payload.id, row.payload);
    }
  });

  const localMap = new Map<string, Project>();
  localProjects.forEach((p) => localMap.set(p.id, p));

  const allIds = new Set<string>([...localMap.keys(), ...remoteMap.keys()]);
  const merged: Project[] = [];
  const toPush: RemoteProjectRow[] = [];
  let pulledCount = 0;

  allIds.forEach((id) => {
    const local = localMap.get(id);
    const remote = remoteMap.get(id);

    if (local && !remote) {
      merged.push(local);
      toPush.push({
        workspace_code: workspace,
        project_id: local.id,
        payload: local,
        updated_at: local.updatedAt,
      });
    } else if (!local && remote) {
      merged.push(remote);
      pulledCount += 1;
    } else if (local && remote) {
      const localTime = Date.parse(local.updatedAt || '') || 0;
      const remoteTime = Date.parse(remote.updatedAt || '') || 0;
      if (remoteTime > localTime) {
        merged.push(remote);
        pulledCount += 1;
      } else {
        merged.push(local);
        if (localTime > remoteTime) {
          toPush.push({
            workspace_code: workspace,
            project_id: local.id,
            payload: local,
            updated_at: local.updatedAt,
          });
        }
      }
    }
  });

  if (toPush.length > 0) {
    const { error: upsertError } = await client
      .from('vfx_projects')
      .upsert(toPush, { onConflict: 'workspace_code,project_id' });
    if (upsertError) {
      throw new Error(upsertError.message);
    }
  }

  return {
    mergedProjects: merged.filter((p) => !p.deleted),
    pushedCount: toPush.length,
    pulledCount,
    syncedAt: new Date().toISOString(),
  };
}

export async function pushAllProjects(
  config: SyncConfig,
  localProjects: Project[]
): Promise<{ pushedCount: number; syncedAt: string }> {
  if (!isSyncConfigured(config)) {
    throw new Error('Supabase sync is not configured.');
  }
  const client = getClient(config);
  const workspace = config.workspaceCode.trim();
  const rows: RemoteProjectRow[] = localProjects.map((p) => ({
    workspace_code: workspace,
    project_id: p.id,
    payload: p,
    updated_at: p.updatedAt,
  }));

  if (rows.length > 0) {
    const { error } = await client
      .from('vfx_projects')
      .upsert(rows, { onConflict: 'workspace_code,project_id' });
    if (error) throw new Error(error.message);
  }

  return { pushedCount: rows.length, syncedAt: new Date().toISOString() };
}

export async function pullAllProjects(
  config: SyncConfig
): Promise<{ projects: Project[]; syncedAt: string }> {
  if (!isSyncConfigured(config)) {
    throw new Error('Supabase sync is not configured.');
  }
  const client = getClient(config);
  const workspace = config.workspaceCode.trim();
  const { data, error } = await client
    .from('vfx_projects')
    .select('payload')
    .eq('workspace_code', workspace);

  if (error) throw new Error(error.message);

  const projects = ((data as Array<{ payload: Project }>) || [])
    .map((r) => r.payload)
    .filter((p) => p && !p.deleted);

  return { projects, syncedAt: new Date().toISOString() };
}
