import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { countAllSubTasks, normalizeProject } from '../data/templates';
import type { ListMode, Project, VfxList } from '../types/vfx';

export interface ListStats {
  mode: ListMode;
  total: number;
  done: number;
  percent: number;
  badgeLabel: string;
  isComplete: boolean;
}

export interface ProjectStats {
  listCount: number;
  totalItems: number;
  doneItems: number;
  remainingItems: number;
  percent: number;
}

export function getListStats(list: VfxList): ListStats {
  const mode: ListMode = list.mode || 'checklist';
  const total = list.items.length;
  const done = list.items.filter((i) => i.done).length;

  if (mode === 'outline') {
    const totalNodes =
      total +
      list.items.reduce((sum, it) => sum + countAllSubTasks(it.children), 0);
    return {
      mode,
      total: totalNodes,
      done: 0,
      percent: 100,
      badgeLabel: `${totalNodes} ITEMS`,
      isComplete: false,
    };
  }

  if (mode === 'single_choice') {
    const isComplete = done > 0;
    return {
      mode,
      total,
      done,
      percent: isComplete ? 100 : 0,
      badgeLabel: isComplete ? 'DECIDED' : 'PICK ONE',
      isComplete,
    };
  }

  if (mode === 'multi_choice') {
    const isComplete = done > 0;
    return {
      mode,
      total,
      done,
      percent: isComplete ? 100 : 0,
      badgeLabel: isComplete ? `${done} PICKED` : 'PICK ANY',
      isComplete,
    };
  }

  const percent = total === 0 ? 100 : Math.round((done / total) * 100);
  return {
    mode,
    total,
    done,
    percent,
    badgeLabel: `${done}/${total}`,
    isComplete: total > 0 && done === total,
  };
}

export function getProjectStats(project: Project): ProjectStats {
  let totalItems = 0;
  let doneItems = 0;
  project.lists.forEach((l) => {
    const mode = l.mode || 'checklist';
    if (mode === 'outline') {
      return;
    }
    if (mode === 'single_choice' || mode === 'multi_choice') {
      if (l.items.length > 0) {
        totalItems += 1;
        doneItems += l.items.some((i) => i.done) ? 1 : 0;
      }
    } else {
      totalItems += l.items.length;
      doneItems += l.items.filter((i) => i.done).length;
    }
  });
  const remainingItems = totalItems - doneItems;
  const percent = totalItems === 0 ? 100 : Math.round((doneItems / totalItems) * 100);
  return {
    listCount: project.lists.length,
    totalItems,
    doneItems,
    remainingItems,
    percent,
  };
}

