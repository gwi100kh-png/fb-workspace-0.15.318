import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {facebookHome} from '../src/facebook-view.mjs';
import {chosenMask} from '../src/fingerprint.mjs';
import {profileFields, MAX_PROFILES} from '../src/policy.mjs';
const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const compile=(code,names,values)=>new Function(...names,transformSync(code,{loader:'ts'}).code)(...values);
test('creation installs cookies before first mobile tab, for every account in a batch; default remains desktop',async()=>{
 const config={profiles:[]},tabs=new Map(),selectedTabs=new Map(),mobileTabs=new Set(),events=[];let next=0;
 const names=['config','profileFields','proxyPlan','MAX_PROFILES','creationWarnings','randomUUID','nextProfileOrder','emit','cookiesForNewProfile','session','rememberProxy','switchTo','tabs','selectedTabs','mobileTabs','facebookHome','save','chosenMask'];
 const values=[config,d=>profileFields({geo:'',note:'',gender:'',...d}),()=>({}),MAX_PROFILES,[],()=>String(++next),()=>next,()=>{},async()=>{events.push('cookies');return '';},{fromPartition:()=>({})},()=>{},id=>events.push(tabs.get(id)?.[0]?.mobile?'mobile':'desktop'),tabs,selectedTabs,mobileTabs,facebookHome,()=>events.push('save'),chosenMask];
 const part=source.slice(source.indexOf(" if(action==='create'){"),source.indexOf(" if(action==='add'){"));
 const run=compile('let deleting=false;return async function(action,text){'+part+'}',names,values);
 for(let i=0;i<2;i++)await run('create',JSON.stringify({name:'Mobile',useFingerprint:true,fingerprint:{preset:'old'},mobileOnCreate:true,cookiesText:'cookies'}));
 await run('create',JSON.stringify({name:'Desktop',cookiesText:'cookies'}));
 assert.deepEqual(events,['cookies','save','mobile','save','cookies','save','mobile','save','cookies','save','desktop','save']);assert.equal(mobileTabs.size,2);assert.equal(config.profiles.length,3);
 for(const list of tabs.values())assert.equal(list[0].url,'https://m.facebook.com/');
 for(const row of config.profiles){assert.equal(row.useFingerprint,undefined);assert.equal(row.fingerprint,undefined);}
 await run('create',JSON.stringify({name:'Password only',mobileOnCreate:true,login:'example',password:'example'}));assert.deepEqual(events.slice(-2),['mobile','save']);assert.equal(config.profiles.at(-1).login,'example');
 await run('create',JSON.stringify({name:'Masked',maskOnCreate:true,cookiesText:'cookies'}));
 await run('create',JSON.stringify({name:'Masked 2',maskOnCreate:true,cookiesText:'cookies'}));
 const masks=config.profiles.filter(p=>p.name.startsWith('Masked'));
 assert.equal(masks.length,2);
 assert.equal(masks[0].useFingerprint,true);
 assert.equal(masks[0].fingerprint.chosen,true);
 assert.notEqual(masks[0].fingerprint.noiseSeed,masks[1].fingerprint.noiseSeed);
 const again=chosenMask(masks[0]);
 assert.equal(again.noiseSeed,masks[0].fingerprint.noiseSeed);
 assert.equal(again.userAgent,masks[0].fingerprint.userAgent);
});
test('safe start skips background preparation and automatic profile opening',()=>{
 assert.ok(source.includes("process.argv.includes('--safe-start')"));
 assert.ok(source.includes('if(config.active&&!safeStart)switchTo(config.active);else emit();'));
 assert.ok(!source.includes('for(const p of config.profiles)void prepareSession(p.id)'));
});
