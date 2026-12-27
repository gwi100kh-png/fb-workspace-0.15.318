import assert from 'node:assert/strict';
import {test} from 'node:test';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {profileFields, validConfig, webURL, withoutBrowserOverrides} from '../src/policy.mjs';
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

test('legacy settings are inert for edits, display, workers and transfers without changing the saved original',()=>{
 const fields={name:'Test',geo:'PL',note:'retain',gender:'',group:''};
 const profile={id,...fields,...structuredClone(old)},before=structuredClone(profile);
 assert.equal(validConfig({version:1,active:id,profiles:[profile]}),true);
 assert.deepEqual(profileFields(profile),fields);
 assert.deepEqual(withoutBrowserOverrides(profile),{id,...fields});
 const display=load(section('function profileForDisplay(', 'function state(')+';return profileForDisplay;',
  {config:{active:id},proxyChecks:new Map(),withoutBrowserOverrides});
 const exported=exportEntry(profile,[],noop);
 const pack=JSON.stringify({format:'fb-workspace-profiles',version:1,profiles:[{profile,cookies:[]}]});
 const imported=parseTransfer(pack,noop)[0].profile;
 for(const p of [display(profile),exported.profile,imported]){
  for(const key of Object.keys(old))assert.equal(key in p,false,key);
  assert.equal(p.geo,'PL');
  assert.equal(p.note,'retain');
 }
 assert.deepEqual(profile,before);
});

test('both normal and narrow tabs wait for session setup and never attach an identity preload or inject on navigation',async()=>{
 const session={},views=new Map(),mobileTabs=new Set(),scripts=[],loads=[],popups=new Map();
 let ready;
 const pending=new Promise(resolve=>{ready=resolve;});
 class View {
  constructor({webPreferences}){
   this.options=webPreferences;
   this.webContents=Object.assign(new EventEmitter(),{
    session, isDestroyed:()=>false, setZoomMode:noop,
    setWindowOpenHandler:fn=>{this.open=fn;},
    executeJavaScript:async script=>{scripts.push(script);},
    loadURL:async url=>{loads.push(url);}
   });
  }
 }
 const scope={config:{fast:false},session:{fromPartition:()=>session},views,mobileTabs,popups,
  win:{contentView:{addChildView:noop}},WebContentsView:View,webURL,deleting:false,
  installPermissions:noop,studioRecording:null,emit:noop,layout:noop,prepareSession:()=>pending};
 const open=load(section('function secure(', 'function newTab(')+
  section('function openTab(', 'function recoverCrashedTab(')+';return openTab;',scope);
 for(const mobile of [false,true])open(id,{id:String(mobile),mobile,url:'https://example.invalid/'+mobile});
 assert.deepEqual(loads,[]);
 assert.deepEqual([...mobileTabs],['true']);
 ready();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(loads,['https://example.invalid/false','https://example.invalid/true']);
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
 assert.deepEqual(scripts,[]);
});

test('phone control changes only the layout of the selected tab without reloading it',()=>{
 const make=()=>({setBounds(b){this.bounds=b;},setVisible:noop,webContents:{setZoomFactor:noop}});
 const a=make(),b=make(),tab={id:'a',url:'https://example.invalid/document'};
 const scope={views:new Map([['a',a],['b',b]]),mobileTabs:new Set(),config:{active:id,pageZoomMode:'normal'},
  tabs:new Map([[id,[tab]]]),activeTab:()=>tab.id,save:noop,emit:noop,pageViewBounds,interfaceZoomFactor,pageZoomFactor,
  win:{isDestroyed:()=>false,getContentSize:()=>[1350,870],webContents:{getZoomFactor:()=>1}},
  chromeHeight:230,measureChrome:noop,measuredGeometry:'',geometryKey:()=>'',editorOpen:false};
 const toggle=load(section('function layout()', 'function secure(')+
  "return function(action='mobile-toggle'){"+section("if(action==='mobile-toggle')","if(action==='home')")+"}",scope);
 toggle();
 assert.equal(tab.mobile,true);
 assert.deepEqual(a.bounds,{x:603,y:230,width:393,height:640});
 assert.equal(b.bounds.width,1100);
 toggle();
 assert.equal(tab.mobile,false);
 assert.equal(a.bounds.width,1100);
 assert.equal(tab.url,'https://example.invalid/document');
});

test('no global identity override, emulation, manual request headers or preset UI',()=>{
 assert.doesNotMatch(main,/userAgentFallback|setUserAgent|onBeforeSendHeaders|enableDeviceEmulation|Emulation\.|navigatorSpoofScript|noisePreloadPath|injectIphone|[.]\/canvas-noise|[.]\/fingerprint/);
 assert.doesNotMatch(read('ui.tsx'),/fingerprint|fpPreset|fpTimezone|Маска браузера/i);
});
