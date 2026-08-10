import {
  getSettings,
  setSettings,
  saveSettings,
  normalizeSettings,
} from './storage.js';
import { renderGrid } from './grid.js';
import {
  bindColorInput,
  debounce,
  isValidHexColor,
  readImageAsDataUrl,
} from './utils.js';
import { updateUiContrast, applyShortcutColors } from './contrast.js';
import { exportBackupZip, readBackupFromZip, applyBackup } from './backup.js';

const els = {
  hoverToggleBtn: () => document.getElementById('hover-toggle-btn'),
  bgColorInput: () => document.getElementById('bg-color-input'),
  bgColorHex: () => document.getElementById('bg-color-hex'),
  bgImageInput: () => document.getElementById('bg-image-input'),
  bgImagePreview: () => document.getElementById('bg-image-preview'),
  bgImagePreviewImg: () => document.getElementById('bg-image-preview-img'),
  bgImageRemove: () => document.getElementById('bg-image-remove'),
  gridColsInput: () => document.getElementById('grid-cols-input'),
  gridRowsInput: () => document.getElementById('grid-rows-input'),
  gridColsValue: () => document.getElementById('grid-cols-value'),
  gridRowsValue: () => document.getElementById('grid-rows-value'),
  shortcutBorderColorInput: () => document.getElementById('shortcut-border-color-input'),
  shortcutBorderColorHex: () => document.getElementById('shortcut-border-color-hex'),
  shortcutRadiusInput: () => document.getElementById('shortcut-radius-input'),
  shortcutRadiusValue: () => document.getElementById('shortcut-radius-value'),
  shortcutPaddingInput: () => document.getElementById('shortcut-padding-input'),
  shortcutPaddingValue: () => document.getElementById('shortcut-padding-value'),
  shortcutGapInput: () => document.getElementById('shortcut-gap-input'),
  shortcutGapValue: () => document.getElementById('shortcut-gap-value'),
  shortcutFontSizeInput: () => document.getElementById('shortcut-font-size-input'),
  shortcutFontSizeValue: () => document.getElementById('shortcut-font-size-value'),
  shortcutFontColorInput: () => document.getElementById('shortcut-font-color-input'),
  shortcutFontColorHex: () => document.getElementById('shortcut-font-color-hex'),
  shortcutAutoColorsInput: () => document.getElementById('shortcut-auto-colors-input'),
  emptySlotHoverInput: () => document.getElementById('empty-slot-hover-input'),
  clickBehaviorRadios: () => document.querySelectorAll('input[name="click-behavior"]'),
  settingsNavBtns: () => document.querySelectorAll('.settings-nav-btn'),
  settingsSections: () => document.querySelectorAll('.settings-section'),
  exportBackupBtn: () => document.getElementById('export-backup-btn'),
  importBackupInput: () => document.getElementById('import-backup-input'),
  importExportStatus: () => document.getElementById('import-export-status'),
};

function updateBgImagePreview() {
  const settings = getSettings();
  const hasImage = Boolean(settings.bgImage);
  const preview = els.bgImagePreview();
  const removeBtn = els.bgImageRemove();
  const previewImg = els.bgImagePreviewImg();

  preview.hidden = !hasImage;
  removeBtn.hidden = !hasImage;

  if (hasImage) {
    previewImg.src = settings.bgImage;
  } else {
    previewImg.removeAttribute('src');
  }
}

function getResolvedShortcutStyleVars() {
  const styles = getComputedStyle(document.documentElement);
  return {
    borderColor: styles.getPropertyValue('--shortcut-border-color').trim(),
    fontColor: styles.getPropertyValue('--shortcut-font-color').trim(),
  };
}

function updateShortcutColorControlsState() {
  const autoColors = getSettings().shortcutAutoColors;
  const autoInput = els.shortcutAutoColorsInput();

  if (autoInput) {
    autoInput.checked = autoColors;
  }

  document.querySelectorAll('.shortcut-manual-color-field').forEach((field) => {
    field.classList.toggle('is-disabled', autoColors);
  });

  const borderInput = els.shortcutBorderColorInput();
  const borderHex = els.shortcutBorderColorHex();
  const fontInput = els.shortcutFontColorInput();
  const fontHex = els.shortcutFontColorHex();

  borderInput.disabled = autoColors;
  borderHex.disabled = autoColors;
  fontInput.disabled = autoColors;
  fontHex.disabled = autoColors;
}

