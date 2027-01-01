import assert from 'node:assert/strict';
import test from 'node:test';
import {captureDevice,deviceCopyScript} from '../src/fingerprint.mjs';
import {exportEntry,parseTransfer} from '../src/profile-transfer.mjs';

const id='12345678-1234-1234-1234-123456789abc';

test('export copies this computer and import keeps that copy without inventing noise',()=>{
 const probe={userAgent:'Mozilla/5.0 Real Mac',platform:'MacIntel',languages:['en-US','en'],timezone:'Europe/Warsaw',hardwareConcurrency:10,deviceMemory:16,screenWidth:1512,screenHeight:982,colorDepth:30,pixelRatio:2,webglVendor:'Google Inc. (Apple)',webglRenderer:'ANGLE (Apple, Apple M2)'};
 const device=captureDevice(probe);
 assert.equal(device.captured,true);
 assert.equal(device.userAgent,probe.userAgent);
 assert.equal(device.webglRenderer,probe.webglRenderer);
 assert.equal(device.timezone,'Europe/Warsaw');
 assert.equal(device.noiseSeed,undefined);
 const script=deviceCopyScript(device);
 assert.match(script,/Apple M2/);
 assert.doesNotMatch(script,/toDataURL|readPixels|OfflineAudioContext/);
 new Function(script);
 const profile={id,name:'FB',geo:'PL',note:'',gender:'',group:''};
 const before=structuredClone(profile);
 const exported=exportEntry(profile,[],()=>'',device);
 assert.deepEqual(profile,before);
 assert.equal(exported.profile.useFingerprint,true);
 assert.equal(exported.profile.fingerprint.webglRenderer,probe.webglRenderer);
 const plain=exportEntry(profile,[],()=>'');
 assert.equal(plain.profile.fingerprint,undefined);
 const pack=JSON.stringify({format:'fb-workspace-profiles',version:1,profiles:[{profile:exported.profile,cookies:[]}]});
 const imported=parseTransfer(pack,()=>'')[0].profile;
 assert.notEqual(imported.id,id);
 assert.equal(imported.fingerprint.userAgent,probe.userAgent);
 assert.equal(imported.fingerprint.webglRenderer,probe.webglRenderer);
 assert.equal(imported.fingerprint.screenWidth,1512);
 assert.equal(imported.useFingerprint,true);
 const oldMask={preset:'macos-chrome-131',userAgent:'Mozilla/5.0 Synthetic',platform:'MacIntel',languages:['en-US'],timezone:'UTC',noiseSeed:'seed'};
 const dropped=parseTransfer(JSON.stringify({format:'fb-workspace-profiles',version:1,profiles:[{profile:{id,name:'Old',fingerprint:oldMask,useFingerprint:true},cookies:[]}]}),()=>'')[0].profile;
 assert.equal(dropped.fingerprint,undefined);
 assert.equal(dropped.useFingerprint,undefined);
});
