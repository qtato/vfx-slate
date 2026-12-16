import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { CATEGORY_META, CATEGORY_ORDER } from '../theme/colors';
import type { Project, Shot } from '../types/vfx';

export interface ShotStats {
  total: number;
  completed: number;
  remaining: number;
  criticalTotal: number;
  criticalRemaining: number;
  percent: number;
}

export function getShotStats(shot: Shot): ShotStats {
  const activeItems = shot.checklist.filter((c) => !c.notApplicable);
  const total = activeItems.length;
  const completed = activeItems.filter((c) => c.checked).length;
  const remaining = total - completed;
  const criticalItems = activeItems.filter((c) => c.critical);
  const criticalTotal = criticalItems.length;
  const criticalRemaining = criticalItems.filter((c) => !c.checked).length;
  const percent = total === 0 ? 100 : Math.round((completed / total) * 100);
  return { total, completed, remaining, criticalTotal, criticalRemaining, percent };
}

export function getProjectStats(project: Project): ShotStats & { shotCount: number } {
  let total = 0;
  let completed = 0;
  let criticalTotal = 0;
  let criticalRemaining = 0;
  let shotCount = 0;

  project.scenes.forEach((sc) => {
    sc.shots.forEach((sh) => {
      shotCount += 1;
      const st = getShotStats(sh);
      total += st.total;
      completed += st.completed;
      criticalTotal += st.criticalTotal;
      criticalRemaining += st.criticalRemaining;
    });
  });

  const remaining = total - completed;
  const percent = total === 0 ? 100 : Math.round((completed / total) * 100);
  return {
    total,
    completed,
    remaining,
    criticalTotal,
    criticalRemaining,
    percent,
    shotCount,
  };
}