function updateShortcutPreview() {
  const previewBox = document.querySelector('.shortcut-preview-box');
  if (!previewBox) {
    return;
  }

  const settings = getSettings();
  const { borderColor, fontColor } = getResolvedShortcutStyleVars();

  previewBox.style.borderColor = borderColor;
  previewBox.style.borderRadius = `${settings.shortcutBorderRadius}px`;

  const iconArea = previewBox.querySelector('.shortcut-preview-icon-area');
  if (iconArea) {
    iconArea.style.padding = `${settings.shortcutPadding}px`;
  }

  const label = previewBox.querySelector('.shortcut-preview-label');
  if (label) {
    label.style.fontSize = `${settings.shortcutFontSize}px`;
    label.style.color = fontColor;
  }
}

export async function applySettingsToDOM() {
  const settings = getSettings();

  document.body.style.backgroundColor = settings.bgColor;

  if (settings.bgImage) {
    document.body.style.backgroundImage = `url(${settings.bgImage})`;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
    document.body.style.backgroundRepeat = 'no-repeat';
    document.body.classList.add('has-bg-image');
  } else {
    document.body.style.backgroundImage = '';
    document.body.style.backgroundSize = '';
    document.body.style.backgroundPosition = '';
    document.body.style.backgroundRepeat = '';
    document.body.classList.remove('has-bg-image');
  }

  document.documentElement.style.setProperty('--grid-cols', String(settings.gridColumns));
  document.documentElement.style.setProperty('--grid-rows', String(settings.gridRows));
  document.documentElement.style.setProperty(
    '--shortcut-border-radius',
    `${settings.shortcutBorderRadius}px`
  );
  document.documentElement.style.setProperty('--shortcut-padding', `${settings.shortcutPadding}px`);
  document.documentElement.style.setProperty('--grid-gap', `${settings.shortcutGap}px`);
  document.documentElement.style.setProperty('--shortcut-font-size', `${settings.shortcutFontSize}px`);

  els.bgColorInput().value = settings.bgColor;
  els.bgColorHex().value = settings.bgColor;
  els.gridColsInput().value = String(settings.gridColumns);
  els.gridRowsInput().value = String(settings.gridRows);
  els.gridColsValue().textContent = String(settings.gridColumns);
  els.gridRowsValue().textContent = String(settings.gridRows);
  els.shortcutBorderColorInput().value = settings.shortcutBorderColor;
  els.shortcutBorderColorHex().value = settings.shortcutBorderColor;
  els.shortcutRadiusInput().value = String(settings.shortcutBorderRadius);
  els.shortcutRadiusValue().textContent = `${settings.shortcutBorderRadius}px`;
  els.shortcutPaddingInput().value = String(settings.shortcutPadding);
  els.shortcutPaddingValue().textContent = `${settings.shortcutPadding}px`;
  els.shortcutGapInput().value = String(settings.shortcutGap);
  els.shortcutGapValue().textContent = `${settings.shortcutGap}px`;
  els.shortcutFontSizeInput().value = String(settings.shortcutFontSize);
  els.shortcutFontSizeValue().textContent = `${settings.shortcutFontSize}px`;
  els.shortcutFontColorInput().value = settings.shortcutFontColor;
  els.shortcutFontColorHex().value = settings.shortcutFontColor;

  els.clickBehaviorRadios().forEach((radio) => {
    radio.checked = radio.value === settings.clickBehavior;
  });

  const hoverInput = els.emptySlotHoverInput();
  if (hoverInput) {
    hoverInput.checked = settings.emptySlotHover;
  }

  document.body.classList.toggle('empty-hover-off', !settings.emptySlotHover);

  const hoverToggleBtn = els.hoverToggleBtn();
  hoverToggleBtn.classList.toggle('is-active', settings.emptySlotHover);
  hoverToggleBtn.setAttribute('aria-pressed', String(settings.emptySlotHover));
  hoverToggleBtn.setAttribute(
    'aria-label',
    settings.emptySlotHover
      ? 'Turn off add shortcut on hover'
      : 'Turn on add shortcut on hover'
  );
  hoverToggleBtn.title = settings.emptySlotHover
    ? 'Add on hover: on'
    : 'Add on hover: off';

  updateBgImagePreview();
  updateShortcutColorControlsState();

  await updateUiContrast({
    bgColor: settings.bgColor,
    bgImage: settings.bgImage,
    shortcutAutoColors: settings.shortcutAutoColors,
    shortcutBorderColor: settings.shortcutBorderColor,
    shortcutFontColor: settings.shortcutFontColor,
  });

  updateShortcutPreview();
}

