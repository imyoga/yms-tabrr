const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let lastFocusedElement = null;
let focusTrapHandler = null;

function getFocusableElements(container) {
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

function trapFocus(modalEl, panelEl) {
  focusTrapHandler = (event) => {
    if (event.key !== 'Tab' || modalEl.hidden) {
      return;
    }

    const focusable = getFocusableElements(panelEl);
    if (focusable.length === 0) {
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  document.addEventListener('keydown', focusTrapHandler);
}

function releaseFocusTrap() {
  if (focusTrapHandler) {
    document.removeEventListener('keydown', focusTrapHandler);
    focusTrapHandler = null;
  }
}

function animateOpen(modalEl) {
  modalEl.classList.remove('is-closing');
  modalEl.classList.add('is-opening');
  window.setTimeout(() => {
    modalEl.classList.remove('is-opening');
  }, 200);
}

function animateClose(modalEl, onComplete) {
  modalEl.classList.remove('is-opening');
  modalEl.classList.add('is-closing');

  window.setTimeout(() => {
    modalEl.classList.remove('is-closing');
    modalEl.hidden = true;
    onComplete?.();
  }, 200);
}

export function openModal(modalEl, panelEl, focusTarget) {
  lastFocusedElement = document.activeElement;
  modalEl.hidden = false;
  animateOpen(modalEl);
  trapFocus(modalEl, panelEl);

  const target = focusTarget || getFocusableElements(panelEl)[0];
  if (target) {
    target.focus();
  }
}

export function closeModal(modalEl, onAfterClose) {
  if (modalEl.hidden || modalEl.classList.contains('is-closing')) {
    return;
  }

  releaseFocusTrap();

  animateClose(modalEl, () => {
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
    onAfterClose?.();
  });
}

export function isModalOpen(modalEl) {
  return !modalEl.hidden;
}
