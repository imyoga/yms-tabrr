import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getIconsData, getIconSlug } from 'simple-icons/sdk';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const siRoot = path.join(root, 'node_modules', 'simple-icons');
const outDir = path.join(root, 'assets', 'icons', 'brands');
const indexPath = path.join(root, 'assets', 'icons', 'icon-index.json');

const GENERIC_HOSTS = new Set([
  'github.com',
  'raw.githubusercontent.com',
  'gitlab.com',
  'bitbucket.org',
  'upload.wikimedia.org',
  'commons.wikimedia.org',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'www.w3.org',
  'w3.org',
]);

function normalizeDomain(hostname) {
  return hostname.toLowerCase().replace(/^www\./, '');
}

function addDomainMapping(domains, hostname, slug) {
  const normalized = normalizeDomain(hostname);
  if (!normalized || domains[normalized]) {
    return;
  }
  domains[normalized] = slug;
}

function shouldMapGenericHost(hostname, slug) {
  const normalized = normalizeDomain(hostname);
  const brandPart = normalized.split('.')[0];
  return slug === brandPart || normalized.startsWith(`${slug}.`);
}

function addDomainsFromSource(domains, source, slug) {
  try {
    const url = new URL(source);
    const hostname = normalizeDomain(url.hostname);

    if (GENERIC_HOSTS.has(hostname)) {
      if (shouldMapGenericHost(hostname, slug)) {
        addDomainMapping(domains, hostname, slug);
      }
      return;
    }

    const hostParts = hostname.split('.');
    if (hostParts.length === 2 && slug !== hostParts[0]) {
      return;
    }

    addDomainMapping(domains, hostname, slug);

    const parts = hostname.split('.');
    if (parts.length > 2) {
      const baseDomain = parts.slice(-2).join('.');
      if (GENERIC_HOSTS.has(baseDomain)) {
        return;
      }

      if (baseDomain.split('.')[0] === slug) {
        addDomainMapping(domains, baseDomain, slug);
      }
    }
  } catch {
    // Skip invalid source URLs.
  }
}

async function main() {
  const iconsSrcDir = path.join(siRoot, 'icons');
  const iconsData = await getIconsData(siRoot);

  fs.mkdirSync(outDir, { recursive: true });

  const icons = {};
  const domains = {};
  let copied = 0;

  for (const icon of iconsData) {
    const slug = getIconSlug(icon);
    const srcFile = path.join(iconsSrcDir, `${slug}.svg`);

    if (!fs.existsSync(srcFile)) {
      continue;
    }

    fs.copyFileSync(srcFile, path.join(outDir, `${slug}.svg`));
    copied += 1;

    icons[slug] = { title: icon.title, hex: icon.hex };
    addDomainsFromSource(domains, icon.source, slug);
  }

  const DOMAIN_OVERRIDES = {
    'google.com': 'google',
    'gmail.com': 'gmail',
    'drive.google.com': 'googledrive',
    'docs.google.com': 'googledocs',
    'sheets.google.com': 'googlesheets',
    'calendar.google.com': 'googlecalendar',
    'meet.google.com': 'googlemeet',
    'maps.google.com': 'googlemaps',
    'photos.google.com': 'googlephotos',
    'play.google.com': 'googleplay',
    'cloud.google.com': 'googlecloud',
    'news.google.com': 'googlenews',
    'fonts.google.com': 'googlefonts',
  };

  for (const [domain, slug] of Object.entries(DOMAIN_OVERRIDES)) {
    if (icons[slug]) {
      domains[domain] = slug;
    }
  }

  const index = {
    version: 1,
    count: copied,
    icons,
    domains,
  };

  fs.writeFileSync(indexPath, JSON.stringify(index));

  console.log(`Built ${index.count} brand icons → assets/icons/brands/`);
  console.log(`Domain mappings: ${Object.keys(domains).length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
