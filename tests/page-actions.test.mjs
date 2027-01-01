import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {downloadFileName, uniqueDownloadPath, translateTextURL, translatePageURL, viewSourceURL, navigableURL, pageContextItems} from '../src/page-actions.mjs';

test('download names drop paths and control characters', () => {
  assert.equal(downloadFileName('../etc/passwd'), 'passwd');
  assert.equal(downloadFileName('a/b\\c?.zip'), 'c_.zip');
  assert.equal(downloadFileName(''), 'download');
  assert.equal(downloadFileName('...'), 'download');
});

test('unique download path avoids a file that is already there', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fbw-dl-'));
  writeFileSync(join(dir, 'info.zip'), 'x');
  assert.equal(uniqueDownloadPath(dir, 'info.zip'), join(dir, 'info (2).zip'));
  assert.equal(uniqueDownloadPath(dir, 'other.zip'), join(dir, 'other.zip'));
});

test('translate and source links stay on http pages', () => {
  assert.equal(translateTextURL('  hello  '), 'https://translate.google.com/?sl=auto&tl=ru&text=hello');
  assert.equal(translateTextURL('   '), '');
  assert.equal(translatePageURL('https://www.facebook.com/checkpoint/dyi/'), 'https://translate.google.com/translate?sl=auto&tl=ru&u=' + encodeURIComponent('https://www.facebook.com/checkpoint/dyi/'));
  assert.equal(translatePageURL('file:///etc/passwd'), '');
  assert.equal(viewSourceURL('https://www.facebook.com/'), 'view-source:https://www.facebook.com/');
  assert.equal(navigableURL('view-source:https://www.facebook.com/'), true);
  assert.equal(navigableURL('view-source:file:///etc/passwd'), false);
  assert.equal(navigableURL('javascript:alert(1)'), false);
});

test('right click always offers navigation and only the actions that fit', () => {
  const plain = pageContextItems({pageURL: 'https://www.facebook.com/', canBack: false, canForward: true});
  assert.deepEqual(plain.map(item => item.id), ['back', 'forward', 'reload', 'save-page', 'copy-page', 'translate-page', 'view-source', 'inspect']);
  assert.equal(plain[0].enabled, false);
  assert.equal(plain[1].enabled, true);
  const rich = pageContextItems({
    selectionText: ' Connor ',
    linkURL: 'https://www.facebook.com/photo',
    srcURL: 'https://www.facebook.com/a.jpg',
    mediaType: 'image',
    pageURL: 'https://www.facebook.com/',
    editFlags: {canCopy: true, canPaste: true, canSelectAll: true},
    canBack: true
  });
  assert.ok(rich.some(item => item.id === 'translate' && item.label === 'Перевести'));
  assert.ok(rich.some(item => item.id === 'open-link'));
  assert.ok(rich.some(item => item.id === 'save-image'));
  assert.equal(rich.some(item => item.id === 'cut'), false);
});

test('profile pages wire the menu and save downloads', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.match(main, /installProfileDownloads\(ses\)/);
  assert.match(main, /pageContextItems\(/);
  assert.match(main, /navigableURL\(url\)/);
  assert.doesNotMatch(main, /Открыть ссылку в новой вкладке',click:/);
});
