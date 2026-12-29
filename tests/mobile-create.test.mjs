import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {facebookHome} from '../src/facebook-view.mjs';
import {profileFields, MAX_PROFILES} from '../src/policy.mjs';
const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const compile=(code,names,values)=>new Function(...names,transformSync(code,{loader:'ts'}).code)(...values);
test('creation installs cookies before first mobile tab, for every account in a batch; default remains desktop',async()=>{
 const config={profiles:[]},tabs=new Map(),selectedTabs=new Map(),mobileTabs=new Set(),events=[];let next=0;
 const names=['config','profileFields','proxyPlan','MAX_PROFILES','creationWarnings','randomUUID','nextProfileOrder','emit','cookiesForNewProfile','session','rememberProxy','switchTo','tabs','selectedTabs','mobileTabs','facebookHome','save'];
 const values=[config,d=>profileFields({geo:'',note:'',gender:'',...d}),()=>({}),MAX_PROFILES,[],()=>String(++next),()=>next,()=>{},async()=>{events.push('cookies');return '';},{fromPartition:()=>({})},()=>{},id=>events.push(tabs.get(id)?.[0]?.mobile?'mobile':'desktop'),tabs,selectedTabs,mobileTabs,facebookHome,()=>events.push('save')];
 const part=source.slice(source.indexOf(" if(action==='create'){"),source.indexOf(" if(action==='add'){"));
 const run=compile('let deleting=false;return async function(action,text){'+part+'}',names,values);
 for(let i=0;i<2;i++)await run('create',JSON.stringify({name:'Mobile',useFingerprint:true,fingerprint:{preset:'old'},mobileOnCreate:true,cookiesText:'cookies'}));
 await run('create',JSON.stringify({name:'Desktop',cookiesText:'cookies'}));
 assert.deepEqual(events,['cookies','save','mobile','save','cookies','save','mobile','save','cookies','save','desktop','save']);assert.equal(mobileTabs.size,2);assert.equal(config.profiles.length,3);
 for(const list of tabs.values())assert.equal(list[0].url,'https://m.facebook.com/');
 for(const row of config.profiles){assert.equal(row.useFingerprint,true);assert.equal(typeof row.fingerprint.userAgent,'string');assert.ok(row.fingerprint.noiseSeed);}
 await run('create',JSON.stringify({name:'Password only',mobileOnCreate:true,login:'example',password:'example'}));assert.deepEqual(events.slice(-2),['mobile','save']);assert.equal(config.profiles.at(-1).login,'example');
});
test('safe start skips background preparation and automatic profile opening',()=>{
 assert.ok(source.includes("process.argv.includes('--safe-start')"));
 assert.ok(source.includes('if(config.active&&!safeStart)switchTo(config.active);else emit();'));
 assert.ok(!source.includes('for(const p of config.profiles)void prepareSession(p.id)'));
});
