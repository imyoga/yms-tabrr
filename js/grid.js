import { getSettings, getShortcuts, saveShortcuts, getGridSize } from './storage.js';
import { getFaviconUrl, getInitial } from './utils.js';

let openAddModalCallback = null;

export function setOpenAddModalCallback(callback) {
  openAddModalCallback = callback;
}

function openShortcut(url) {
  chrome.tabs.create({ url });
}

function createIconElement(shortcut) {
  const icon = document.createElement('img');
  icon.className = 'slot-icon';
  icon.src = getFaviconUrl(shortcut.url);
  icon.alt = '';

  icon.addEventListener('error', () => {
    const fallback = document.createElement('span');
    fallback.className = 'slot-icon-fallback';
    fallback.textContent = getInitial(shortcut.title);
    fallback.setAttribute('aria-hidden', 'true');
    icon.replaceWith(fallback);
  });

  return icon;
}

function bindFilledSlot(slot, shortcut, index) {
  const openHandler = () => openShortcut(shortcut.url);

  if (getSettings().clickBehavior === 'double') {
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
    const shortcuts = getShortcuts();
    shortcuts[index] = null;
    await saveShortcuts();
    renderGrid();
  });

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

  const icon = createIconElement(shortcut);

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
