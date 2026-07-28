export function normalizeUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '';
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

export function getHostname(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function getFaviconUrl(url) {
  const hostname = getHostname(url);
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
}

export function getInitial(title) {
  const trimmed = title.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function isValidHexColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export function normalizeHexColor(value, fallback) {
  if (isValidHexColor(value)) {
    return value;
  }
  return fallback;
}

export function isValidUrl(rawUrl) {
  const url = normalizeUrl(rawUrl);
  if (!url) {
    return false;
  }

  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function bindColorInput(colorInput, hexInput, onUpdate) {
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

export function debounce(fn, delay) {
  let timerId = null;

  return (...args) => {
    if (timerId) {
      clearTimeout(timerId);
    }

    timerId = setTimeout(() => {
      timerId = null;
      fn(...args);
    }, delay);
  };
}
