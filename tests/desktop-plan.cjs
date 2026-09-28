// After building, run with Electron. Uses an isolated profile and synthetic data.
const {app}=require('electron'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
app.setPath('userData',path.resolve('.local/desktop-test-'+Date.now()));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const timeout=setTimeout(()=>{console.error('Desktop test timed out');app.exit(1)},30000);
app.on('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{try{
 const run=async code=>{try{return await win.webContents.executeJavaScript(code)}catch(error){console.error('Renderer command failed:',code);throw error}};
 const click=text=>run(`{const b=[...document.querySelectorAll('button')].find(b=>b.getClientRects().length&&(b.querySelector("strong")?.textContent.trim()||b.textContent.trim())===${JSON.stringify(text)});if(!b)throw Error('Missing button '+${JSON.stringify(text)});b.click()}`);
 for(let i=0;i<30;i++){if(await run(`!!document.querySelector('.graph-view-toggle')`))break;await sleep(100)}
 assert.deepEqual(await run(`[...document.querySelectorAll('.job-heading button')].map(b=>b.textContent.trim())`),['查看任务'],'task bar has one management entry');
 await click('新建拓扑任务');await sleep(100);
 assert.equal(await run(`document.querySelectorAll('.setup-cards button').length`),4);
 assert.equal(await run(`!!document.querySelector('.server-connection')`),false,'goal selection asks no technical connection questions');
 fs.mkdirSync('.local',{recursive:true});fs.writeFileSync('.local/topology-new-task.png',(await win.webContents.capturePage()).toPNG());
 await click('检查设备或网段');await sleep(100);
 assert.ok(await run(`!!document.querySelector('.setup-connection')`));
 assert.equal(await run(`!!document.querySelector('[aria-label="采集目标"]')`),false,'parameters only appear after connection');
 await click('← 重新选择');await click('导入已有数据');await sleep(100);
 assert.equal(await run(`!!document.querySelector('.server-connection')`),false,'file import does not require connection');
 await run(`document.querySelector('[aria-label="关闭任务"]').click()`);
 await click('恢复样例');await sleep(150);
 await click('2D');await sleep(150);assert.equal(await run(`document.querySelector('.graph-view-toggle button').getAttribute('aria-pressed')`),'true');
 await click('3D');await sleep(150);assert.ok(await run(`document.querySelectorAll('.space-node').length>0`));
 await run(`{const s=document.querySelector('.space-canvas svg');s.setPointerCapture=()=>{};for(let i=0;i<12;i++){s.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:100,clientY:100,pointerId:1}));s.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:120+i,clientY:110,pointerId:1}));s.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:140+i,clientY:130,pointerId:1}));s.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));}}`);await sleep(300);assert.ok(await run(`!!document.querySelector('.space-canvas')`),'rapid drag/release must keep renderer mounted');
 await run(`document.querySelector('[data-node="web"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);await sleep(100);
 await click('在此配置蜜点');await sleep(150);
 assert.ok(await run(`!!document.querySelector('.preview-banner')`));
 await click('确认模拟部署');
 for(let i=0;i<50;i++){if(await run(`document.querySelector('.instances').textContent.includes('模拟运行中')`))break;await sleep(100)}
 assert.match(await run(`document.querySelector('.instances').textContent`),/模拟运行中/);
 await run(`document.querySelectorAll('.sidebar nav button')[0].click()`);await sleep(150);
 await run(`document.querySelectorAll('.sidebar nav button')[2].click()`);await sleep(150);
 assert.equal(await run(`document.querySelectorAll('.instance-row').length`),1,'page switch preserves deployment state');
 await run(`document.querySelector('.instance-row button').click()`);await sleep(100);
 assert.equal(await run(`document.querySelectorAll('.instance-row').length`),0);
 await run(`document.querySelectorAll('.sidebar nav button')[0].click()`);await sleep(100);
 console.log('PASS: shared topology selection, deployment preview, execution, page switch and removal');
 await click('查看任务');assert.equal(await run(`!!document.querySelector('.local-plan-options')`),false,'normal tasks exclude demo controls');assert.equal(await run(`!!document.querySelector('.server-connection')`),false,'normal tasks exclude connection setup');await run(`document.querySelector('[aria-label="关闭任务"]').click()`);await run(`document.querySelector('[aria-label="打开设置"]').click()`);await click('演示与试用');await click('配置本地演示计划');await sleep(150);assert.ok(await run(`document.querySelector('dialog[aria-label="本地演示计划"]').open`));assert.equal(await run(`document.querySelectorAll('dialog[open]').length`),1,'plan editor replaces task view rather than stacking dialogs');
 assert.equal(await run(`document.querySelector('[aria-label="执行模式"]').value`),'collaborative');
 assert.match(await run(`document.querySelector('dialog[aria-label="本地演示计划"]').textContent`),/协作模式/);
 win.show();win.focus();await sleep(300);
 fs.mkdirSync('.local',{recursive:true});
 try{fs.writeFileSync('.local/execution-plan.png',(await win.webContents.capturePage()).toPNG())}catch(e){console.log('Screenshot unavailable:',e.message)}
 await click('确认计划并开始');await sleep(1200);
 assert.equal(await run(`!!document.querySelector('dialog[open]')`),false);
 await run(`document.querySelector('.task-progress > summary').click()`);await sleep(100);
 assert.ok(await run(`!!document.querySelector('.task-progress[open]')`),'running demo exposes process panel');
 assert.match(await run(`document.querySelector('.progress-detail').textContent`),/已经得到什么/);
 await run(`document.querySelectorAll('.progress-step-list button')[2].click()`);await sleep(1100);
 assert.equal(await run(`document.querySelector('.progress-step-list [aria-selected="true"]').textContent.includes('连接分析')`),true,'manual step selection is not stolen by incoming updates');
 assert.match(await run(`document.querySelector('.progress-detail').textContent`),/等待资产发现/);
 await run(`document.querySelector('.progress-toolbar input').click()`);await sleep(100);
 assert.match(await run(`document.querySelector('.progress-step-list [aria-selected="true"]').textContent`),/资产发现/);
 fs.writeFileSync('.local/task-progress.png',(await win.webContents.capturePage()).toPNG());

 const stored=await run(`Object.keys(localStorage).filter(k=>k.endsWith('.executionPlan')).map(k=>JSON.parse(localStorage[k]))`);
 assert.ok(stored.some(p=>p.status==='running'&&p.steps[0].status==='running'));
 await run(`{for(const k of Object.keys(localStorage)){if(k.endsWith('.cursor'))localStorage.setItem(k,'999');}}`);
 const reloaded=new Promise(resolve=>win.webContents.once('did-finish-load',resolve));win.reload();await reloaded;await sleep(500);
 assert.ok(await run(`!!document.querySelector('.recovery-screen')`),'render failures must show recovery instead of a black window');
 assert.ok(await run(`Object.keys(localStorage).some(k=>k.endsWith('.executionPlan'))`),'recovery must preserve saved tasks');
 console.log('PASS: error recovery preserves tasks');
 console.log('PASS: desktop renderer, 2D/3D toggle, plan editor and persisted running plan');clearTimeout(timeout);app.exit(0);
 }catch(e){console.error(e);clearTimeout(timeout);app.exit(1)}}));
require('../apps/desktop/main.cjs');
