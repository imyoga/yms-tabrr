import { loadSettings, loadShortcuts, getShortcuts, saveShortcuts } from './storage.js';
import { renderGrid, setOpenAddModalCallback } from './grid.js';
import { applySettingsToDOM, bindSettingsUI } from './settings-ui.js';
import { openModal, closeModal, isModalOpen } from './modals.js';
import { normalizeUrl, isValidUrl } from './utils.js';

let activeSlotIndex = null;

const addModalEl = document.getElementById('modal');
const addPanelEl = addModalEl.querySelector('.modal-panel');
const addFormEl = document.getElementById('add-form');
const titleInputEl = document.getElementById('title-input');
const urlInputEl = document.getElementById('url-input');
const urlErrorEl = document.getElementById('url-error');

const settingsModalEl = document.getElementById('settings-modal');
const settingsPanelEl = settingsModalEl.querySelector('.settings-panel');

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
  activeSlotIndex = slotIndex;
  titleInputEl.value = '';
  urlInputEl.value = '';
  clearUrlError();
  openModal(addModalEl, addPanelEl, titleInputEl);
}

function closeAddModal() {
  activeSlotIndex = null;
  clearUrlError();
  closeModal(addModalEl, () => {
    addFormEl.reset();
  });
}

function openSettingsModal() {
  openModal(settingsModalEl, settingsPanelEl);
}

function closeSettingsModal() {
  closeModal(settingsModalEl);
}

async function handleAddShortcut(event) {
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

  const url = normalizeUrl(rawUrl);
  const shortcuts = getShortcuts();

  shortcuts[activeSlotIndex] = {
    id: crypto.randomUUID(),
    title,
    url,
  };

  await saveShortcuts();
  closeAddModal();
  renderGrid();
}

function bindGlobalEvents() {
  addModalEl.addEventListener('click', (event) => {
    const target = event.target;
    if (target instanceof Element && target.dataset.action === 'cancel-add') {
      closeAddModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
      return;
    }

    if (isModalOpen(addModalEl)) {
      closeAddModal();
    } else if (isModalOpen(settingsModalEl)) {
      closeSettingsModal();
    }
  });

  addFormEl.addEventListener('submit', handleAddShortcut);

  urlInputEl.addEventListener('input', () => {
    if (!urlInputEl.classList.contains('is-invalid')) {
      return;
    }
    clearUrlError();
  });
}

async function init() {
  await loadSettings();
  await loadShortcuts();

  setOpenAddModalCallback(openAddModal);
  await applySettingsToDOM();
  renderGrid();

  bindSettingsUI({
    onOpenSettings: openSettingsModal,
    onCloseSettings: closeSettingsModal,
  });

  bindGlobalEvents();
}

init();
