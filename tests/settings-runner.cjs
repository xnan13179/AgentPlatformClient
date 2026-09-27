const {spawnSync}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs');
const fixture=path.resolve('.local','settings-e2e-'+Date.now());fs.mkdirSync(fixture,{recursive:true});
for(const phase of ['save','restore','cleared']){
 const result=spawnSync(require('electron'),[path.join(__dirname,'settings-desktop.cjs')],{windowsHide:true,stdio:'inherit',env:{...process.env,HONEYAGENT_SETTINGS_TEST_DIR:fixture,HONEYAGENT_SETTINGS_TEST_PHASE:phase},timeout:45000});
 if(result.status!==0)process.exit(result.status||1);
}
console.log('PASS: three real client processes, Windows encrypted credentials, settings UI, env import, clearing and session-only mode');
console.log('Fixture: '+fixture);
