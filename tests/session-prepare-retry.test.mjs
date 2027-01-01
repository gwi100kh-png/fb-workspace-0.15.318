import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {createWorkLimiter} from '../src/session-work.mjs';
import {clientHintHeaders} from '../src/fingerprint.mjs';

test('prepareSession retries a failed session and then applies the saved browser mask',async()=>{
 const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function prepareSession('),source.indexOf('async function changeProfile('));
 const ready=new Map(),blocked=new Set(),errors=new Map(),agents=[],policies=[],hooks=[];
 let attempts=0,permissions=0;
 const ses={
  webRequest:{
   onBeforeRequest(){},
   onBeforeSendHeaders(fn){hooks.push(fn);}
  },
  closeAllConnections:async()=>{},clearAuthCache:async()=>{},setProxy:async()=>{},
  setUserAgent(ua){agents.push(ua);},
  setWebRTCIPHandlingPolicy(policy){policies.push(policy);},
  registerPreloadScript(){throw Error('unexpected preload registration');}
 };
 const profile={id:'p',useFingerprint:true,fingerprint:{captured:true,preset:'captured-device',userAgent:'Mozilla/5.0 Test Mask',platform:'MacIntel',languages:['en-US','en'],timezone:'Europe/Warsaw',acceptLanguage:'en-US,en;q=0.9',secChUa:'"Chromium";v="131"',secChUaMobile:'?0',secChUaPlatform:'"macOS"',webglRenderer:'Apple M1'}};
 const scope={
  proxyReady:ready, session:{fromPartition:()=>ses}, blocked, tabs:new Map(), views:new Map(),
  isFacebookPost:()=>false, blockFastRequest:()=>false, config:{profiles:[profile]},
  farmWorkerBootstrap:null, sessionWork:createWorkLimiter(3),
  clearProfileResourceCache:async()=>{if(++attempts===1)throw Error('Transient failure');return [];},
  sessionKeeper:{start:async()=>{}}, socksBridges:{options:async()=>({})},
  installPermissions(){permissions++;}, networkErrors:errors,
  clientHintHeaders, activeMask:id=>{const item=configProfile(id);return item?.useFingerprint&&item.fingerprint?item.fingerprint:null;},
  isMobileContents:()=>false, IPHONE_UA:'iphone', installProfileDownloads(){},
  rememberNativeUserAgent:()=>'Mozilla/5.0 Native', maskHeaderSessions:new WeakSet()
 };
 function configProfile(id){return scope.config.profiles.find(p=>p.id===id);}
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
 assert.deepEqual(agents,['Mozilla/5.0 Test Mask']);
 assert.deepEqual(policies,['disable_non_proxied_udp']);
 assert.equal(hooks.length,1);
 assert.equal(profile.fingerprint.webglRenderer,'Apple M1');
 assert.equal(profile.useFingerprint,true);
 const headers={};
 hooks[0]({requestHeaders:headers,webContentsId:0},result=>{
  assert.equal(result.requestHeaders['User-Agent'],'Mozilla/5.0 Test Mask');
  assert.equal(result.requestHeaders['sec-ch-ua'],clientHintHeaders(profile.fingerprint)['sec-ch-ua']);
 });
});
