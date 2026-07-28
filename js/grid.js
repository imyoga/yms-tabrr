import { getSettings, getShortcuts, saveShortcuts, getGridSize } from './storage.js';
import { createShortcutIconElement } from './icons.js';

let openAddModalCallback = null;
let openEditModalCallback = null;

export function setOpenAddModalCallback(callback) {
  openAddModalCallback = callback;
}

export function setOpenEditModalCallback(callback) {
  openEditModalCallback = callback;
}

function openShortcut(url) {
  chrome.tabs.create({ url });
}

function bindFilledSlot(slot, shortcut, index) {
  const openHandler = () => openShortcut(shortcut.url);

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

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'slot-remove';
  removeBtn.setAttribute('aria-label', `Remove ${shortcut.title}`);
  removeBtn.textContent = '×';

  removeBtn.addEventListener('click', async (event) => {
    event.stopPropagation();
    const shortcuts = getShortcuts();
    shortcuts[index] = null;
    await saveShortcuts();
    renderGrid();
  });

  slot.appendChild(editBtn);
  slot.appendChild(removeBtn);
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

  return slot;
}

function createFilledSlot(shortcut, index) {
  const slot = document.createElement('button');
  slot.type = 'button';
  slot.className = 'slot slot--filled';
  slot.dataset.index = String(index);
  slot.setAttribute('aria-label', `Open ${shortcut.title}`);

  const box = document.createElement('div');
  box.className = 'slot-box';

  const icon = createShortcutIconElement(shortcut);

  const label = document.createElement('span');
  label.className = 'slot-label';
  label.textContent = shortcut.title;

  box.appendChild(icon);
  box.appendChild(label);
  slot.appendChild(box);
  bindFilledSlot(slot, shortcut, index);

  return slot;
}

export function renderGrid() {
  const gridEl = document.getElementById('grid');
  const shortcuts = getShortcuts();
  const gridSize = getGridSize();

  gridEl.replaceChildren();

  for (let index = 0; index < gridSize; index += 1) {
    const shortcut = shortcuts[index];
    const slot = shortcut ? createFilledSlot(shortcut, index) : createEmptySlot(index);
    gridEl.appendChild(slot);
  }
}
