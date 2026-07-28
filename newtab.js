const SHORTCUTS_KEY = 'shortcuts';
const SETTINGS_KEY = 'settings';

const DEFAULT_SETTINGS = {
  bgColor: '#e8eef4',
  bgImage: '',
  gridColumns: 12,
  gridRows: 6,
  clickBehavior: 'single',
  shortcutBorderColor: '#d4dbe5',
  shortcutBorderRadius: 8,
  shortcutPadding: 8,
  shortcutFontSize: 11,
  shortcutFontColor: '#1a1f2e',
  emptySlotHover: true,
};

const gridEl = document.getElementById('grid');
const modalEl = document.getElementById('modal');
const addFormEl = document.getElementById('add-form');
const titleInputEl = document.getElementById('title-input');
const urlInputEl = document.getElementById('url-input');

const settingsBtnEl = document.getElementById('settings-btn');
const hoverToggleBtnEl = document.getElementById('hover-toggle-btn');
const settingsModalEl = document.getElementById('settings-modal');
const bgColorInputEl = document.getElementById('bg-color-input');
const bgColorHexEl = document.getElementById('bg-color-hex');
const bgImageInputEl = document.getElementById('bg-image-input');
const bgImagePreviewEl = document.getElementById('bg-image-preview');
const bgImagePreviewImgEl = document.getElementById('bg-image-preview-img');
const bgImageRemoveEl = document.getElementById('bg-image-remove');
const gridColsInputEl = document.getElementById('grid-cols-input');
const gridRowsInputEl = document.getElementById('grid-rows-input');
const gridColsValueEl = document.getElementById('grid-cols-value');
const gridRowsValueEl = document.getElementById('grid-rows-value');
const shortcutBorderColorInputEl = document.getElementById('shortcut-border-color-input');
const shortcutBorderColorHexEl = document.getElementById('shortcut-border-color-hex');
const shortcutRadiusInputEl = document.getElementById('shortcut-radius-input');
const shortcutRadiusValueEl = document.getElementById('shortcut-radius-value');
const shortcutPaddingInputEl = document.getElementById('shortcut-padding-input');
const shortcutPaddingValueEl = document.getElementById('shortcut-padding-value');
const shortcutFontSizeInputEl = document.getElementById('shortcut-font-size-input');
const shortcutFontSizeValueEl = document.getElementById('shortcut-font-size-value');
const shortcutFontColorInputEl = document.getElementById('shortcut-font-color-input');
const shortcutFontColorHexEl = document.getElementById('shortcut-font-color-hex');
const clickBehaviorRadios = document.querySelectorAll('input[name="click-behavior"]');
const settingsNavBtns = document.querySelectorAll('.settings-nav-btn');
const settingsSections = document.querySelectorAll('.settings-section');

let settings = { ...DEFAULT_SETTINGS };
let shortcuts = [];
let activeSlotIndex = null;

function normalizeUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '';
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

function getHostname(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function getFaviconUrl(url) {
  const hostname = getHostname(url);
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
}

function getGridSize() {
  return settings.gridColumns * settings.gridRows;
}

function isValidHexColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

function normalizeHexColor(value, fallback) {
  if (isValidHexColor(value)) {
    return value;
  }
  return fallback;
}

function normalizeSettings(data) {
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
  merged.shortcutFontSize = clamp(Number(merged.shortcutFontSize), 8, 20);
  merged.shortcutFontColor = normalizeHexColor(
    merged.shortcutFontColor,
    DEFAULT_SETTINGS.shortcutFontColor
  );

  if (merged.clickBehavior !== 'single' && merged.clickBehavior !== 'double') {
    merged.clickBehavior = DEFAULT_SETTINGS.clickBehavior;
  }

  merged.emptySlotHover = merged.emptySlotHover !== false;

  return merged;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeShortcuts(data) {
  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item) => {
    if (!item || !item.url || !item.title) {
      return null;
    }

    return {
      id: item.id || crypto.randomUUID(),
      title: item.title,
      url: normalizeUrl(item.url),
    };
  });
}

async function loadSettings() {
  const result = await chrome.storage.local.get(SETTINGS_KEY);
  settings = normalizeSettings(result[SETTINGS_KEY]);
}

