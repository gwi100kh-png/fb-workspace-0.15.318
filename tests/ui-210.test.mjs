import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ui=readFileSync(new URL('../src/ui.tsx',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/ui.css',import.meta.url),'utf8');
test('cache report is a removable 10-second floating toast',()=>{
 assert.match(ui,/cache-cleanup-toast/);assert.match(ui,/setTimeout\(\(\)=>setCacheToast\(''\),10000\)/);
 assert.doesNotMatch(ui,/<div className="cache-cleanup-status"/);
 assert.match(css,/\.cache-cleanup-toast\{/);
});
test('sleep selector removed; startup sleep forced to five minutes',()=>{
 assert.doesNotMatch(ui,/className="sleep-row"/);
 assert.match(main,/config=\{\.\.\.loaded\.config,sleepEnabled:true,sleepMinutes:5\}/);
 assert.equal((main.match(/5\*60_000/g)||[]).length,2);
});
test('work status, installed version and undo share the compact footer row',()=>{
 const start=ui.indexOf('className="sidebar-bottom-line"');
 assert.ok(start>=0);
 const footer=ui.slice(start,ui.indexOf('</aside>',start));
 const row=footer.slice(footer.indexOf('className="work-time-label"')).split('</div>')[0];
 assert.match(row,/work-time-label.*build-update-link.*s\?\.version.*undo-bottom/s);
 assert.doesNotMatch(row,/buildDate/);
 assert.match(css,/\.sidebar-bottom-line\{[^}]*display:flex[^}]*flex-wrap:nowrap/);
 assert.match(footer,/Установлена версия \{s\?\.version/);
 assert.match(footer,/Что нового/);
 assert.match(footer,/Скачать для Intel/);
 assert.match(footer,/Скачать для M-чипа/);
});
