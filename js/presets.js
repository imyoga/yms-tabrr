import { getShortcuts, saveShortcuts, getGridSize } from './storage.js';

export const PRESET_DEFINITIONS = {
  clock: {
    id: 'clock',
    title: 'Clock',
    description: 'Live time and date on your grid.',
  },
};

export function isPresetItem(item) {
  return item?.type === 'preset' && typeof item.preset === 'string';
}

export function isPresetEnabled(presetId) {
  return getShortcuts().some((item) => isPresetItem(item) && item.preset === presetId);
}

export function getPresetSlotIndex(presetId) {
  return getShortcuts().findIndex((item) => isPresetItem(item) && item.preset === presetId);
}

export function findFirstEmptySlot() {
  const shortcuts = getShortcuts();
  const gridSize = getGridSize();

  for (let index = 0; index < gridSize; index += 1) {
    if (!shortcuts[index]) {
      return index;
    }
  }

  return -1;
}

function createPresetItem(presetId) {
  const definition = PRESET_DEFINITIONS[presetId];
  return {
    id: `preset-${presetId}`,
    type: 'preset',
    preset: presetId,
    title: definition?.title || presetId,
  };
}

export async function enablePreset(presetId) {
  if (!PRESET_DEFINITIONS[presetId]) {
    return { ok: false, error: 'unknown' };
  }

  if (isPresetEnabled(presetId)) {
    return { ok: true };
  }

  const slotIndex = findFirstEmptySlot();
  if (slotIndex === -1) {
    return { ok: false, error: 'no-slot' };
  }

  const shortcuts = getShortcuts();
  shortcuts[slotIndex] = createPresetItem(presetId);
  await saveShortcuts();

  return { ok: true, slotIndex };
}

export async function disablePreset(presetId) {
  const slotIndex = getPresetSlotIndex(presetId);
  if (slotIndex === -1) {
    return;
  }

  const shortcuts = getShortcuts();
  shortcuts[slotIndex] = null;
  await saveShortcuts();
}

export function formatClockTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
}

export function formatClockDate(date = new Date()) {
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

let clockInterval = null;

export function startClockUpdates() {
  updateClockDisplays();

  if (clockInterval) {
    return;
  }

  clockInterval = window.setInterval(updateClockDisplays, 1000);
}

export function updateClockDisplays() {
  const now = new Date();

  document.querySelectorAll('[data-preset="clock"]').forEach((slot) => {
    const timeEl = slot.querySelector('.preset-clock-time');
    const dateEl = slot.querySelector('.preset-clock-date');

    if (timeEl) {
      timeEl.textContent = formatClockTime(now);
    }

    if (dateEl) {
      dateEl.textContent = formatClockDate(now);
    }
  });
}
