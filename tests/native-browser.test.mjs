import assert from 'node:assert/strict';
import {test} from 'node:test';
import {EventEmitter} from 'node:events';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {transformSync} from 'esbuild';
import {MAX_PROFILES, addressURL, profileFields, validConfig, webURL, withoutBrowserOverrides} from '../src/policy.mjs';
import {facebookHome,facebookPage,facebookViewURL,restoredUserAgent} from '../src/facebook-view.mjs';
import {loadProfiles} from '../src/config-recovery.mjs';
import {configPrivacy} from '../src/config-privacy.mjs';
import {ConfigWriter} from '../src/config-writer.mjs';
import {initializeProfileOrder} from '../src/profile-order.mjs';
import {exportEntry,parseTransfer} from '../src/profile-transfer.mjs';
import {interfaceZoomFactor,pageViewBounds,pageZoomFactor} from '../src/page-zoom.mjs';

// Exercise the real Electron handlers with synthetic views and zero network activity.
const read=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const main=read('main.ts');
function section(start,stop){
 const a=main.indexOf(start),b=main.indexOf(stop,a+1);
 assert.ok(a>=0&&b>a,start);
 return main.slice(a,b);
}
function load(source,scope){
 const js=transformSync(source,{loader:'ts',target:'es2022'}).code;
 return new Function(...Object.keys(scope),js)(...Object.values(scope));
}
const noop=()=>{};
const id='12345678-1234-1234-1234-123456789abc';
const old={fingerprint:{preset:'previous',userAgent:'legacy value'},useFingerprint:true,
 fingerprintPreset:'previous',fingerprintTimezone:'old',fingerprintLanguages:['old'],fingerprintAcceptLanguage:'old'};
const savedMask={captured:true,preset:'captured-device',userAgent:'Mozilla/5.0 Saved Mask',platform:'MacIntel',languages:['pl-PL','pl','en'],timezone:'Europe/Warsaw',acceptLanguage:'pl-PL,pl;q=0.9,en;q=0.8',secChUa:'"Chromium";v="131"',secChUaMobile:'?0',secChUaPlatform:'"macOS"',webglVendor:'Google Inc. (Apple)',webglRenderer:'ANGLE (Apple, Apple M1)'};

test('upgrading keeps the installed app identity, profile location and release metadata',()=>{
 const pkg=JSON.parse(read('../package.json')),lock=JSON.parse(read('../package-lock.json'));
 assert.equal(pkg.name,'fb-workspace');
 assert.equal(pkg.productName,'FB Workspace');
 assert.equal(pkg.build.productName,pkg.productName);
 assert.equal(pkg.build.appId,'local.fbworkspace.desktop');
 assert.equal(lock.version,pkg.version);
 assert.equal(lock.packages[''].version,pkg.version);
 assert.match(main,/configPath=join\(app\.getPath\('userData'\),'profiles\.json'\)/);
 assert.doesNotMatch([main,read('ui.tsx'),read('index.html'),pkg.releaseNote].join('\n'),
  /FB-Workspace-Native-Test|Тест(?:овая версия)? без масок/i);
});