function csvEscape(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function hasCheckedMatch(shot: Shot, needle: string): string {
  const item = shot.checklist.find((c) =>
    c.title.toLowerCase().includes(needle.toLowerCase())
  );
  if (!item) return 'N/A';
  if (item.notApplicable) return 'N/A';
  return item.checked ? 'DONE' : 'MISSING';
}

export function generateProjectCsv(project: Project): string {
  const headers = [
    'Project',
    'Scene',
    'Shot',
    'Status',
    'Slate',
    'Takes',
    'VFX Tags',
    'Camera',
    'Sensor',
    'Lens',
    'Focal(mm)',
    'T-Stop',
    'Shutter',
    'FPS',
    'ISO',
    'WB(K)',
    'Focus Dist',
    'Height',
    'Tilt',
    'Rig',
    'Checklist %',
    'Critical Missing',
    'HDRI Done',
    '3DGS Done',
    'Subject Angles Done',
    'Clean Plate Done',
    'On-Set Notes',
    'Post-Prod Notes',
  ];

  const rows: string[] = [headers.map(csvEscape).join(',')];

  project.scenes.forEach((scene) => {
    scene.shots.forEach((shot) => {
      const stats = getShotStats(shot);
      const cam = shot.cameraData;
      rows.push(
        [
          project.name,
          `${scene.sceneNumber} (${scene.title})`,
          shot.shotCode,
          shot.status.toUpperCase(),
          shot.slateNumber,
          shot.takesCount,
          shot.vfxTags.join(' | '),
          cam.cameraBody,
          cam.sensorMode,
          cam.lensModel,
          cam.focalLengthMm,
          cam.tStop,
          cam.shutterAngle,
          cam.fps,
          cam.iso,
          cam.whiteBalanceK,
          cam.focusDistance,
          cam.cameraHeight,
          cam.tiltDegrees,
          cam.rigType,
          `${stats.percent}%`,
          stats.criticalRemaining,
          hasCheckedMatch(shot, 'hdri'),
          hasCheckedMatch(shot, '3dgs'),
          hasCheckedMatch(shot, 'all-angle'),
          hasCheckedMatch(shot, 'clean plate'),
          shot.notes,
          shot.postNotes,
        ]
          .map(csvEscape)
          .join(',')
      );
    });
  });

  return rows.join('\n');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateProjectHtmlReport(project: Project): string {
  const pStats = getProjectStats(project);

  const scenesHtml = project.scenes
    .map((scene) => {
      const shotsHtml = scene.shots
        .map((shot) => {
          const stats = getShotStats(shot);
          const cam = shot.cameraData;
          const categoriesHtml = CATEGORY_ORDER.map((cat) => {
            const items = shot.checklist.filter((c) => c.category === cat);
            if (items.length === 0) return '';
            const rows = items
              .map((item) => {
                const statusBadge = item.notApplicable
                  ? '<span class="badge na">N/A</span>'
                  : item.checked
                  ? '<span class="badge ok">DONE</span>'
                  : item.critical
                  ? '<span class="badge crit">CRITICAL MISSING</span>'
                  : '<span class="badge warn">PENDING</span>';
                return `<tr>
                  <td>${statusBadge}</td>
                  <td><strong>${escapeHtml(item.title)}</strong>${
                    item.note ? `<div class="note">${escapeHtml(item.note)}</div>` : ''
                  }</td>
                </tr>`;
              })
              .join('');

            return `<div class="cat-block">
              <div class="cat-title">${escapeHtml(CATEGORY_META[cat].label)}</div>
              <table>${rows}</table>
            </div>`;
          }).join('');

          return `<div class="shot-card">
            <div class="shot-header">
              <div>
                <strong>${escapeHtml(shot.shotCode)}</strong> — Slate ${escapeHtml(
            shot.slateNumber || '—'
          )} (${shot.takesCount} takes)
                <div class="muted">${escapeHtml(shot.description)}</div>
              </div>
              <div class="shot-meta">
                <span class="badge">${shot.status.toUpperCase()}</span>
                <span class="badge">${stats.percent}%</span>
              </div>
            </div>
            <div class="cam-grid">
              <div><b>Camera:</b> ${escapeHtml(cam.cameraBody || '—')} (${escapeHtml(
            cam.sensorMode || '—'
          )})</div>
              <div><b>Lens:</b> ${escapeHtml(cam.lensModel || '—')} @ ${escapeHtml(
            cam.focalLengthMm || '—'
          )}mm ${escapeHtml(cam.tStop || '')}</div>
              <div><b>Exposure:</b> ${escapeHtml(cam.fps || '—')}fps • ${escapeHtml(
            cam.shutterAngle || '—'
          )} • ISO ${escapeHtml(cam.iso || '—')} • ${escapeHtml(cam.whiteBalanceK || '—')}K</div>
              <div><b>Position:</b> H: ${escapeHtml(cam.cameraHeight || '—')} • Tilt: ${escapeHtml(
            cam.tiltDegrees || '—'
          )} • Focus: ${escapeHtml(cam.focusDistance || '—')} • Rig: ${escapeHtml(
            cam.rigType || '—'
          )}</div>
            </div>
            ${categoriesHtml}
            ${
              shot.notes || shot.postNotes
                ? `<div class="notes-box">
                    ${shot.notes ? `<div><b>On-Set Notes:</b> ${escapeHtml(shot.notes)}</div>` : ''}
                    ${
                      shot.postNotes
                        ? `<div><b>Post-Prod Turnover Notes:</b> ${escapeHtml(shot.postNotes)}</div>`
                        : ''
                    }
                  </div>`
                : ''
            }
          </div>`;
        })
        .join('');

      return `<section class="scene-section">
        <h2>Scene ${escapeHtml(scene.sceneNumber)} — ${escapeHtml(scene.title)} (${
        scene.intExt
      } / ${scene.timeOfDay})</h2>
        ${shotsHtml}
      </section>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>VFX Turnover Report - ${escapeHtml(project.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 24px; font-size: 12px; }
    .header { background: #0B0E14; color: #F4F7FB; padding: 18px 20px; border-radius: 8px; margin-bottom: 18px; }
    .header h1 { margin: 0 0 6px 0; font-size: 20px; color: #F5A623; }
    .kpis { display: flex; gap: 16px; margin-top: 10px; font-size: 12px; }
    .scene-section { margin-bottom: 22px; }
    .scene-section h2 { border-bottom: 2px solid #1E293B; padding-bottom: 4px; font-size: 15px; }
    .shot-card { border: 1px solid #CBD5E1; border-radius: 8px; padding: 12px; margin-bottom: 14px; page-break-inside: avoid; }
    .shot-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
    .cam-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; background: #F8FAFC; padding: 8px; border-radius: 6px; margin-bottom: 10px; }
    .cat-block { margin-top: 8px; }
    .cat-title { font-weight: 700; font-size: 11px; text-transform: uppercase; color: #475569; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 3px 6px; border-bottom: 1px solid #E2E8F0; vertical-align: top; }
    td:first-child { width: 130px; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #E2E8F0; }
    .badge.ok { background: #DCFCE7; color: #166534; }
    .badge.crit { background: #FEE2E2; color: #991B1B; }
    .badge.warn { background: #FEF3C7; color: #92400E; }
    .badge.na { background: #F1F5F9; color: #64748B; }
    .note { color: #475569; font-style: italic; margin-top: 2px; }
    .notes-box { margin-top: 10px; background: #FFFBEB; border-left: 3px solid #F59E0B; padding: 8px; }
    .muted { color: #64748B; }
  </style>
</head>
<body>
  <div class="header">
    <h1>VFX SLATE — TURNOVER REPORT</h1>
    <div><strong>${escapeHtml(project.name)}</strong> • Code: ${escapeHtml(
    project.productionCode || '—'
  )} • Date: ${escapeHtml(project.shootDate || '—')}</div>
    <div>Director: ${escapeHtml(project.director || '—')} • VFX Sup: ${escapeHtml(
    project.vfxSupervisor || '—'
  )} • Location: ${escapeHtml(project.location || '—')}</div>
    <div class="kpis">
      <span>Shots: <b>${pStats.shotCount}</b></span>
      <span>Checklist Completion: <b>${pStats.percent}%</b></span>
      <span>Critical Missing: <b>${pStats.criticalRemaining}</b></span>
    </div>
  </div>
  ${scenesHtml}
</body>
</html>`;
}

function triggerWebDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'vfx_slate';
}

export async function exportCsvFile(project: Project): Promise<void> {
  const csv = generateProjectCsv(project);
  const filename = `${sanitizeFilename(project.name)}_vfx_turnover.csv`;

  if (Platform.OS === 'web') {
    triggerWebDownload(filename, csv, 'text/csv;charset=utf-8;');
    return;
  }

  const file = new File(Paths.document, filename);
  file.write(csv);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export VFX Turnover CSV',
  });
}

export async function exportJsonBackup(projects: Project[]): Promise<void> {
  const payload = JSON.stringify({ exportedAt: new Date().toISOString(), projects }, null, 2);
  const filename = `vfx_slate_backup_${new Date().toISOString().slice(0, 10)}.json`;

  if (Platform.OS === 'web') {
    triggerWebDownload(filename, payload, 'application/json');
    return;
  }

  const file = new File(Paths.document, filename);
  file.write(payload);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Export VFX Slate JSON Backup',
  });
}

export async function exportPdfReport(project: Project): Promise<void> {
  const html = generateProjectHtmlReport(project);

  if (Platform.OS === 'web') {
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 250);
    } else {
      triggerWebDownload(`${sanitizeFilename(project.name)}_report.html`, html, 'text/html');
    }
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Export VFX Turnover PDF',
  });
}

export function validateImportedJson(rawText: string): Project[] {
  const parsed = JSON.parse(rawText);
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.projects)
    ? parsed.projects
    : parsed?.id && Array.isArray(parsed?.scenes)
    ? [parsed]
    : null;

  if (!list || list.length === 0) {
    throw new Error('JSON must contain a Project or { projects: [...] } array.');
  }

  return list as Project[];
}
