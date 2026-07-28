import { searchIcons, getBrandIconUrl } from './icons.js';

let pickerState = {
  selectedSlug: '',
  selectedIconUrl: '',
  iconSource: 'auto',
  onChange: null,
};

const els = {
  preview: () => document.getElementById('icon-picker-preview'),
  search: () => document.getElementById('icon-picker-search'),
  results: () => document.getElementById('icon-picker-results'),
  fileInput: () => document.getElementById('icon-picker-file'),
  resetBtn: () => document.getElementById('icon-picker-reset'),
  sourceLabel: () => document.getElementById('icon-picker-source'),
};

function updatePreview() {
  const preview = els.preview();
  if (!preview) {
    return;
  }

  preview.replaceChildren();

  if (pickerState.selectedIconUrl) {
    const img = document.createElement('img');
    img.src = pickerState.selectedIconUrl;
    img.alt = '';
    preview.appendChild(img);
  } else if (pickerState.selectedSlug) {
    const img = document.createElement('img');
    img.src = getBrandIconUrl(pickerState.selectedSlug);
    img.alt = '';
    preview.appendChild(img);
  } else {
    const placeholder = document.createElement('span');
    placeholder.className = 'icon-picker-placeholder';
    placeholder.textContent = '?';
    preview.appendChild(placeholder);
  }

  const sourceLabel = els.sourceLabel();
  if (sourceLabel) {
    if (pickerState.iconSource === 'custom') {
      sourceLabel.textContent = 'Custom image';
    } else if (pickerState.selectedSlug) {
      sourceLabel.textContent = `Brand: ${pickerState.selectedSlug}`;
    } else {
      sourceLabel.textContent = 'Auto (from name / URL)';
    }
  }
}

function notifyChange() {
  pickerState.onChange?.({
    iconSlug: pickerState.selectedSlug,
    iconUrl: pickerState.selectedIconUrl,
    iconSource: pickerState.iconSource,
  });
}

function renderResults(query) {
  const resultsEl = els.results();
  if (!resultsEl) {
    return;
  }

  resultsEl.replaceChildren();

  const matches = searchIcons(query);
  if (matches.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'icon-picker-empty';
    empty.textContent = query.trim() ? 'No icons found.' : 'Search brand icons by name (e.g. github, slack).';
    resultsEl.appendChild(empty);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'icon-picker-grid';

  matches.forEach(({ slug, title }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-picker-option';
    btn.title = `${title} (${slug})`;
    btn.setAttribute('aria-label', title);

    if (slug === pickerState.selectedSlug && pickerState.iconSource === 'slug') {
      btn.classList.add('is-selected');
    }

    const img = document.createElement('img');
    img.src = getBrandIconUrl(slug);
    img.alt = '';
    btn.appendChild(img);

    btn.addEventListener('click', () => {
      pickerState.selectedSlug = slug;
      pickerState.selectedIconUrl = '';
      pickerState.iconSource = 'slug';
      updatePreview();
      renderResults(els.search()?.value || '');
      notifyChange();
    });

    grid.appendChild(btn);
  });

  resultsEl.appendChild(grid);
}

export function initIconPicker({ onChange }) {
  pickerState.onChange = onChange;

  const searchEl = els.search();
  const fileInput = els.fileInput();
  const resetBtn = els.resetBtn();

  searchEl?.addEventListener('input', () => {
    renderResults(searchEl.value);
  });

  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) {
      return;
    }

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

    pickerState.selectedSlug = '';
    pickerState.selectedIconUrl = dataUrl;
    pickerState.iconSource = 'custom';
    updatePreview();
    notifyChange();
    fileInput.value = '';
  });

  resetBtn?.addEventListener('click', () => {
    pickerState.selectedSlug = '';
    pickerState.selectedIconUrl = '';
    pickerState.iconSource = 'auto';
    if (searchEl) {
      searchEl.value = '';
    }
    updatePreview();
    renderResults('');
    notifyChange();
  });

  renderResults('');
}

export function setIconPickerState({ iconSlug = '', iconUrl = '', iconSource = 'auto' } = {}) {
  pickerState.selectedSlug = iconSlug || '';
  pickerState.selectedIconUrl = iconUrl || '';
  pickerState.iconSource = iconUrl ? 'custom' : iconSlug ? 'slug' : iconSource;

  const searchEl = els.search();
  if (searchEl) {
    searchEl.value = '';
  }

  updatePreview();
  renderResults('');
}

export function getIconPickerState() {
  return {
    iconSlug: pickerState.selectedSlug,
    iconUrl: pickerState.selectedIconUrl,
    iconSource: pickerState.iconSource,
  };
}