for(const protectedProfiles of [false,true])test(
 'first save and restart preserve existing profiles and tabs, protected='+protectedProfiles,async t=>{
 const directory=mkdtempSync(join(tmpdir(),'fbw-upgrade-'));
 t.after(()=>rmSync(directory,{recursive:true,force:true}));
 const path=join(directory,'profiles.json');
 const profiles=Array.from({length:MAX_PROFILES},(_,i)=>{
  const tab={id:randomUUID(),title:'Page '+i,url:'https://example.invalid/'+i,mobile:i%2===0};
  return {id:randomUUID(),name:'Profile '+i,creationOrder:i+1,group:'Group '+i%4,geo:'PL',
   note:'note '+i,color:'green',tabs:[tab],selectedTab:tab.id,...(i%2===0?old:{})};
 });
 const original={version:1,profiles,active:profiles.at(-1).id,savedProxies:[]};
 // Opaque in-memory references stand in for the OS keychain.
 const entries=new Map();
 const privacy=configPrivacy({
  isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=> 'test',
  encryptString(value){const key=randomUUID();entries.set(key,value);return Buffer.from(key);},
  decryptString(bytes){return entries.get(bytes.toString());}
 });
 if(protectedProfiles){
  original.protectedProfiles=true;
  original.profiles[0].login='synthetic-field';
 }
 writeFileSync(path,JSON.stringify(protectedProfiles?privacy.encode(original):original));
 const options={path,privacy,validate:validConfig,chooseAction:()=>assert.fail('unexpected reset or recovery')};
 const {config}=await loadProfiles(options);
 assert.deepEqual(config,original);
 const tabs=new Map(),selectedTabs=new Map();
 const snapshot=load(section('function configSnapshot()', 'function save()')+
  section('function migrateProxyNames()', 'function prepareSession(')+
  section('for(const p of config.profiles){if(p.tabs?.length)', 'if(!farmWorkerBootstrap){recoverFarm')+
  'initializeProfileOrder(config.profiles);migrateProxyNames();return configSnapshot;',
  {config,tabs,selectedTabs,webURL,initializeProfileOrder,randomUUID});
 const writer=new ConfigWriter(path,()=>protectedProfiles?privacy.encode(snapshot()):snapshot());
 assert.equal(writer.flush(),true);
 assert.equal(JSON.parse(readFileSync(path,'utf8')).version,protectedProfiles?2:1);
 const reloaded=await loadProfiles(options);
 assert.deepEqual(reloaded.config,original);
 for(const p of reloaded.config.profiles){
  assert.equal('fingerprintPreset' in withoutBrowserOverrides(p),false);
  assert.equal('fingerprintTimezone' in withoutBrowserOverrides(p),false);
 }
});

test('an exported device copy survives import and a normal edit does not invent a mask',()=>{
 const fields={name:'Test',geo:'PL',note:'retain',gender:'',group:''};
 const profile={id,...fields,fingerprint:savedMask,useFingerprint:true,fingerprintPreset:'previous',fingerprintTimezone:'old',fingerprintLanguages:['old'],fingerprintAcceptLanguage:'old'};
 const plain={id,...fields};
 const before=structuredClone(profile);
 assert.equal(validConfig({version:1,active:id,profiles:[profile]}),true);
 const edited=profileFields(profile);
 assert.equal(edited.name,'Test');
 assert.equal(edited.fingerprint,undefined);
 assert.equal('fingerprintPreset' in withoutBrowserOverrides(profile),false);
 assert.equal(withoutBrowserOverrides(profile).fingerprint.webglRenderer,savedMask.webglRenderer);
 const display=load(section('function profileForDisplay(', 'function state(')+';return profileForDisplay;',
  {config:{active:id},proxyChecks:new Map(),withoutBrowserOverrides});
 const exported=exportEntry(profile,[],noop);
 const plainExport=exportEntry(plain,[],noop);
 assert.equal(plainExport.profile.fingerprint,undefined);
 assert.equal(plainExport.profile.useFingerprint,undefined);
 const pack=JSON.stringify({format:'fb-workspace-profiles',version:1,profiles:[{profile:exported.profile,cookies:[]}]});
 const imported=parseTransfer(pack,noop)[0].profile;
 assert.notEqual(imported.id,id);
 assert.equal(imported.fingerprint.userAgent,savedMask.userAgent);
 assert.equal(imported.fingerprint.webglRenderer,savedMask.webglRenderer);
 assert.equal(imported.fingerprint.captured,true);
 assert.equal(imported.useFingerprint,true);
 assert.equal(display(profile).fingerprint.userAgent,savedMask.userAgent);
 assert.equal(exported.profile.geo,'PL');
 assert.equal(imported.note,'retain');
 assert.deepEqual(profile,before);
});

test('English is the default before Chromium starts, the three app windows remain Russian',()=>{
 const ready=main.indexOf('app.whenReady()');
 const before=main.slice(0,ready);
 assert.ok(ready>0);
 assert.match(before,/app\.commandLine\.appendSwitch\('lang','en-US'\)/);
 for(const name of ['index.html','studio.html','crm-login.html'])assert.match(read(name),/<html lang="ru">/);
 assert.match(read('ui.tsx'),/Мобильная версия Facebook/);
});

