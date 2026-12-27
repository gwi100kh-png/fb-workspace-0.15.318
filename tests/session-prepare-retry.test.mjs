import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {createWorkLimiter} from '../src/session-work.mjs';

test('prepareSession retries a failed session and leaves browser headers and APIs alone',async()=>{
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function prepareSession('),source.indexOf('async function changeProfile('));
 const ready=new Map(),blocked=new Set(),errors=new Map(),unexpected=[];
 let attempts=0,permissions=0;
 const ses={
  webRequest:{
   onBeforeRequest(){},
   onBeforeSendHeaders(){unexpected.push('headers');}
  },
  closeAllConnections:async()=>{},clearAuthCache:async()=>{},setProxy:async()=>{},
  setUserAgent(){unexpected.push('UA');},
  setWebRTCIPHandlingPolicy(){unexpected.push('RTC');},
  registerPreloadScript(){unexpected.push('preload');}
 };
 const profile={id:'p',useFingerprint:true,fingerprint:{userAgent:'ignored-legacy-setting'}};
 const scope={
  proxyReady:ready, session:{fromPartition:()=>ses}, blocked, tabs:new Map(), views:new Map(),
  isFacebookPost:()=>false, blockFastRequest:()=>false, config:{profiles:[profile]},
  farmWorkerBootstrap:null, sessionWork:createWorkLimiter(3),
  clearProfileResourceCache:async()=>{if(++attempts===1)throw Error('Transient failure');return [];},
  sessionKeeper:{start:async()=>{}}, socksBridges:{options:async()=>({})},
  installPermissions(){permissions++;}, networkErrors:errors
 };
 const prepare=new Function(...Object.keys(scope),transformSync(code+';return prepareSession;',{loader:'ts'}).code)(...Object.values(scope));
 const first=prepare('p');
 assert.equal(prepare('p'),first);
 await assert.rejects(first);
 assert.equal(ready.has('p'),false);
 assert.equal(blocked.has('p'),true);
 await prepare('p');
 assert.equal(attempts,2);
 assert.equal(blocked.has('p'),false);
 assert.equal(errors.has('p'),false);
 await prepare('p');
 assert.equal(attempts,2);
 assert.equal(permissions,1);
 assert.deepEqual(unexpected,[]);
});
