const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {createCredentials,parseModelEnv}=require('../../../apps/desktop/credentials.cjs');
function fixture(){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'honeyagent-vault-test-')),secret=crypto.randomBytes(32);
 const safeStorage={isEncryptionAvailable:()=>true,
  encryptStringAsync:async text=>{const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',secret,iv);const bytes=Buffer.concat([cipher.update(text),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),bytes])},
  decryptStringAsync:async bytes=>{const decipher=crypto.createDecipheriv('aes-256-gcm',secret,bytes.subarray(0,12));decipher.setAuthTag(bytes.subarray(12,28));return {result:Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString(),shouldReEncrypt:false}}};
 return {directory,safeStorage,platform:'win32'};
}
test('encrypted credential file restores without exposing the key through public config',async()=>{
 const env=fixture(),store=createCredentials(env),key='synthetic-vault-secret';await store.load();
 await store.configure({key,model:'fixture/model',remember:true});
 const saved=fs.readFileSync(path.join(env.directory,'model-credentials.json'),'utf8');assert.ok(!saved.includes(key));assert.ok(!JSON.stringify(store.config()).includes(key));
 const restarted=createCredentials(env);await restarted.load();assert.equal(restarted.get().key,key);assert.equal(restarted.config().remember,true);
 await restarted.configure({model:'fixture/changed',remember:false});assert.equal(fs.existsSync(path.join(env.directory,'model-credentials.json')),false);
 const next=createCredentials(env);await next.load();assert.equal(next.config().configured,false);assert.equal(restarted.config().configured,true);
 await restarted.clear();assert.equal(restarted.config().configured,false);
});
test('failed encryption, corrupt files and unavailable OS protection do not silently persist plaintext',async()=>{
 const env=fixture(),store=createCredentials(env);await store.configure({key:'synthetic-old',model:'fixture/model',remember:true});
 const file=path.join(env.directory,'model-credentials.json'),before=fs.readFileSync(file,'utf8');
 env.safeStorage.encryptStringAsync=async()=>{throw Error('synthetic-private-error')};
 await assert.rejects(store.configure({key:'synthetic-new',model:'fixture/model',remember:true}),/配置保存失败/);assert.equal(store.get().key,'synthetic-old');assert.equal(fs.readFileSync(file,'utf8'),before);
 fs.writeFileSync(file,'broken');const restarted=createCredentials(env);await restarted.load();assert.equal(restarted.config().configured,false);assert.ok(restarted.config().warning);assert.equal(fs.readFileSync(file,'utf8'),'broken');
 env.safeStorage.isEncryptionAvailable=()=>false;await assert.rejects(restarted.configure({key:'synthetic-key',model:'fixture/model',remember:true}),/系统加密/);
 await restarted.configure({key:'synthetic-session',model:'',remember:false});assert.equal(fs.existsSync(file),false);
});
test('queued saves and clears preserve requested order',async()=>{
 const env=fixture(),store=createCredentials(env);
 await Promise.all([store.configure({key:'synthetic-first',model:'fixture/one',remember:true}),store.clear()]);
 assert.equal(store.config().configured,false);assert.equal(fs.existsSync(path.join(env.directory,'model-credentials.json')),false);
});
test('env import accepts literal values and rejects malformed input without leaking it',()=>{
 const config=parseModelEnv('\ufeff# fixture\nSILICONFLOW_API_KEY="synthetic-$literal"\nSILICONFLOW_MODEL=fixture/model\nHONEYAGENT_ALLOWED_CIDRS=192.0.2.1/32\n');
 assert.equal(config.key,'synthetic-$literal');assert.equal(config.model,'fixture/model');
 for(const content of ['SILICONFLOW_API_KEY="synthetic-unclosed','SILICONFLOW_API_KEY=synthetic secret','UNKNOWN=synthetic-secret','SILICONFLOW_MODEL=one\nSILICONFLOW_MODEL=two']){
  try{parseModelEnv(content);assert.fail('should reject')}catch(e){assert.ok(!e.message.includes('synthetic'))}
 }
});
