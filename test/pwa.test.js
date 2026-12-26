import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const url = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(url(path), 'utf8');
const FILES = JSON.parse(read('precache.json'));
const manifest = JSON.parse(read('manifest.webmanifest'));

const pngSize = (path) => {
  const png = readFileSync(url(path));
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
};

test('manifest is installable from a project subpath', () => {
  assert.ok(manifest.name && manifest.short_name);
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  for (const size of ['192x192', '512x512']) {
    assert.ok(manifest.icons.some((i) => i.sizes === size && i.purpose === 'any'), size);
  }
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'));
});

test('icons have their declared sizes', () => {
  for (const icon of manifest.icons) assert.equal(pngSize(icon.src), icon.sizes);
  assert.equal(pngSize('icons/apple-touch-icon.png'), '180x180');
});

test('everything the app loads is precached and exists', () => {
  const html = read('index.html');
  const linked = [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]);
  const imported = FILES.filter((f) => f.endsWith('.js')).flatMap((f) =>
    [...read(f).matchAll(/from '\.\/([^']+)'/g)].map((m) => `src/${m[1]}`));
  const needed = [...linked, ...imported, ...manifest.icons.map((i) => i.src), 'data/minimax.json'];
  for (const file of needed) assert.ok(FILES.includes(file), `${file} not precached`);
  for (const file of FILES) assert.ok(file === './' || existsSync(url(file)), `${file} missing`);
});