async function saveSettings() {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

async function loadShortcuts() {
  const result = await chrome.storage.local.get(SHORTCUTS_KEY);
  shortcuts = normalizeShortcuts(result[SHORTCUTS_KEY]);
}

async function saveShortcuts() {
  await chrome.storage.local.set({ [SHORTCUTS_KEY]: shortcuts });
}

function updateBgImagePreview() {
  const hasImage = Boolean(settings.bgImage);
  bgImagePreviewEl.hidden = !hasImage;
  bgImageRemoveEl.hidden = !hasImage;

  if (hasImage) {
    bgImagePreviewImgEl.src = settings.bgImage;
  } else {
    bgImagePreviewImgEl.removeAttribute('src');
  }
}

function applySettingsToDOM() {
  document.body.style.backgroundColor = settings.bgColor;

  if (settings.bgImage) {
    document.body.style.backgroundImage = `url(${settings.bgImage})`;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
    document.body.style.backgroundRepeat = 'no-repeat';
  } else {
    document.body.style.backgroundImage = '';
    document.body.style.backgroundSize = '';
    document.body.style.backgroundPosition = '';
    document.body.style.backgroundRepeat = '';
  }

  document.documentElement.style.setProperty('--grid-cols', String(settings.gridColumns));
  document.documentElement.style.setProperty('--grid-rows', String(settings.gridRows));
  document.documentElement.style.setProperty('--shortcut-border-color', settings.shortcutBorderColor);
  document.documentElement.style.setProperty(
    '--shortcut-border-radius',
    `${settings.shortcutBorderRadius}px`
  );
  document.documentElement.style.setProperty('--shortcut-padding', `${settings.shortcutPadding}px`);
  document.documentElement.style.setProperty('--shortcut-font-size', `${settings.shortcutFontSize}px`);
  document.documentElement.style.setProperty('--shortcut-font-color', settings.shortcutFontColor);

  bgColorInputEl.value = settings.bgColor;
  bgColorHexEl.value = settings.bgColor;
  gridColsInputEl.value = String(settings.gridColumns);
  gridRowsInputEl.value = String(settings.gridRows);
  gridColsValueEl.textContent = String(settings.gridColumns);
  gridRowsValueEl.textContent = String(settings.gridRows);
  shortcutBorderColorInputEl.value = settings.shortcutBorderColor;
  shortcutBorderColorHexEl.value = settings.shortcutBorderColor;
  shortcutRadiusInputEl.value = String(settings.shortcutBorderRadius);
  shortcutRadiusValueEl.textContent = `${settings.shortcutBorderRadius}px`;
  shortcutPaddingInputEl.value = String(settings.shortcutPadding);
  shortcutPaddingValueEl.textContent = `${settings.shortcutPadding}px`;
  shortcutFontSizeInputEl.value = String(settings.shortcutFontSize);
  shortcutFontSizeValueEl.textContent = `${settings.shortcutFontSize}px`;
  shortcutFontColorInputEl.value = settings.shortcutFontColor;
  shortcutFontColorHexEl.value = settings.shortcutFontColor;

  clickBehaviorRadios.forEach((radio) => {
    radio.checked = radio.value === settings.clickBehavior;
  });

  document.body.classList.toggle('empty-hover-off', !settings.emptySlotHover);
  hoverToggleBtnEl.classList.toggle('is-active', settings.emptySlotHover);
  hoverToggleBtnEl.setAttribute('aria-pressed', String(settings.emptySlotHover));
  hoverToggleBtnEl.setAttribute(
    'aria-label',
    settings.emptySlotHover
      ? 'Turn off add shortcut on hover'
      : 'Turn on add shortcut on hover'
  );

  updateBgImagePreview();
}

function openAddModal(slotIndex) {
  activeSlotIndex = slotIndex;
  titleInputEl.value = '';
  urlInputEl.value = '';
  modalEl.hidden = false;
  titleInputEl.focus();
}

function closeAddModal() {
  activeSlotIndex = null;
  modalEl.hidden = true;
  addFormEl.reset();
}

function openSettingsModal() {
  settingsModalEl.hidden = false;
}

function closeSettingsModal() {
  settingsModalEl.hidden = true;
}

function openShortcut(url) {
  chrome.tabs.create({ url });
}

function createEmptySlot(index) {
  const slot = document.createElement('button');
  slot.type = 'button';
  slot.className = 'slot slot--empty';
  slot.dataset.index = String(index);
  slot.setAttribute('aria-label', 'Add shortcut');

  const plus = document.createElement('span');
  plus.className = 'slot-plus';
  plus.textContent = '+';
  slot.appendChild(plus);

  slot.addEventListener('click', () => {
    if (settings.emptySlotHover) {
      openAddModal(index);
    }
  });

  return slot;
}

function bindFilledSlot(slot, shortcut, index) {
  const openHandler = () => openShortcut(shortcut.url);

  if (settings.clickBehavior === 'double') {
    slot.addEventListener('dblclick', openHandler);
  } else {
    slot.addEventListener('click', openHandler);
  }

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'slot-remove';
  removeBtn.setAttribute('aria-label', `Remove ${shortcut.title}`);
  removeBtn.textContent = '×';

  removeBtn.addEventListener('click', async (event) => {
    event.stopPropagation();
    shortcuts[index] = null;
    await saveShortcuts();
    renderGrid();
  });

  slot.appendChild(removeBtn);
}

function createFilledSlot(shortcut, index) {
  const slot = document.createElement('button');
  slot.type = 'button';
  slot.className = 'slot slot--filled';
  slot.dataset.index = String(index);
  slot.setAttribute('aria-label', `Open ${shortcut.title}`);

  const box = document.createElement('div');
  box.className = 'slot-box';

  const icon = document.createElement('img');
  icon.className = 'slot-icon';
  icon.src = getFaviconUrl(shortcut.url);
  icon.alt = '';

  const label = document.createElement('span');
  label.className = 'slot-label';
  label.textContent = shortcut.title;

  box.appendChild(icon);
  box.appendChild(label);
  slot.appendChild(box);
  bindFilledSlot(slot, shortcut, index);

  return slot;
}

function renderGrid() {
  const gridSize = getGridSize();
  gridEl.replaceChildren();

  for (let index = 0; index < gridSize; index += 1) {
    const shortcut = shortcuts[index];
    const slot = shortcut
      ? createFilledSlot(shortcut, index)
      : createEmptySlot(index);
    gridEl.appendChild(slot);
  }
}

async function handleAddShortcut(event) {
  event.preventDefault();

  if (activeSlotIndex === null) {
    return;
  }

  const title = titleInputEl.value.trim();
  const url = normalizeUrl(urlInputEl.value);

  if (!title || !url) {
    return;
  }

  try {
    new URL(url);
  } catch {
    urlInputEl.focus();
    return;
  }

  shortcuts[activeSlotIndex] = {
    id: crypto.randomUUID(),
    title,
    url,
  };

  await saveShortcuts();
  closeAddModal();
  renderGrid();
}

function showSettingsSection(sectionName) {
  settingsNavBtns.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.section === sectionName);
  });

  settingsSections.forEach((section) => {
    const isActive = section.id === `section-${sectionName}`;
    section.hidden = !isActive;
    section.classList.toggle('is-active', isActive);
  });
}

