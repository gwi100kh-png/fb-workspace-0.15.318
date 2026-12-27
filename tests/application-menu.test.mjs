import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {compileFunction} from 'node:vm';
import {buildSync} from 'esbuild';

// Load the real menu module with a stand-in for Electron, without starting the app.
const {outputFiles} = buildSync({
  entryPoints: [fileURLToPath(new URL('../src/application-menu.ts', import.meta.url))],
  bundle: true, platform: 'node', format: 'cjs', external: ['electron'], write: false
});
const load = compileFunction(outputFiles[0].text, ['module', 'require']);

function fixture(showProfileProtection = true) {
  const calls = [];
  const result = {calls};
  const module = {exports: {}};
  load(module, name => {
    assert.equal(name, 'electron');
    return {
      app: {setAboutPanelOptions: options => { result.about = options; }},
      dialog: {showMessageBox: options => { result.message = options; }},
      Menu: {buildFromTemplate: items => items, setApplicationMenu: menu => { result.menu = menu; }}
    };
  });
  module.exports.installApplicationMenu({
    version: '1.2.3', releaseDate: '2026-01-02', releaseNote: 'Test release'
  }, {
    showProfileProtection,
    changeProtection: () => calls.push('protection'),
    newTab: () => calls.push('new'),
    restoreTab: () => calls.push('restore'),
    closeTab: () => calls.push('close'),
    nextTab: () => calls.push('next'),
    switchProfile: index => calls.push(index)
  });
  return result;
}

test('About panel and dialog share the current release and history', () => {
  const f = fixture();
  f.menu[0].submenu[0].click();
  assert.equal(f.about.applicationVersion, '1.2.3');
  assert.equal(f.about.version, '2026-01-02');
  assert.equal(f.message.message, 'FB Workspace 1.2.3');
  const [current, previous] = f.about.copyright.split('\n');
  assert.equal(current, '1.2.3 · 2026-01-02 — Test release');
  assert.ok(previous);
  assert.equal(f.message.detail, 'Дата сборки: 2026-01-02\n\n' + f.about.copyright);
});

test('profile protection is visible only in the main menu', () => {
  const f = fixture();
  assert.equal(f.menu[0].submenu[1].visible, true);
  assert.equal(fixture(false).menu[0].submenu[1].visible, false);
  f.menu[0].submenu[1].click();
  assert.deepEqual(f.calls, ['protection']);
});

test('keyboard shortcuts dispatch tab commands and zero-based profile indices', () => {
  const {menu, calls} = fixture();
  const tabs = menu[2].submenu;
  const profiles = menu[3].submenu;
  assert.deepEqual(tabs.map(item => item.accelerator),
    ['CmdOrCtrl+T', 'CmdOrCtrl+Shift+T', 'CmdOrCtrl+W', 'Ctrl+Tab']);
  assert.equal(profiles.length, 9);
  assert.deepEqual(calls, []);
  for (const item of tabs) item.click();
  profiles.forEach((item, index) => {
    assert.equal(item.accelerator, 'CmdOrCtrl+' + (index + 1));
    item.click();
  });
  assert.deepEqual(calls, ['new', 'restore', 'close', 'next', 0, 1, 2, 3, 4, 5, 6, 7, 8]);
});
