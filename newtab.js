const GRID_SIZE = 10;
const STORAGE_KEY = 'shortcuts';

const gridEl = document.getElementById('grid');
const modalEl = document.getElementById('modal');
const addFormEl = document.getElementById('add-form');
const titleInputEl = document.getElementById('title-input');
const urlInputEl = document.getElementById('url-input');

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

function createEmptySlots() {
  return Array.from({ length: GRID_SIZE }, () => null);
}

function normalizeShortcuts(data) {
  const slots = createEmptySlots();

  if (!Array.isArray(data)) {
    return slots;
  }

  data.slice(0, GRID_SIZE).forEach((item, index) => {
    if (item && item.url && item.title) {
      slots[index] = {
        id: item.id || crypto.randomUUID(),
        title: item.title,
        url: normalizeUrl(item.url),
      };
    }
  });

  return slots;
}

async function loadShortcuts() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  shortcuts = normalizeShortcuts(result[STORAGE_KEY]);
}

async function saveShortcuts() {
  await chrome.storage.local.set({ [STORAGE_KEY]: shortcuts });
}

function openModal(slotIndex) {
  activeSlotIndex = slotIndex;
  titleInputEl.value = '';
  urlInputEl.value = '';
  modalEl.hidden = false;
  titleInputEl.focus();
}

function closeModal() {
  activeSlotIndex = null;
  modalEl.hidden = true;
  addFormEl.reset();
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

  slot.addEventListener('click', () => openModal(index));

  return slot;
}

function createFilledSlot(shortcut, index) {
  const slot = document.createElement('button');
  slot.type = 'button';
  slot.className = 'slot slot--filled';
  slot.dataset.index = String(index);
  slot.setAttribute('aria-label', `Open ${shortcut.title}`);

  const icon = document.createElement('img');
  icon.className = 'slot-icon';
  icon.src = getFaviconUrl(shortcut.url);
  icon.alt = '';
  icon.width = 40;
  icon.height = 40;

  const label = document.createElement('span');
  label.className = 'slot-label';
  label.textContent = shortcut.title;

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

  slot.addEventListener('click', () => {
    chrome.tabs.create({ url: shortcut.url });
  });

  slot.appendChild(icon);
  slot.appendChild(label);
  slot.appendChild(removeBtn);

  return slot;
}

function renderGrid() {
  gridEl.replaceChildren();

  shortcuts.forEach((shortcut, index) => {
    const slot = shortcut
      ? createFilledSlot(shortcut, index)
      : createEmptySlot(index);
    gridEl.appendChild(slot);
  });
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
  closeModal();
  renderGrid();
}

modalEl.addEventListener('click', (event) => {
  const target = event.target;

  if (target instanceof Element && target.dataset.action === 'cancel') {
    closeModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modalEl.hidden) {
    closeModal();
  }
});

addFormEl.addEventListener('submit', handleAddShortcut);

async function init() {
  await loadShortcuts();
  renderGrid();
}

init();