test('restored tabs load the right website after session setup and carry the same mask preload',async()=>{
 const session={},views=new Map(),mobileTabs=new Set(),scripts=[],loads=[],popups=new Map();
 let ready;
 const pending=new Promise(resolve=>{ready=resolve;});
 class View {
  constructor({webPreferences}){
   this.options=webPreferences;
   this.webContents=Object.assign(new EventEmitter(),{
    session, isDestroyed:()=>false, setZoomMode:noop, setUserAgent:noop,
    setWindowOpenHandler:fn=>{this.open=fn;},
    executeJavaScript:async script=>{scripts.push(script);},
    loadURL:async url=>{loads.push(url);}
   });
  }
 }
 const scope={facebookViewURL,config:{fast:false,profiles:[{id,fingerprint:savedMask,useFingerprint:true}]},session:{fromPartition:key=>{
  assert.equal(key,'persist:profile-'+id);
  return session;
 }},views,mobileTabs,popups,
  win:{contentView:{addChildView:noop}},WebContentsView:View,webURL,deleting:false,
  installPermissions:noop,studioRecording:null,emit:noop,layout:noop,prepareSession:()=>pending,
  applyPageMask:()=>{},noisePreloadPath:()=>'',
  applyMobileUserAgent:wc=>{wc.setUserAgent('iphone');},MOBILE_NAVIGATOR_SCRIPT:'iphone-navigator'};
 const open=load(section('function secure(', 'function newTab(')+
  section('function openTab(', 'function recoverCrashedTab(')+';return openTab;',scope);
 for(const mobile of [false,true])open(id,{id:String(mobile),mobile,url:'https://example.invalid/'+mobile});
 open(id,{id:'old-mobile',mobile:true,url:'https://www.facebook.com/groups/123/?x=1#item'});
 open(id,{id:'old-desktop',url:'https://www.facebook.com/groups/123/'});
 assert.deepEqual(loads,[]);
 assert.deepEqual([...mobileTabs],['true','old-mobile']);
 ready();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(loads,['https://example.invalid/false','https://example.invalid/true',
  'https://m.facebook.com/groups/123/?x=1#item','https://www.facebook.com/groups/123/']);
 for(const v of views.values()){
  v.webContents.emit('dom-ready');
  v.webContents.emit('dom-ready');
  const popup=v.open({url:'https://example.invalid/window',disposition:'new-window'});
  assert.equal(popup.action,'allow');
  for(const prefs of [v.options,popup.overrideBrowserWindowOptions.webPreferences]){
   assert.equal(prefs.session,session);
   assert.equal(prefs.sandbox,true);
   assert.equal(prefs.contextIsolation,true);
   assert.equal(prefs.nodeIntegration,false);
   assert.equal(prefs.webSecurity,true);
   assert.equal('preload' in prefs,false);
  }
  const child=new EventEmitter();
  child.webContents=new View({}).webContents;
  v.webContents.emit('did-create-window',child);
  child.webContents.emit('dom-ready');
 }
 assert.ok(scripts.every(s=>s==='iphone-navigator'));
 assert.ok(scripts.length>=2);
});

function phoneFixture(url=facebookHome(false),prepareSession=noop){
 const loads=[],errors=new Map(),tab={id:'a',url},mobileTabs=new Set();
 let active='a';
 const make=()=>({setBounds(b){this.bounds=b;},setVisible:noop,webContents:{
  setZoomFactor:noop,isDestroyed:()=>false,getURL:()=>tab.url,
  loadURL:async value=>{loads.push(value);tab.url=value;}
 }});
 const a=make(),b=make(),views=new Map([['a',a],['b',b]]);
 const scope={views,mobileTabs,config:{active:id,pageZoomMode:'normal'},crashedTabs:new Set(),
  webURL,facebookViewURL,facebookHome,addressURL,prepareSession,errors,current:()=>views.get(active)?.webContents,
  tabs:new Map([[id,[tab]]]),activeTab:()=>active,scheduleSave:noop,emit:noop,pageViewBounds,interfaceZoomFactor,pageZoomFactor,
  win:{isDestroyed:()=>false,getContentSize:()=>[1350,870],webContents:{getZoomFactor:()=>1}},
  chromeHeight:230,measureChrome:noop,measuredGeometry:'',geometryKey:()=>'',editorOpen:false,
  applyMobileUserAgent:()=>{}};
 const command=load(section('function layout()', 'function secure(')+
  section('const switchingView=', 'function selectTab(')+
  "return async function(action='mobile-toggle',text=''){"+
  section("if(action==='mobile-toggle')","const wc=current();if(!wc)")+"}",scope);
 return {command,loads,errors,a,b,tab,mobileTabs,switchTab:()=>{active='b';}};
}

