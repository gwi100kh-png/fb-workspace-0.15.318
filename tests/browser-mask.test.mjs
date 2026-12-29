import assert from 'node:assert/strict';
import test from 'node:test';
import {browserMask} from '../src/fingerprint.mjs';
import {canvasWebglNoiseScript} from '../src/canvas-noise.mjs';
import {exportEntry,parseTransfer} from '../src/profile-transfer.mjs';

const id='12345678-1234-1234-1234-123456789abc';

test('a profile keeps one mask, and import on another Mac keeps the same canvas seed',()=>{
 const profile={id,name:'FB',geo:'PL',note:'',gender:'',group:''};
 const first=browserMask(profile);
 const again=browserMask({...profile,fingerprint:first,useFingerprint:true});
 assert.equal(again.userAgent,first.userAgent);
 assert.equal(again.noiseSeed,id);
 assert.equal(again.platform,'MacIntel');
 const script=canvasWebglNoiseScript(again.platform,again.noiseSeed);
 assert.equal(script,canvasWebglNoiseScript(again.platform,again.noiseSeed));
 assert.notEqual(script,canvasWebglNoiseScript(again.platform,'other-profile'));
 const exported=exportEntry({...profile,fingerprint:first,useFingerprint:true},[],()=>'');
 assert.equal(exported.profile.fingerprint.noiseSeed,id);
 assert.equal(exported.profile.useFingerprint,true);
 const pack=JSON.stringify({format:'fb-workspace-profiles',version:1,profiles:[{profile:exported.profile,cookies:[]}]});
 const imported=parseTransfer(pack,()=>'')[0].profile;
 assert.notEqual(imported.id,id);
 assert.equal(imported.fingerprint.userAgent,first.userAgent);
 assert.equal(imported.fingerprint.noiseSeed,id);
 assert.equal(canvasWebglNoiseScript(imported.fingerprint.platform,imported.fingerprint.noiseSeed),script);
});
