import { getHostname, getInitial } from './utils.js';

const ICON_INDEX_URL = 'assets/icons/icon-index.json';
const BRAND_ICON_BASE = 'assets/icons/brands';

let iconIndex = null;
let indexPromise = null;

export async function loadIconIndex() {
  if (iconIndex) {
    return iconIndex;
  }

  if (!indexPromise) {
    indexPromise = fetch(chrome.runtime.getURL(ICON_INDEX_URL))
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load icon index (${response.status})`);
        }
        return response.json();
      })
      .then((data) => {
        iconIndex = data;
        return data;
      })
      .catch(() => {
        iconIndex = { icons: {}, domains: {} };
        return iconIndex;
      });
  }

  return indexPromise;
}

export function getIconIndex() {
  return iconIndex;
}

function normalizeDomain(hostname) {
  return hostname.toLowerCase().replace(/^www\./, '');
}

function guessSlugFromTitle(title, icons) {
  if (!title || !icons) {
    return null;
  }

  const normalized = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (!normalized) {
    return null;
  }

  if (icons[normalized]) {
    return normalized;
  }

  const match = Object.entries(icons).find(([, meta]) => {
    const iconTitle = meta.title.toLowerCase().replace(/[^a-z0-9]+/g, '');
    return iconTitle === normalized;
  });

  return match ? match[0] : null;
}

export function resolveSlug(shortcut, index = iconIndex) {
  if (!index) {
    return null;
  }

  if (shortcut.iconSlug && index.icons[shortcut.iconSlug]) {
    return shortcut.iconSlug;
  }

  const hostname = normalizeDomain(getHostname(shortcut.url));
  if (hostname && index.domains[hostname]) {
    return index.domains[hostname];
  }

  const parts = hostname.split('.');
  if (parts.length > 2) {
    const baseDomain = parts.slice(-2).join('.');
    if (index.domains[baseDomain]) {
      return index.domains[baseDomain];
    }
  }

  return guessSlugFromTitle(shortcut.title, index.icons);
}

export function getBrandIconUrl(slug) {
  if (!slug) {
    return null;
  }
  return chrome.runtime.getURL(`${BRAND_ICON_BASE}/${slug}.svg`);
}

export function getShortcutIconUrl(shortcut) {
  if (shortcut.iconUrl) {
    return shortcut.iconUrl;
  }

  const slug = shortcut.iconSlug || resolveSlug(shortcut);
  return getBrandIconUrl(slug);
}

export function createBrandIconElement(iconUrl, className = 'slot-icon') {
  const icon = document.createElement('span');
  icon.className = `${className} slot-icon--brand`;
  icon.style.setProperty('--icon-mask', `url("${iconUrl}")`);
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

export function createShortcutIconElement(shortcut) {
  if (shortcut.iconUrl) {
    const icon = document.createElement('img');
    icon.className = 'slot-icon slot-icon--custom';
    icon.src = shortcut.iconUrl;
    icon.alt = '';

    icon.addEventListener('error', () => {
      icon.replaceWith(createFallbackIcon(shortcut.title));
    });

    return icon;
  }

  const slug = shortcut.iconSlug || resolveSlug(shortcut);
  const brandUrl = getBrandIconUrl(slug);

  if (!brandUrl) {
    return createFallbackIcon(shortcut.title);
  }

  const icon = createBrandIconElement(brandUrl);
  return icon;
}

export function createFallbackIcon(title) {
  const fallback = document.createElement('span');
  fallback.className = 'slot-icon-fallback';
  fallback.textContent = getInitial(title);
  fallback.setAttribute('aria-hidden', 'true');
  return fallback;
}

export function searchIcons(query, limit = 48) {
  if (!iconIndex || !query.trim()) {
    return [];
  }

  const needle = query.trim().toLowerCase();
  const results = [];

  for (const [slug, meta] of Object.entries(iconIndex.icons)) {
    const title = meta.title.toLowerCase();
    if (slug.includes(needle) || title.includes(needle)) {
      results.push({ slug, title: meta.title, hex: meta.hex });
      if (results.length >= limit) {
        break;
      }
    }
  }

  return results;
}

export function autoResolveIconFields(shortcut) {
  const slug = resolveSlug(shortcut);
  return {
    ...shortcut,
    iconSlug: slug || '',
    iconUrl: '',
    iconSource: 'auto',
  };
}