test('leaving the phone view restores the desktop browser, never the iPhone that is already set',()=>{
 const iphone='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15';
 const chrome='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';
 assert.equal(restoredUserAgent('', chrome), chrome);
 assert.equal(restoredUserAgent(iphone, chrome), chrome);
 assert.equal(restoredUserAgent('Mozilla/5.0 Test Mask', iphone), 'Mozilla/5.0 Test Mask');
 assert.equal(restoredUserAgent('', iphone), '');
 assert.match(main,/restoredUserAgent\(/);
 assert.doesNotMatch(main,/desktop\|\|wc\.getUserAgent\(\)/);
});

test('phone button switches hosts in the current tab and preserves path, query and hash',async()=>{
 const path='/groups/123/?q=a%26b&n=2#item';
 const {a,b,tab,loads,command}=phoneFixture('https://www.facebook.com'+path);
 await command();
 assert.equal(tab.mobile,true);
 assert.deepEqual(a.bounds,{x:603,y:230,width:393,height:640});
 assert.equal(b.bounds.width,1100);
 await command();
 assert.equal(tab.mobile,false);
 assert.equal(a.bounds.width,1100);
 assert.deepEqual(loads,['https://m.facebook.com'+path,'https://www.facebook.com'+path]);
});

test('phone mode stays local to the tab, including Home, address bar and reload after a failure',async()=>{
 const {command,loads,errors}=phoneFixture('https://m.facebook.com/');
 await command();
 assert.deepEqual(loads,[]);
 await command('home');
 await command('navigate','https://facebook.com/watch/?v=123');
 errors.set('a','failed');
 await command('reload');
 await command();
 await command('home');
 assert.deepEqual(loads,['https://m.facebook.com/','https://m.facebook.com/watch/?v=123',
  'https://m.facebook.com/watch/?v=123','https://www.facebook.com/watch/?v=123','https://www.facebook.com/']);
});

test('unrelated sites and special Facebook hosts keep their page, only the width changes',async()=>{
 for(const url of ['https://example.invalid/document','https://facebook.com.example.invalid/path',
  'https://business.facebook.com/','https://accountscenter.facebook.com/','https://www.facebook.com:8443/path',
  'https://example@www.facebook.com/','http://www.facebook.com/','file:///tmp/test','invalid']){
  assert.equal(facebookPage(url),null);
  assert.equal(facebookViewURL(url,true),url);
  assert.equal(facebookViewURL(url,false),url);
 }
 const f=phoneFixture('https://example.invalid/document');
 await f.command();assert.equal(f.a.bounds.width,393);
 await f.command();assert.equal(f.a.bounds.width,1100);
 assert.deepEqual(f.loads,[]);
});

test('pending clicks do not switch a different tab or cause duplicate loads',async()=>{
 let start;
 const ready=new Promise(resolve=>{start=resolve;});
 const f=phoneFixture(facebookHome(false),()=>ready);
 const pending=f.command();
 f.switchTab();start();await pending;
 assert.deepEqual(f.loads,[]);assert.equal(f.mobileTabs.size,0);
 const other=phoneFixture();
 await Promise.all([other.command(),other.command()]);
 assert.deepEqual(other.loads,[facebookHome(true)]);
});

test('failed or redirected switch restores the desktop button and does not retry',async()=>{
 for(const failure of [false,true]){
  const f=phoneFixture();
  f.a.webContents.loadURL=async value=>{f.loads.push(value);if(failure)throw Error('offline');};
  await f.command();
  assert.equal(f.tab.mobile,false);
  assert.equal(f.mobileTabs.size,0);
  assert.equal(f.a.bounds.width,1100);
  assert.match(f.errors.get('a'),/Facebook/);
  assert.deepEqual(f.loads,[facebookHome(true)]);
 }
});

test('only an imported device copy is replayed, with no invented canvas mask',()=>{
 assert.match(main,/activeMask/);
 assert.match(main,/mask-toggle/);
 assert.match(main,/chosenMask/);
 assert.doesNotMatch(main,/for \(const p of config\.profiles\)\{p\.fingerprint=browserMask/);
 assert.doesNotMatch(main,/userAgentFallback|enableDeviceEmulation|injectIphone/);
 assert.doesNotMatch(read('ui.tsx'),/fpPreset|Маска браузера/i);
});
