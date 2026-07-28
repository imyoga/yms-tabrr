import { loadSettings, loadShortcuts, getShortcuts, saveShortcuts } from './storage.js';
import { renderGrid, setOpenAddModalCallback, setOpenEditModalCallback } from './grid.js';
import { applySettingsToDOM, bindSettingsUI } from './settings-ui.js';
import { openModal, closeModal, isModalOpen } from './modals.js';
import { normalizeUrl, isValidUrl } from './utils.js';
import { loadIconIndex, autoResolveIconFields, resolveSlug } from './icons.js';
import { initIconPicker, setIconPickerState, getIconPickerState } from './icon-picker.js';
import { bindPresetsUI, closePresetsModal } from './presets-ui.js';

let activeSlotIndex = null;
let modalMode = 'add';
let pendingIconFields = { iconSlug: '', iconUrl: '', iconSource: 'auto' };

const shortcutModalEl = document.getElementById('shortcut-modal');
const shortcutPanelEl = shortcutModalEl.querySelector('.modal-panel');
const shortcutFormEl = document.getElementById('shortcut-form');
const modalTitleEl = document.getElementById('shortcut-modal-title');
const titleInputEl = document.getElementById('title-input');
const urlInputEl = document.getElementById('url-input');
const urlErrorEl = document.getElementById('url-error');

const settingsModalEl = document.getElementById('settings-modal');
const settingsPanelEl = settingsModalEl.querySelector('.settings-panel');
const presetsModalEl = document.getElementById('presets-modal');

function clearUrlError() {
  urlErrorEl.hidden = true;
  urlErrorEl.textContent = '';
  urlInputEl.classList.remove('is-invalid');
}

function showUrlError(message) {
  urlErrorEl.hidden = false;
  urlErrorEl.textContent = message;
  urlInputEl.classList.add('is-invalid');
}

function openAddModal(slotIndex) {
  modalMode = 'add';
  activeSlotIndex = slotIndex;
  modalTitleEl.textContent = 'Add shortcut';
  titleInputEl.value = '';
  urlInputEl.value = '';
  pendingIconFields = { iconSlug: '', iconUrl: '', iconSource: 'auto' };
  setIconPickerState(pendingIconFields);
  clearUrlError();
  openModal(shortcutModalEl, shortcutPanelEl, titleInputEl);
}

function openEditModal(slotIndex) {
  const shortcut = getShortcuts()[slotIndex];
  if (!shortcut) {
    return;
  }

  modalMode = 'edit';
  activeSlotIndex = slotIndex;
  modalTitleEl.textContent = 'Edit shortcut';
  titleInputEl.value = shortcut.title;
  urlInputEl.value = shortcut.url;
  pendingIconFields = {
    iconSlug: shortcut.iconSlug || '',
    iconUrl: shortcut.iconUrl || '',
    iconSource: shortcut.iconSource || 'auto',
  };
  setIconPickerState(pendingIconFields);
  clearUrlError();
  openModal(shortcutModalEl, shortcutPanelEl, titleInputEl);
}

function closeShortcutModal() {
  activeSlotIndex = null;
  clearUrlError();
  closeModal(shortcutModalEl, () => {
    shortcutFormEl.reset();
    pendingIconFields = { iconSlug: '', iconUrl: '', iconSource: 'auto' };
    setIconPickerState(pendingIconFields);
  });
}

function openSettingsModal() {
  openModal(settingsModalEl, settingsPanelEl);
}

function closeSettingsModal() {
  closeModal(settingsModalEl);
}

function buildShortcutFromForm() {
  const title = titleInputEl.value.trim();
  const url = normalizeUrl(urlInputEl.value.trim());
  const iconFields = getIconPickerState();

  const base = {
    title,
    url,
    iconSlug: iconFields.iconSlug,
    iconUrl: iconFields.iconUrl,
    iconSource: iconFields.iconSource,
  };

  if (iconFields.iconSource === 'auto' && !iconFields.iconUrl) {
    return autoResolveIconFields(base);
  }

  return base;
}

async function handleShortcutSubmit(event) {
  event.preventDefault();
  clearUrlError();

  if (activeSlotIndex === null) {
    return;
  }

  const title = titleInputEl.value.trim();
  const rawUrl = urlInputEl.value.trim();

  if (!title) {
    titleInputEl.focus();
    return;
  }

  if (!rawUrl) {
    showUrlError('Enter a URL or domain.');
    urlInputEl.focus();
    return;
  }

  if (!isValidUrl(rawUrl)) {
    showUrlError('Enter a valid URL (e.g. github.com).');
    urlInputEl.focus();
    return;
  }

  const shortcuts = getShortcuts();
  const existing = shortcuts[activeSlotIndex];
  const shortcutData = buildShortcutFromForm();

  shortcuts[activeSlotIndex] = {
    id: existing?.id || crypto.randomUUID(),
    ...shortcutData,
  };

  await saveShortcuts();
  closeShortcutModal();
  renderGrid();
}

function bindGlobalEvents() {
  shortcutModalEl.addEventListener('click', (event) => {
    const target = event.target;
    if (target instanceof Element && target.dataset.action === 'cancel-shortcut') {
      closeShortcutModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
      return;
    }

    if (isModalOpen(shortcutModalEl)) {
      closeShortcutModal();
    } else if (isModalOpen(presetsModalEl)) {
      closePresetsModal();
    } else if (isModalOpen(settingsModalEl)) {
      closeSettingsModal();
    }
  });

  shortcutFormEl.addEventListener('submit', handleShortcutSubmit);

  urlInputEl.addEventListener('input', () => {
    if (!urlInputEl.classList.contains('is-invalid')) {
      return;
    }
    clearUrlError();
  });

  titleInputEl.addEventListener('input', () => {
    if (modalMode !== 'add' || getIconPickerState().iconSource !== 'auto') {
      return;
    }

    const draft = {
      title: titleInputEl.value.trim(),
      url: normalizeUrl(urlInputEl.value.trim()),
      iconSource: 'auto',
    };

    if (!draft.title && !draft.url) {
      return;
    }

    const slug = resolveSlug(draft);
    if (slug) {
      setIconPickerState({ iconSlug: slug, iconUrl: '', iconSource: 'auto' });
    }
  });

  urlInputEl.addEventListener('change', () => {
    if (modalMode !== 'add' || getIconPickerState().iconSource !== 'auto') {
      return;
    }

    const draft = {
      title: titleInputEl.value.trim(),
      url: normalizeUrl(urlInputEl.value.trim()),
      iconSource: 'auto',
    };

    if (!draft.url) {
      return;
    }

    const slug = resolveSlug(draft);
    if (slug) {
      setIconPickerState({ iconSlug: slug, iconUrl: '', iconSource: 'auto' });
    }
  });
}

async function init() {
  await loadIconIndex();
  await loadSettings();
  await loadShortcuts();

  initIconPicker({
    onChange: (fields) => {
      pendingIconFields = fields;
    },
  });

  setOpenAddModalCallback(openAddModal);
  setOpenEditModalCallback(openEditModal);
  await applySettingsToDOM();
  renderGrid();

  bindSettingsUI({
    onOpenSettings: openSettingsModal,
    onCloseSettings: closeSettingsModal,
  });

  bindPresetsUI();

  bindGlobalEvents();
}

init();
