import { SHORTCUTS_KEY, SETTINGS_KEY, DEFAULT_SETTINGS } from './constants.js';
import { clamp, normalizeHexColor, normalizeUrl } from './utils.js';

let settings = { ...DEFAULT_SETTINGS };
let shortcuts = [];

export function getSettings() {
  return settings;
}

export function setSettings(nextSettings) {
  settings = nextSettings;
}

export function getShortcuts() {
  return shortcuts;
}

export function setShortcuts(nextShortcuts) {
  shortcuts = nextShortcuts;
}

export function normalizeSettings(data) {
  const merged = { ...DEFAULT_SETTINGS, ...data };

  merged.gridColumns = clamp(Number(merged.gridColumns), 3, 16);
  merged.gridRows = clamp(Number(merged.gridRows), 2, 12);
  merged.bgColor = normalizeHexColor(merged.bgColor, DEFAULT_SETTINGS.bgColor);
  merged.bgImage = typeof merged.bgImage === 'string' ? merged.bgImage : '';
  merged.shortcutBorderColor = normalizeHexColor(
    merged.shortcutBorderColor,
    DEFAULT_SETTINGS.shortcutBorderColor
  );
  merged.shortcutBorderRadius = clamp(Number(merged.shortcutBorderRadius), 0, 24);
  merged.shortcutPadding = clamp(Number(merged.shortcutPadding), 0, 24);
  merged.shortcutGap = clamp(Number(merged.shortcutGap), 0, 50);
  merged.shortcutFontSize = clamp(Number(merged.shortcutFontSize), 8, 20);
  merged.shortcutFontColor = normalizeHexColor(
    merged.shortcutFontColor,
    DEFAULT_SETTINGS.shortcutFontColor
  );

  if (merged.clickBehavior !== 'single' && merged.clickBehavior !== 'double') {
    merged.clickBehavior = DEFAULT_SETTINGS.clickBehavior;
  }

  merged.emptySlotHover = merged.emptySlotHover !== false;
  merged.shortcutAutoColors = merged.shortcutAutoColors !== false;

  return merged;
}

export function normalizeShortcuts(data) {
  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item) => {
    if (!item) {
      return null;
    }

    if (item.type === 'preset' && typeof item.preset === 'string') {
      return {
        id: item.id || `preset-${item.preset}`,
        type: 'preset',
        preset: item.preset,
        title: typeof item.title === 'string' ? item.title : item.preset,
      };
    }

    if (!item.url || !item.title) {
      return null;
    }

    return {
      id: item.id || crypto.randomUUID(),
      title: item.title,
      url: normalizeUrl(item.url),
      iconSlug: typeof item.iconSlug === 'string' ? item.iconSlug : '',
      iconUrl: typeof item.iconUrl === 'string' ? item.iconUrl : '',
      iconSource:
        item.iconSource === 'custom' || item.iconSource === 'slug' || item.iconSource === 'auto'
          ? item.iconSource
          : 'auto',
    };
  });
}

export async function loadSettings() {
  const result = await chrome.storage.local.get(SETTINGS_KEY);
  settings = normalizeSettings(result[SETTINGS_KEY]);
}

export async function saveSettings() {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

export async function loadShortcuts() {
  const result = await chrome.storage.local.get(SHORTCUTS_KEY);
  shortcuts = normalizeShortcuts(result[SHORTCUTS_KEY]);
}

export async function saveShortcuts() {
  await chrome.storage.local.set({ [SHORTCUTS_KEY]: shortcuts });
}

export function getGridSize() {
  return settings.gridColumns * settings.gridRows;
}
