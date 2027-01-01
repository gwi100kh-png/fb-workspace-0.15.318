import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {hasLegacySecrets,migrateConfigText,migrateStoredFiles,openLocalSecret,wrappingStorage} from '../src/local-secret.mjs';

test('local encryption round-trips and never needs the old keychain format',()=>{
 const dir=mkdtempSync(join(tmpdir(),'local-secret-'));
 try{
  const local=openLocalSecret(dir);
  const again=openLocalSecret(dir);
  const sealed=local.encryptString('пароль');
  assert.equal(again.decryptString(sealed),'пароль');
  assert.equal(again.isLocal(sealed),true);
  const keychain={
   isEncryptionAvailable:()=>true,
   encryptString:value=>Buffer.from('KC:'+value),
   decryptString:value=>{
    const text=Buffer.from(value).toString();
    if(!text.startsWith('KC:'))throw Error('keychain');
    return text.slice(3);
   }
  };
  const storage=wrappingStorage(local,keychain,{allowKeychain:true});
  assert.equal(storage.decryptString(keychain.encryptString('старый')),'старый');
  const moved=wrappingStorage(local,keychain,{allowKeychain:false});
  assert.throws(()=>moved.decryptString(keychain.encryptString('старый')));
  const id='12345678-1234-1234-1234-123456789abc';
  const config={version:2,protectedRows:keychain.encryptString('[["'+id+'",{"login":"a"}]]').toString('base64'),settings:{version:1,profiles:[{id,name:'FB',proxy:{server:'http://proxy',username:'u',passwordEncrypted:keychain.encryptString('secret').toString('base64')}}]}};
  writeFileSync(join(dir,'profiles.json'),JSON.stringify(config));
  writeFileSync(join(dir,'farm-last-run.bin'),keychain.encryptString('{"runId":"x"}'));
  migrateStoredFiles(dir,keychain,local);
  const saved=JSON.parse(readFileSync(join(dir,'profiles.json'),'utf8'));
  assert.equal(local.decryptString(Buffer.from(saved.protectedRows,'base64')),'[["'+id+'",{"login":"a"}]]');
  assert.equal(local.decryptString(Buffer.from(saved.settings.profiles[0].proxy.passwordEncrypted,'base64')),'secret');
  assert.equal(local.decryptString(readFileSync(join(dir,'farm-last-run.bin'))),'{"runId":"x"}');
  assert.equal(migrateConfigText(JSON.stringify(saved),keychain,local).includes(saved.protectedRows),true);
  assert.equal(hasLegacySecrets(dir,local),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('old passwords are detected on both Intel and Apple Silicon without an architecture branch',()=>{
 const dir=mkdtempSync(join(tmpdir(),'legacy-secret-'));
 try{
  const local=openLocalSecret(dir);
  const keychain={encryptString:value=>Buffer.from('KC:'+value),decryptString:value=>Buffer.from(value).toString().slice(3)};
  assert.equal(hasLegacySecrets(dir,local),false);
  writeFileSync(join(dir,'profiles.json'),JSON.stringify({version:1,profiles:[],savedProxies:[{id:'p',name:'a',proxy:{server:'http://h:1',username:'u',passwordEncrypted:keychain.encryptString('pw').toString('base64')}}]}));
  assert.equal(hasLegacySecrets(dir,local),true);
  migrateStoredFiles(dir,keychain,local);
  assert.equal(hasLegacySecrets(dir,local),false);
  const source=readFileSync(new URL('../src/local-secret.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/x64|arm64|process\.arch/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('a Mac with old passwords asks once, then relaunches without the single-instance lock',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.match(main,/use-mock-keychain/);
 assert.match(main,/hasLegacySecrets/);
 assert.match(main,/releaseSingleInstanceLock\(\);\n\s*app\.relaunch\(\)/);
});
