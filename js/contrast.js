const LIGHT_THEME = {
  uiFg: '#1a1f2e',
  uiFgMuted: '#4a5568',
  slotHover: 'rgba(26, 31, 46, 0.14)',
  slotOutline: 'rgba(26, 31, 46, 0.32)',
  fabBg: 'rgba(26, 31, 46, 0.2)',
  fabBgHover: 'rgba(26, 31, 46, 0.32)',
  fabBorder: 'rgba(26, 31, 46, 0.18)',
  fabRing: '#2d5a8e',
  removeBg: 'rgba(26, 31, 46, 0.78)',
  shortcutBorderColor: 'rgba(26, 31, 46, 0.22)',
  shortcutFontColor: '#1a1f2e',
};

const DARK_THEME = {
  uiFg: '#f4f7fb',
  uiFgMuted: 'rgba(244, 247, 251, 0.78)',
  slotHover: 'rgba(255, 255, 255, 0.14)',
  slotOutline: 'rgba(255, 255, 255, 0.36)',
  fabBg: 'rgba(255, 255, 255, 0.2)',
  fabBgHover: 'rgba(255, 255, 255, 0.32)',
  fabBorder: 'rgba(255, 255, 255, 0.22)',
  fabRing: '#8cb4e8',
  removeBg: 'rgba(0, 0, 0, 0.62)',
  shortcutBorderColor: 'rgba(255, 255, 255, 0.28)',
  shortcutFontColor: '#f4f7fb',
};

let activeTheme = LIGHT_THEME;

function hexToRgb(hex) {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) {
    return null;
  }

  const value = Number.parseInt(normalized, 16);
  if (Number.isNaN(value)) {
    return null;
  }

  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function linearize(channel) {
  const normalized = channel / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function getRelativeLuminance(r, g, b) {
  return (
    0.2126 * linearize(r) +
    0.7152 * linearize(g) +
    0.0722 * linearize(b)
  );
}

export function getLuminanceFromHex(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return 0.5;
  }

  return getRelativeLuminance(rgb.r, rgb.g, rgb.b);
}

function sampleImageLuminance(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();

    img.onload = () => {
      const size = 40;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        resolve(0.5);
        return;
      }

      ctx.drawImage(img, 0, 0, size, size);
      const { data } = ctx.getImageData(0, 0, size, size);

      let weightedTotal = 0;
      let weightSum = 0;

      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const index = (y * size + x) * 4;
          const alpha = data[index + 3] / 255;
          if (alpha < 0.05) {
            continue;
          }

          const luminance = getRelativeLuminance(
            data[index],
            data[index + 1],
            data[index + 2]
          );

          const cornerWeight = ((x + y) / (2 * (size - 1))) * 0.35 + 0.65;
          const weight = alpha * cornerWeight;

          weightedTotal += luminance * weight;
          weightSum += weight;
        }
      }

      resolve(weightSum > 0 ? weightedTotal / weightSum : 0.5);
    };

    img.onerror = () => resolve(0.5);
    img.src = dataUrl;
  });
}

function applyTheme(theme, isLight) {
  activeTheme = theme;
  const root = document.documentElement;

  root.style.setProperty('--ui-fg', theme.uiFg);
  root.style.setProperty('--ui-fg-muted', theme.uiFgMuted);
  root.style.setProperty('--slot-hover', theme.slotHover);
  root.style.setProperty('--slot-outline', theme.slotOutline);
  root.style.setProperty('--fab-bg', theme.fabBg);
  root.style.setProperty('--fab-bg-hover', theme.fabBgHover);
  root.style.setProperty('--fab-border', theme.fabBorder);
  root.style.setProperty('--fab-ring', theme.fabRing);
  root.style.setProperty('--remove-bg', theme.removeBg);

  document.body.classList.toggle('ui-on-light', isLight);
  document.body.classList.toggle('ui-on-dark', !isLight);
}

export function applyShortcutColors({
  shortcutAutoColors,
  shortcutBorderColor,
  shortcutFontColor,
}) {
  const root = document.documentElement;

  if (shortcutAutoColors !== false) {
    root.style.setProperty('--shortcut-border-color', activeTheme.shortcutBorderColor);
    root.style.setProperty('--shortcut-font-color', activeTheme.shortcutFontColor);
    root.style.setProperty('--shortcut-icon-color', activeTheme.shortcutFontColor);
    return;
  }

  root.style.setProperty('--shortcut-border-color', shortcutBorderColor);
  root.style.setProperty('--shortcut-font-color', shortcutFontColor);
  root.style.setProperty('--shortcut-icon-color', shortcutFontColor);
}

export async function updateUiContrast({
  bgColor,
  bgImage,
  shortcutAutoColors,
  shortcutBorderColor,
  shortcutFontColor,
}) {
  let luminance = getLuminanceFromHex(bgColor);

  if (bgImage) {
    const imageLuminance = await sampleImageLuminance(bgImage);
    luminance = imageLuminance * 0.75 + luminance * 0.25;
  }

  const isLight = luminance > 0.45;
  applyTheme(isLight ? LIGHT_THEME : DARK_THEME, isLight);

  applyShortcutColors({
    shortcutAutoColors,
    shortcutBorderColor,
    shortcutFontColor,
  });
}