async function updateBgColor(color) {
  if (!isValidHexColor(color)) {
    return;
  }

  settings.bgColor = color;
  await saveSettings();
  applySettingsToDOM();
}

async function updateBgImage(dataUrl) {
  settings.bgImage = dataUrl;
  await saveSettings();
  applySettingsToDOM();
}

async function removeBgImage() {
  settings.bgImage = '';
  bgImageInputEl.value = '';
  await saveSettings();
  applySettingsToDOM();
}

async function updateGridSize() {
  settings.gridColumns = Number(gridColsInputEl.value);
  settings.gridRows = Number(gridRowsInputEl.value);
  settings = normalizeSettings(settings);
  await saveSettings();
  applySettingsToDOM();
  renderGrid();
}

async function updateShortcutBorderColor(color) {
  if (!isValidHexColor(color)) {
    return;
  }

  settings.shortcutBorderColor = color;
  await saveSettings();
  applySettingsToDOM();
}

async function updateShortcutRadius() {
  settings.shortcutBorderRadius = Number(shortcutRadiusInputEl.value);
  settings = normalizeSettings(settings);
  await saveSettings();
  applySettingsToDOM();
}

async function updateShortcutPadding() {
  settings.shortcutPadding = Number(shortcutPaddingInputEl.value);
  settings = normalizeSettings(settings);
  await saveSettings();
  applySettingsToDOM();
}

