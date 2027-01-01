import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {chmodSync,existsSync,mkdirSync,readFileSync,readdirSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const MAGIC=Buffer.from('FBW2');
export const KEYCHAIN_FREE='keychain-free';
const SKIP=new Set(['Cache','Code Cache','GPUCache','DawnGraphiteCache','DawnWebGPUCache','ShaderCache','blob_storage','Local Storage','Session Storage','Shared Dictionary','node_modules']);

export function openLocalSecret(directory){
 mkdirSync(directory,{recursive:true,mode:0o700});
 const file=join(directory,'local-secret.key');
 let key;
 if(existsSync(file)){
  key=readFileSync(file);
  if(key.length!==32)throw Error('Повреждён локальный ключ шифрования.');
 }else{
  key=randomBytes(32);
  const temp=file+'.tmp';
  writeFileSync(temp,key,{mode:0o600});
  try{chmodSync(temp,0o600);}catch{}
  renameSync(temp,file);
 }
 const box={
  isLocal(value){const buf=Buffer.isBuffer(value)?value:Buffer.from(value);return buf.length>=4&&buf.subarray(0,4).equals(MAGIC);},
  encryptString(text){
   const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
   const body=Buffer.concat([cipher.update(String(text),'utf8'),cipher.final()]);
   return Buffer.concat([MAGIC,iv,cipher.getAuthTag(),body]);
  },
  decryptString(value){
   const buf=Buffer.isBuffer(value)?value:Buffer.from(value);
   if(!box.isLocal(buf)||buf.length<32)throw Error('not-local');
   const decipher=createDecipheriv('aes-256-gcm',key,buf.subarray(4,16));
   decipher.setAuthTag(buf.subarray(16,32));
   return Buffer.concat([decipher.update(buf.subarray(32)),decipher.final()]).toString('utf8');
  }
 };
 return box;
}

export function wrappingStorage(local,keychain,{allowKeychain}){
 return {
  isEncryptionAvailable(){return true;},
  getSelectedStorageBackend(){return 'local';},
  encryptString(text){return local.encryptString(text);},
  decryptString(value){
   const buf=Buffer.isBuffer(value)?value:Buffer.from(value);
   if(local.isLocal(buf))return local.decryptString(buf);
   if(!allowKeychain)throw Error('Секрет не перенесён из связки ключей.');
   return keychain.decryptString(buf);
  }
 };
}

function reseal(value,keychain,local){
 if(typeof value!=='string'||!value)return value;
 const buf=Buffer.from(value,'base64');
 if(local.isLocal(buf))return value;
 return local.encryptString(keychain.decryptString(buf)).toString('base64');
}
function visitProxy(proxy,keychain,local){
 if(proxy?.passwordEncrypted)proxy.passwordEncrypted=reseal(proxy.passwordEncrypted,keychain,local);
}
function visitProfile(profile,keychain,local){
 if(!profile||typeof profile!=='object')return;
 if(profile.twoFactorSecretEncrypted)profile.twoFactorSecretEncrypted=reseal(profile.twoFactorSecretEncrypted,keychain,local);
 visitProxy(profile.proxy,keychain,local);
}
export function migrateConfigText(text,keychain,local){
 const data=JSON.parse(text);
 if(typeof data.protectedRows==='string')data.protectedRows=reseal(data.protectedRows,keychain,local);
 for(const profile of data.profiles||[])visitProfile(profile,keychain,local);
 for(const profile of data.settings?.profiles||[])visitProfile(profile,keychain,local);
 for(const preset of data.savedProxies||[])visitProxy(preset.proxy,keychain,local);
 for(const preset of data.settings?.savedProxies||[])visitProxy(preset.proxy,keychain,local);
 return JSON.stringify(data);
}
function binFiles(directory,out=[],depth=0){
 if(depth>6)return out;
 let entries=[];try{entries=readdirSync(directory,{withFileTypes:true});}catch{return out;}
 for(const entry of entries){
  if(entry.name.startsWith('.')||entry.name==='local-secret.key'||entry.name.startsWith('crm-'))continue;
  const path=join(directory,entry.name);
  if(entry.isDirectory()){if(!SKIP.has(entry.name))binFiles(path,out,depth+1);}
  else if(entry.isFile()&&entry.name.endsWith('.bin'))out.push(path);
 }
 return out;
}
export function migrateStoredFiles(directory,keychain,local){
 const configPath=join(directory,'profiles.json');
 if(existsSync(configPath)){
  const next=migrateConfigText(readFileSync(configPath,'utf8'),keychain,local);
  const temp=configPath+'.keychain-tmp';
  writeFileSync(temp,next,{mode:0o600});renameSync(temp,configPath);
 }
 for(const file of binFiles(directory)){
  const buf=readFileSync(file);
  if(local.isLocal(buf))continue;
  let plain;try{plain=keychain.decryptString(buf);}catch{continue;}
  const temp=file+'.keychain-tmp';
  writeFileSync(temp,local.encryptString(plain),{mode:0o600});renameSync(temp,file);
 }
}
function secretFields(data, out){
 const take=value=>{if(typeof value==='string'&&value)out.push(value);};
 const visit=profile=>{if(!profile||typeof profile!=='object')return;take(profile.twoFactorSecretEncrypted);take(profile.proxy?.passwordEncrypted);};
 take(data?.protectedRows);
 for(const profile of data?.profiles||[])visit(profile);
 for(const profile of data?.settings?.profiles||[])visit(profile);
 for(const preset of data?.savedProxies||[])take(preset?.proxy?.passwordEncrypted);
 for(const preset of data?.settings?.savedProxies||[])take(preset?.proxy?.passwordEncrypted);
}
export function hasLegacySecrets(directory, local){
 const pending=file=>{
  try{const buf=readFileSync(file);return buf.length>0&&!local.isLocal(buf);}catch{return false;}
 };
 const configPath=join(directory,'profiles.json');
 if(existsSync(configPath)){
  try{
   const blobs=[];
   secretFields(JSON.parse(readFileSync(configPath,'utf8')),blobs);
   if(blobs.some(value=>{const buf=Buffer.from(value,'base64');return buf.length>0&&!local.isLocal(buf);}))return true;
  }catch{return true;}
 }
 for(const name of ['farm-last-run.bin','farm-profile-history.bin','seed-cookies.bin']){
  const file=join(directory,name);if(existsSync(file)&&pending(file))return true;
 }
 const backups=join(directory,'session-backups');
 if(existsSync(backups)){
  let entries=[];try{entries=readdirSync(backups);}catch{entries=[];}
  if(entries.some(name=>name.endsWith('.bin')&&pending(join(backups,name))))return true;
 }
 return false;
}
export function profileIdsFromConfig(text){
 const data=JSON.parse(text);
 const rows=Array.isArray(data.profiles)?data.profiles:Array.isArray(data.settings?.profiles)?data.settings.profiles:[];
 return rows.map(profile=>profile?.id).filter(id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id));
}
export function keychainWorks(keychain){
 try{
  if(!keychain.isEncryptionAvailable())return false;
  return keychain.decryptString(keychain.encryptString('fbw-keychain-probe'))==='fbw-keychain-probe';
 }catch{return false;}
}
