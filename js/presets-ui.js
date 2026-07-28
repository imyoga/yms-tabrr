import { PRESET_DEFINITIONS, enablePreset, disablePreset, isPresetEnabled } from './presets.js';
import { renderGrid } from './grid.js';
import { openModal, closeModal } from './modals.js';

const presetsModalEl = document.getElementById('presets-modal');
const presetsPanelEl = presetsModalEl?.querySelector('.modal-panel');
const presetsListEl = document.getElementById('presets-list');
const presetsErrorEl = document.getElementById('presets-error');

function setPresetsError(message) {
  if (!presetsErrorEl) {
    return;
  }

  if (!message) {
    presetsErrorEl.hidden = true;
    presetsErrorEl.textContent = '';
    return;
  }

  presetsErrorEl.hidden = false;
  presetsErrorEl.textContent = message;
}

function renderPresetsList() {
  if (!presetsListEl) {
    return;
  }

  presetsListEl.replaceChildren();

  Object.values(PRESET_DEFINITIONS).forEach((preset) => {
    const enabled = isPresetEnabled(preset.id);

    const row = document.createElement('div');
    row.className = 'toggle-field';

    const label = document.createElement('div');
    label.className = 'toggle-field-label';

    const title = document.createElement('span');
    title.className = 'toggle-field-title';
    title.textContent = preset.title;

    const desc = document.createElement('span');
    desc.className = 'toggle-field-desc';
    desc.textContent = preset.description;

    label.appendChild(title);
    label.appendChild(desc);

    const toggleLabel = document.createElement('label');
    toggleLabel.className = 'toggle-switch';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = enabled;
    input.setAttribute('aria-label', `Toggle ${preset.title}`);

    const slider = document.createElement('span');
    slider.className = 'toggle-slider';

    input.addEventListener('change', async () => {
      setPresetsError('');

      if (input.checked) {
        const result = await enablePreset(preset.id);
        if (!result.ok) {
          input.checked = false;
          if (result.error === 'no-slot') {
            setPresetsError('No empty grid cells. Remove a shortcut or expand the grid in settings.');
          }
          return;
        }
      } else {
        await disablePreset(preset.id);
      }

      renderGrid();
    });

    toggleLabel.appendChild(input);
    toggleLabel.appendChild(slider);

    row.appendChild(label);
    row.appendChild(toggleLabel);
    presetsListEl.appendChild(row);
  });
}

export function openPresetsModal() {
  setPresetsError('');
  renderPresetsList();
  openModal(presetsModalEl, presetsPanelEl);
}

export function closePresetsModal() {
  closeModal(presetsModalEl);
}

export function bindPresetsUI() {
  const presetsBtn = document.getElementById('presets-btn');

  presetsBtn?.addEventListener('click', openPresetsModal);

  presetsModalEl?.addEventListener('click', (event) => {
    const target = event.target;
    if (target instanceof Element && target.dataset.action === 'close-presets') {
      closePresetsModal();
    }
  });
}