export function showSettingsSection(sectionName) {
  els.settingsNavBtns().forEach((btn) => {
    const isActive = btn.dataset.section === sectionName;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  els.settingsSections().forEach((section) => {
    const isActive = section.id === `section-${sectionName}`;
    section.hidden = !isActive;
    section.classList.toggle('is-active', isActive);
  });

  const activeSection = document.getElementById(`section-${sectionName}`);
  if (activeSection) {
    const firstInput = activeSection.querySelector(
      'input:not([type="hidden"]), button, select, textarea'
    );
    if (firstInput) {
      firstInput.focus();
    }
  }
}

function applyCssVarsOnly() {
  const settings = getSettings();
  document.documentElement.style.setProperty('--grid-cols', String(settings.gridColumns));
  document.documentElement.style.setProperty('--grid-rows', String(settings.gridRows));
  document.documentElement.style.setProperty(
    '--shortcut-border-radius',
    `${settings.shortcutBorderRadius}px`
  );
  document.documentElement.style.setProperty('--shortcut-padding', `${settings.shortcutPadding}px`);
  document.documentElement.style.setProperty('--grid-gap', `${settings.shortcutGap}px`);
  document.documentElement.style.setProperty('--shortcut-font-size', `${settings.shortcutFontSize}px`);
  applyShortcutColors({
    shortcutAutoColors: settings.shortcutAutoColors,
    shortcutBorderColor: settings.shortcutBorderColor,
    shortcutFontColor: settings.shortcutFontColor,
  });
  updateShortcutPreview();
}

async function persistSettings() {
  await saveSettings();
}

const debouncedPersistSettings = debounce(persistSettings, 180);

async function updateBgColor(color) {
  if (!isValidHexColor(color)) {
    return;
  }

  const settings = getSettings();
  settings.bgColor = color;
  setSettings(settings);
  await saveSettings();
  applySettingsToDOM();
}

async function updateBgImage(dataUrl) {
  const settings = getSettings();
  settings.bgImage = dataUrl;
  setSettings(settings);
  await saveSettings();
  applySettingsToDOM();
}

async function removeBgImage() {
  const settings = getSettings();
  settings.bgImage = '';
  setSettings(settings);
  els.bgImageInput().value = '';
  await saveSettings();
  applySettingsToDOM();
}

function updateGridSizeLive() {
  const settings = getSettings();
  settings.gridColumns = Number(els.gridColsInput().value);
  settings.gridRows = Number(els.gridRowsInput().value);
  setSettings(normalizeSettings(settings));
  els.gridColsValue().textContent = String(getSettings().gridColumns);
  els.gridRowsValue().textContent = String(getSettings().gridRows);
  applyCssVarsOnly();
  renderGrid();
  debouncedPersistSettings();
}

function updateShortcutRadiusLive() {
  const settings = getSettings();
  settings.shortcutBorderRadius = Number(els.shortcutRadiusInput().value);
  setSettings(normalizeSettings(settings));
  els.shortcutRadiusValue().textContent = `${getSettings().shortcutBorderRadius}px`;
  applyCssVarsOnly();
  debouncedPersistSettings();
}

function updateShortcutPaddingLive() {
  const settings = getSettings();
  settings.shortcutPadding = Number(els.shortcutPaddingInput().value);
  setSettings(normalizeSettings(settings));
  els.shortcutPaddingValue().textContent = `${getSettings().shortcutPadding}px`;
  applyCssVarsOnly();
  debouncedPersistSettings();
}

function updateShortcutGapLive() {
  const settings = getSettings();
  settings.shortcutGap = Number(els.shortcutGapInput().value);
  setSettings(normalizeSettings(settings));
  els.shortcutGapValue().textContent = `${getSettings().shortcutGap}px`;
  applyCssVarsOnly();
  debouncedPersistSettings();
}

function updateShortcutFontSizeLive() {
  const settings = getSettings();
  settings.shortcutFontSize = Number(els.shortcutFontSizeInput().value);
  setSettings(normalizeSettings(settings));
  els.shortcutFontSizeValue().textContent = `${getSettings().shortcutFontSize}px`;
  applyCssVarsOnly();
  debouncedPersistSettings();
}

async function updateShortcutBorderColor(color) {
  if (!isValidHexColor(color)) {
    return;
  }

  const settings = getSettings();
  settings.shortcutAutoColors = false;
  settings.shortcutBorderColor = color;
  setSettings(settings);
  await saveSettings();
  applySettingsToDOM();
}

async function updateShortcutFontColor(color) {
  if (!isValidHexColor(color)) {
    return;
  }

  const settings = getSettings();
  settings.shortcutAutoColors = false;
  settings.shortcutFontColor = color;
  setSettings(settings);
  await saveSettings();
  applySettingsToDOM();
}

async function updateShortcutAutoColors(enabled) {
  const settings = getSettings();
  settings.shortcutAutoColors = enabled;
  setSettings(settings);
  await saveSettings();
  applySettingsToDOM();
}

async function updateClickBehavior(value) {
  const settings = getSettings();
  settings.clickBehavior = value;
  setSettings(settings);
  await saveSettings();
  renderGrid();
}

async function updateEmptySlotHover(enabled) {
  const settings = getSettings();
  settings.emptySlotHover = enabled;
  setSettings(settings);
  await saveSettings();
  applySettingsToDOM();
  renderGrid();
}

export async function toggleEmptySlotHover() {
  const settings = getSettings();
  await updateEmptySlotHover(!settings.emptySlotHover);
}

function setImportExportStatus(message, type = 'success') {
  const statusEl = els.importExportStatus();
  if (!statusEl) {
    return;
  }

  statusEl.textContent = message;
  statusEl.hidden = !message;
  statusEl.classList.remove('is-success', 'is-error');
  statusEl.classList.add(type === 'error' ? 'is-error' : 'is-success');
}

async function handleExportBackup() {
  const exportBtn = els.exportBackupBtn();
  if (!exportBtn) {
    return;
  }

  exportBtn.disabled = true;
  setImportExportStatus('');

  try {
    await exportBackupZip();
    setImportExportStatus('Settings exported successfully.');
  } catch (error) {
    setImportExportStatus(
      error instanceof Error ? error.message : 'Export failed. Please try again.',
      'error'
    );
  } finally {
    exportBtn.disabled = false;
  }
}

async function handleImportBackup(file) {
  const importInput = els.importBackupInput();
  if (!file || !importInput) {
    return;
  }

  setImportExportStatus('');

  try {
    const backup = await readBackupFromZip(file);
    const confirmed = window.confirm(
      'This will replace your current settings and shortcuts. Continue?'
    );

    if (!confirmed) {
      importInput.value = '';
      return;
    }

    await applyBackup(backup);
    await applySettingsToDOM();
    renderGrid();
    setImportExportStatus('Settings imported successfully.');
  } catch (error) {
    setImportExportStatus(
      error instanceof Error ? error.message : 'Import failed. Please try again.',
      'error'
    );
  } finally {
    importInput.value = '';
  }
}

export function bindSettingsUI({ onOpenSettings, onCloseSettings }) {
  const settingsBtn = document.getElementById('settings-btn');
  const settingsModal = document.getElementById('settings-modal');
  const closeSettingsBtn = document.getElementById('close-settings-btn');

  settingsBtn.addEventListener('click', onOpenSettings);
  els.hoverToggleBtn().addEventListener('click', toggleEmptySlotHover);

  els.settingsNavBtns().forEach((btn) => {
    btn.addEventListener('click', () => {
      showSettingsSection(btn.dataset.section);
    });
  });

  bindColorInput(els.bgColorInput(), els.bgColorHex(), updateBgColor);
  bindColorInput(
    els.shortcutBorderColorInput(),
    els.shortcutBorderColorHex(),
    updateShortcutBorderColor
  );
  bindColorInput(
    els.shortcutFontColorInput(),
    els.shortcutFontColorHex(),
    updateShortcutFontColor
  );

  els.bgImageInput().addEventListener('change', async () => {
    const file = els.bgImageInput().files?.[0];
    if (!file) {
      return;
    }

    try {
      const dataUrl = await readImageAsDataUrl(file);
      await updateBgImage(dataUrl);
    } catch {
      els.bgImageInput().value = '';
    }
  });

  els.bgImageRemove().addEventListener('click', removeBgImage);

  els.gridColsInput().addEventListener('input', updateGridSizeLive);
  els.gridRowsInput().addEventListener('input', updateGridSizeLive);

  els.shortcutRadiusInput().addEventListener('input', updateShortcutRadiusLive);
  els.shortcutPaddingInput().addEventListener('input', updateShortcutPaddingLive);
  els.shortcutGapInput().addEventListener('input', updateShortcutGapLive);
  els.shortcutFontSizeInput().addEventListener('input', updateShortcutFontSizeLive);

  els.clickBehaviorRadios().forEach((radio) => {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        updateClickBehavior(radio.value);
      }
    });
  });

  const hoverInput = els.emptySlotHoverInput();
  if (hoverInput) {
    hoverInput.addEventListener('change', () => {
      updateEmptySlotHover(hoverInput.checked);
    });
  }

  const shortcutAutoColorsInput = els.shortcutAutoColorsInput();
  if (shortcutAutoColorsInput) {
    shortcutAutoColorsInput.addEventListener('change', () => {
      updateShortcutAutoColors(shortcutAutoColorsInput.checked);
    });
  }

  els.exportBackupBtn()?.addEventListener('click', handleExportBackup);

  els.importBackupInput()?.addEventListener('change', async () => {
    const file = els.importBackupInput().files?.[0];
    if (file) {
      await handleImportBackup(file);
    }
  });

  settingsModal.addEventListener('click', (event) => {
    const target = event.target;
    if (target instanceof Element && target.dataset.action === 'close-settings') {
      onCloseSettings();
    }
  });

  closeSettingsBtn?.addEventListener('click', onCloseSettings);
}
