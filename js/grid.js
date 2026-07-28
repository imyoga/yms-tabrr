import { getSettings, getShortcuts, saveShortcuts, getGridSize } from './storage.js';
import { createShortcutIconElement } from './icons.js';
import {
  isPresetItem,
  disablePreset,
  formatClockTime,
  formatClockDate,
  startClockUpdates,
} from './presets.js';

let openAddModalCallback = null;
let openEditModalCallback = null;

let dragSourceIndex = null;
let suppressNextClick = false;
let currentDropTarget = null;

export function setOpenAddModalCallback(callback) {
  openAddModalCallback = callback;
}

export function setOpenEditModalCallback(callback) {
  openEditModalCallback = callback;
}

function isDragEnabled() {
  return getSettings().emptySlotHover;
}

function openShortcut(url) {
  chrome.tabs.create({ url });
}

function clearDropTargets() {
  document.querySelectorAll('.slot--drop-target').forEach((slot) => {
    slot.classList.remove('slot--drop-target');
  });
  currentDropTarget = null;
}

async function moveShortcut(fromIndex, toIndex) {
  if (fromIndex === toIndex) {
    return;
  }

  const shortcuts = getShortcuts();
  const item = shortcuts[fromIndex];

  if (!item) {
    return;
  }

  shortcuts[fromIndex] = shortcuts[toIndex] ?? null;
  shortcuts[toIndex] = item;

  await saveShortcuts();
  renderGrid();
}

function bindSlotDragDrop(slot, index) {
  if (!isDragEnabled()) {
    return;
  }

  if (slot.classList.contains('slot--filled')) {
    slot.draggable = true;
  }

  slot.addEventListener('dragstart', (event) => {
    if (!slot.classList.contains('slot--filled')) {
      event.preventDefault();
      return;
    }

    if (event.target instanceof Element && event.target.closest('.slot-edit, .slot-remove')) {
      event.preventDefault();
      return;
    }

    dragSourceIndex = index;
    slot.classList.add('slot--dragging');
    document.body.classList.add('is-dragging');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  });

  slot.addEventListener('dragend', () => {
    dragSourceIndex = null;
    slot.classList.remove('slot--dragging');
    document.body.classList.remove('is-dragging');
    clearDropTargets();
  });

  slot.addEventListener('dragover', (event) => {
    if (dragSourceIndex === null) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';

    if (index === dragSourceIndex) {
      slot.classList.remove('slot--drop-target');
      return;
    }

    if (currentDropTarget && currentDropTarget !== slot) {
      currentDropTarget.classList.remove('slot--drop-target');
    }

    slot.classList.add('slot--drop-target');
    currentDropTarget = slot;
  });

  slot.addEventListener('dragleave', (event) => {
    if (!(event.currentTarget instanceof Element)) {
      return;
    }

    const related = event.relatedTarget;
    if (related instanceof Node && event.currentTarget.contains(related)) {
      return;
    }

    event.currentTarget.classList.remove('slot--drop-target');
    if (currentDropTarget === event.currentTarget) {
      currentDropTarget = null;
    }
  });

  slot.addEventListener('drop', async (event) => {
    event.preventDefault();

    const fromIndex = dragSourceIndex;
    clearDropTargets();

    if (fromIndex === null || fromIndex === index) {
      return;
    }

    suppressNextClick = true;
    await moveShortcut(fromIndex, index);
  });
}

function bindFilledSlot(slot, shortcut, index) {
  if (!isPresetItem(shortcut)) {
    const openHandler = () => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      openShortcut(shortcut.url);
    };

    if (getSettings().clickBehavior === 'double') {
      slot.addEventListener('dblclick', openHandler);
    } else {
      slot.addEventListener('click', openHandler);
    }

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'slot-edit';
    editBtn.setAttribute('aria-label', `Edit ${shortcut.title}`);
    editBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`;

    editBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (openEditModalCallback) {
        openEditModalCallback(index);
      }
    });

    slot.appendChild(editBtn);
  }

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'slot-remove';
  removeBtn.setAttribute('aria-label', `Remove ${shortcut.title}`);
  removeBtn.textContent = '×';

  removeBtn.addEventListener('click', async (event) => {
    event.stopPropagation();

    if (isPresetItem(shortcut)) {
      await disablePreset(shortcut.preset);
    } else {
      const shortcuts = getShortcuts();
      shortcuts[index] = null;
      await saveShortcuts();
    }

    renderGrid();
  });

  slot.appendChild(removeBtn);
  bindSlotDragDrop(slot, index);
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
    if (getSettings().emptySlotHover && openAddModalCallback) {
      openAddModalCallback(index);
    }
  });

  bindSlotDragDrop(slot, index);

  return slot;
}

function createClockPresetContent(iconArea) {
  const now = new Date();

  const time = document.createElement('span');
  time.className = 'preset-clock-time';
  time.textContent = formatClockTime(now);

  const date = document.createElement('span');
  date.className = 'preset-clock-date';
  date.textContent = formatClockDate(now);

  iconArea.classList.add('preset-clock-display');
  iconArea.appendChild(time);
  iconArea.appendChild(date);
}

function createFilledSlot(shortcut, index) {
  const slot = document.createElement('button');
  slot.type = 'button';
  slot.className = 'slot slot--filled';
  slot.dataset.index = String(index);

  if (isPresetItem(shortcut)) {
    slot.classList.add('slot--preset', `slot--${shortcut.preset}`);
    slot.dataset.preset = shortcut.preset;
    slot.setAttribute('aria-label', shortcut.title);
  } else {
    slot.setAttribute('aria-label', `Open ${shortcut.title}`);
  }

  const box = document.createElement('div');
  box.className = 'slot-box';

  const iconArea = document.createElement('div');
  iconArea.className = 'slot-icon-area';

  if (isPresetItem(shortcut) && shortcut.preset === 'clock') {
    createClockPresetContent(iconArea);
  } else {
    const icon = createShortcutIconElement(shortcut);
    iconArea.appendChild(icon);
  }

  const label = document.createElement('span');
  label.className = 'slot-label';
  label.textContent = shortcut.title;

  box.appendChild(iconArea);
  box.appendChild(label);
  slot.appendChild(box);
  bindFilledSlot(slot, shortcut, index);

  return slot;
}

export function renderGrid() {
  const gridEl = document.getElementById('grid');
  const shortcuts = getShortcuts();
  const gridSize = getGridSize();
  let hasClock = false;

  gridEl.replaceChildren();

  for (let index = 0; index < gridSize; index += 1) {
    const shortcut = shortcuts[index];
    const slot = shortcut ? createFilledSlot(shortcut, index) : createEmptySlot(index);
    gridEl.appendChild(slot);

    if (isPresetItem(shortcut) && shortcut.preset === 'clock') {
      hasClock = true;
    }
  }

  if (hasClock) {
    startClockUpdates();
  }
}
