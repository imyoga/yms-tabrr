import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { platform } from 'os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const releaseDir = path.join(root, 'release');

/** Extension files required at runtime (excludes dev-only files). */
const INCLUDE = [
  'manifest.json',
  'newtab.html',
  'assets',
  'css',
  'js',
  'icons',
];

function removeDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function copyItem(name) {
  const src = path.join(root, name);
  const dest = path.join(dist, name);

  if (!fs.existsSync(src)) {
    console.error(`Missing required file: ${name}`);
    process.exit(1);
  }

  fs.cpSync(src, dest, { recursive: true });
  console.log(`  ${name}`);
}

function createZip(sourceDir, zipPath) {
  if (fs.existsSync(zipPath)) {
    fs.unlinkSync(zipPath);
  }

  const absSource = path.resolve(sourceDir);
  const absZip = path.resolve(zipPath);

  if (platform() === 'win32') {
    execSync(
      `powershell -NoProfile -Command "Compress-Archive -Path '${absSource}\\*' -DestinationPath '${absZip}' -Force"`,
      { stdio: 'inherit' },
    );
    return;
  }

  execSync(`zip -r "${absZip}" .`, { cwd: absSource, stdio: 'inherit' });
}

const manifest = JSON.parse(
  fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'),
);
const zipName = `yms-tabrr-v${manifest.version}.zip`;
const zipPath = path.join(releaseDir, zipName);

console.log('Building extension...\n');

removeDir(dist);
fs.mkdirSync(dist, { recursive: true });

console.log('Copying files:');
for (const item of INCLUDE) {
  copyItem(item);
}

fs.mkdirSync(releaseDir, { recursive: true });

console.log('\nCreating zip...');
createZip(dist, zipPath);

const sizeKb = Math.round(fs.statSync(zipPath).size / 1024);
console.log(`\nDone: release/${zipName} (${sizeKb} KB)`);
console.log('Upload this zip to the Chrome Web Store developer dashboard.');