function csvEscape(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateProjectCsv(project: Project): string {
  const headers = [
    'Project',
    'List',
    'Item',
    'Status',
    'Working On',
    'Checked By',
    'Important',
    'Description',
    'Sub-Items',
    'Comments',
  ];

  const rows: string[] = [headers.map(csvEscape).join(',')];

  project.lists.forEach((list) => {
    list.items.forEach((item) => {
      const subs = item.children
        .map((c) => `${c.done ? '[x]' : '[ ]'} ${c.title}`)
        .join(' | ');
      const cmts = item.comments
        .map((c) => `${c.author}: ${c.text}`)
        .join(' | ');
      rows.push(
        [
          project.name,
          list.title,
          item.title,
          item.done ? 'DONE' : 'TO DO',
          !item.done && item.workingBy?.length
            ? item.workingBy.map((w) => w.name).join(', ')
            : '',
          item.checkedBy || '',
          item.important ? 'YES' : 'NO',
          item.description,
          subs,
          cmts,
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
  const stats = getProjectStats(project);

  const listsHtml = project.lists
    .map((list) => {
      const lStats = getListStats(list);
      const itemsHtml = list.items
        .map((item) => {
          const subsHtml =
            item.children.length > 0
              ? `<ul class="subs">${item.children
                  .map(
                    (s) =>
                      `<li>${s.done ? '☑' : '☐'} ${escapeHtml(s.title)}</li>`
                  )
                  .join('')}</ul>`
              : '';
          const cmtsHtml =
            item.comments.length > 0
              ? `<div class="comments">${item.comments
                  .map(
                    (c) =>
                      `<div class="comment"><b>${escapeHtml(c.author)}:</b> ${escapeHtml(
                        c.text
                      )}</div>`
                  )
                  .join('')}</div>`
              : '';

          return `<div class="item-row">
            <div class="item-head">
              <span class="badge ${item.done ? 'ok' : 'todo'}">${
            item.done ? 'DONE' : 'TO DO'
          }</span>
              <strong>${escapeHtml(item.title)}</strong>
              ${item.important ? '<span class="badge imp">IMPORTANT</span>' : ''}
              ${
                item.checkedBy
                  ? `<span class="muted">✓ ${escapeHtml(item.checkedBy)}</span>`
                  : ''
              }
            </div>
            ${
              item.description
                ? `<div class="desc">${escapeHtml(item.description)}</div>`
                : ''
            }
            ${subsHtml}
            ${cmtsHtml}
          </div>`;
        })
        .join('');

      return `<section class="list-section">
        <h2>${escapeHtml(list.title)} <span class="muted">(${lStats.done}/${
        lStats.total
      })</span></h2>
        ${
          list.description
            ? `<div class="list-desc">${escapeHtml(list.description)}</div>`
            : ''
        }
        ${itemsHtml || '<div class="muted">No items in this list.</div>'}
      </section>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>VFX Checklist - ${escapeHtml(project.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 24px; font-size: 12px; }
    .header { background: #0B0E14; color: #F4F7FB; padding: 18px 20px; border-radius: 8px; margin-bottom: 18px; }
    .header h1 { margin: 0 0 6px 0; font-size: 20px; color: #F5A623; }
    .list-section { margin-bottom: 20px; border: 1px solid #CBD5E1; border-radius: 8px; padding: 14px; }
    .list-section h2 { margin: 0 0 6px 0; font-size: 15px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px; }
    .list-desc { color: #475569; margin-bottom: 10px; }
    .item-row { padding: 8px 0; border-bottom: 1px solid #F1F5F9; }
    .item-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .desc { color: #334155; margin-top: 4px; margin-left: 6px; }
    .subs { margin: 6px 0 0 18px; padding: 0; list-style: none; color: #334155; }
    .comments { margin-top: 6px; background: #FFFBEB; border-left: 3px solid #F59E0B; padding: 6px 8px; }
    .comment { margin: 2px 0; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; }
    .badge.ok { background: #DCFCE7; color: #166534; }
    .badge.todo { background: #FEF3C7; color: #92400E; }
    .badge.imp { background: #FEE2E2; color: #991B1B; }
    .muted { color: #64748B; font-weight: normal; }
  </style>
</head>
<body>
  <div class="header">
    <h1>VFX CHECKLIST REPORT</h1>
    <div><strong>${escapeHtml(project.name)}</strong></div>
    ${project.notes ? `<div>${escapeHtml(project.notes)}</div>` : ''}
    <div style="margin-top:8px;">Lists: <b>${stats.listCount}</b> • Completed: <b>${
    stats.doneItems
  }/${stats.totalItems} (${stats.percent}%)</b></div>
  </div>
  ${listsHtml}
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
  return name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'vfx_checklist';
}

export async function exportCsvFile(project: Project): Promise<void> {
  const csv = generateProjectCsv(project);
  const filename = `${sanitizeFilename(project.name)}_checklist.csv`;

  if (Platform.OS === 'web') {
    triggerWebDownload(filename, csv, 'text/csv;charset=utf-8;');
    return;
  }

  const file = new File(Paths.document, filename);
  file.write(csv);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export VFX Checklist CSV',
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
    dialogTitle: 'Export VFX Checklist PDF',
  });
}

export function validateImportedJson(rawText: string): Project[] {
  const parsed = JSON.parse(rawText);
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.projects)
    ? parsed.projects
    : parsed?.id
    ? [parsed]
    : null;

  if (!list || list.length === 0) {
    throw new Error('JSON must contain a Project or { projects: [...] } array.');
  }

  return list.map(normalizeProject);
}
