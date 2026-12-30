import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, serve, stampGame } from 'web-game-kit';

test('offline, the game is the last version that was played online', async (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'tictactoe-'));
  t.after(() => rmSync(folder, { recursive: true }));
  cpSync(fileURLToPath(new URL('../', import.meta.url)), folder, {
    recursive: true, filter: (path) => !/\/(node_modules|\.git)$/.test(path),
  });
  const root = pathToFileURL(`${folder}/`);
  const [browser, site] = await Promise.all([launch(), serve(root)]);
  t.after(() => { site.close(); return browser.close(); });
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(site.url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.reload();
  await page.locator('#start').waitFor();

  const app = join(folder, 'src/app.js');
  writeFileSync(app, readFileSync(app, 'utf8').replace('You win!', 'Newer version'));
  writeFileSync(app, `${readFileSync(app, 'utf8')}\ndocument.title = RESULTS.win;\n`);
  stampGame(root);
  await page.reload();
  await page.waitForFunction(() => document.title === 'Newer version');

  site.close();
  await page.reload();
  await page.waitForFunction(() => document.title === 'Newer version');
  const copies = await page.evaluate(async () => {
    const keys = await (await caches.open('tictactoe')).keys();
    return keys.filter(({ url }) => url.includes('app.js')).length;
  });
  assert.equal(copies, 1, 'old versions are not kept');
});
