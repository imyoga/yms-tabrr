import { createZip, parseZip } from './zip.js';
import {
  getSettings,
  getShortcuts,
  setSettings,
  setShortcuts,
  saveSettings,
  saveShortcuts,
  normalizeSettings,
  normalizeShortcuts,
} from './storage.js';

export const BACKUP_FORMAT = 'yms-tabrr-backup';
export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_FILENAME = 'backup.json';

function formatBackupDate(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function buildBackupPayload() {
  const manifest = chrome.runtime.getManifest();

  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    extensionVersion: manifest.version,
    exportedAt: new Date().toISOString(),
    settings: getSettings(),
    shortcuts: getShortcuts(),
  };
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function exportBackupZip() {
  const backup = buildBackupPayload();
  const json = new TextEncoder().encode(JSON.stringify(backup, null, 2));
  const zipBytes = createZip([{ name: BACKUP_FILENAME, data: json }]);
  const blob = new Blob([zipBytes], { type: 'application/zip' });
  triggerDownload(blob, `yms-tabrr-backup-${formatBackupDate()}.zip`);
}

function validateBackupPayload(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Backup file is not valid JSON.');
  }

  if (data.format !== BACKUP_FORMAT) {
    throw new Error('This file is not a yms-tabrr backup.');
  }

  if (data.formatVersion !== BACKUP_FORMAT_VERSION) {
    throw new Error('This backup version is not supported.');
  }

  if (!data.settings || typeof data.settings !== 'object') {
    throw new Error('Backup is missing settings.');
  }

  if (!Array.isArray(data.shortcuts)) {
    throw new Error('Backup is missing shortcuts.');
  }

  return {
    settings: normalizeSettings(data.settings),
    shortcuts: normalizeShortcuts(data.shortcuts),
  };
}

export async function readBackupFromZip(file) {
  const buffer = await file.arrayBuffer();
  const files = await parseZip(buffer);

  if (!files.has(BACKUP_FILENAME)) {
    throw new Error('Backup ZIP is missing backup.json.');
  }

  const jsonText = new TextDecoder().decode(files.get(BACKUP_FILENAME));
  let parsed;

  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Backup file contains invalid JSON.');
  }

  return validateBackupPayload(parsed);
}

export async function applyBackup({ settings, shortcuts }) {
  setSettings(settings);
  setShortcuts(shortcuts);
  await saveSettings();
  await saveShortcuts();
}