async function updateShortcutFontSize() {
  settings.shortcutFontSize = Number(shortcutFontSizeInputEl.value);
  settings = normalizeSettings(settings);
  await saveSettings();
  applySettingsToDOM();
}

async function updateShortcutFontColor(color) {
  if (!isValidHexColor(color)) {
    return;
  }

  settings.shortcutFontColor = color;
  await saveSettings();
  applySettingsToDOM();
}

async function updateClickBehavior(value) {
  settings.clickBehavior = value;
  await saveSettings();
  renderGrid();
}

async function toggleEmptySlotHover() {
  settings.emptySlotHover = !settings.emptySlotHover;
  await saveSettings();
  applySettingsToDOM();
}

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function bindColorInput(colorInput, hexInput, onUpdate) {
  colorInput.addEventListener('input', () => {
    onUpdate(colorInput.value);
  });

  hexInput.addEventListener('change', () => {
    let hex = hexInput.value.trim();
    if (!hex.startsWith('#')) {
      hex = `#${hex}`;
    }
    onUpdate(hex);
  });
}

function bindSettingsUI() {
  settingsBtnEl.addEventListener('click', openSettingsModal);
  hoverToggleBtnEl.addEventListener('click', toggleEmptySlotHover);

  settingsNavBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      showSettingsSection(btn.dataset.section);
    });
  });

  bindColorInput(bgColorInputEl, bgColorHexEl, updateBgColor);
  bindColorInput(shortcutBorderColorInputEl, shortcutBorderColorHexEl, updateShortcutBorderColor);
  bindColorInput(shortcutFontColorInputEl, shortcutFontColorHexEl, updateShortcutFontColor);

  bgImageInputEl.addEventListener('change', async () => {
    const file = bgImageInputEl.files?.[0];
    if (!file) {
      return;
    }

    try {
      const dataUrl = await readImageAsDataUrl(file);
      await updateBgImage(dataUrl);
    } catch {
      bgImageInputEl.value = '';
    }
  });

  bgImageRemoveEl.addEventListener('click', removeBgImage);

  gridColsInputEl.addEventListener('input', () => {
    gridColsValueEl.textContent = gridColsInputEl.value;
    updateGridSize();
  });

  gridRowsInputEl.addEventListener('input', () => {
    gridRowsValueEl.textContent = gridRowsInputEl.value;
    updateGridSize();
  });

  shortcutRadiusInputEl.addEventListener('input', () => {
    shortcutRadiusValueEl.textContent = `${shortcutRadiusInputEl.value}px`;
    updateShortcutRadius();
  });

  shortcutPaddingInputEl.addEventListener('input', () => {
    shortcutPaddingValueEl.textContent = `${shortcutPaddingInputEl.value}px`;
    updateShortcutPadding();
  });

  shortcutFontSizeInputEl.addEventListener('input', () => {
    shortcutFontSizeValueEl.textContent = `${shortcutFontSizeInputEl.value}px`;
    updateShortcutFontSize();
  });

  clickBehaviorRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        updateClickBehavior(radio.value);
      }
    });
  });

  settingsModalEl.addEventListener('click', (event) => {
    const target = event.target;
    if (target instanceof Element && target.dataset.action === 'close-settings') {
      closeSettingsModal();
    }
  });
}

modalEl.addEventListener('click', (event) => {
  const target = event.target;
  if (target instanceof Element && target.dataset.action === 'cancel-add') {
    closeAddModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!modalEl.hidden) {
      closeAddModal();
    }
    if (!settingsModalEl.hidden) {
      closeSettingsModal();
    }
  }
});

addFormEl.addEventListener('submit', handleAddShortcut);

async function init() {
  await loadSettings();
  await loadShortcuts();
  applySettingsToDOM();
  renderGrid();
  bindSettingsUI();
}

init();
