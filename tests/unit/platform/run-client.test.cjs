const test=require('node:test'),assert=require('node:assert/strict');
const api=()=>import('../../../packages/api-client/src/run-client.mjs');
test('run events decode split UTF-8 frames, ignore heartbeats and reject malformed payloads',async()=>{
 const {consumeRunEvents}=await api(),event={sequence:3,text:'资产发现',type:'step.progress'};
 const bytes=new TextEncoder().encode(': heartbeat\r\n\r\nid: 3\r\nevent: run.event\r\ndata: '+JSON.stringify(event)+'\r\n\r\n');
 const body=new ReadableStream({start(c){for(let i=0;i<bytes.length;i+=3)c.enqueue(bytes.slice(i,i+3));c.close()}}),events=[];
 await consumeRunEvents(body,e=>events.push(e));assert.deepEqual(events,[event]);
 await assert.rejects(consumeRunEvents(new Response('data: {"sequence":0,"text":"bad"}\n\n').body,()=>{}),/格式/);
});
test('run client uses authenticated requests, a replay cursor and stable command IDs',async()=>{
 const {RunClient,normalizeServerUrl}=await api();assert.throws(()=>normalizeServerUrl('http://example.com'));assert.throws(()=>normalizeServerUrl('https://name:secret@example.com'));assert.throws(()=>normalizeServerUrl('https://example.com?token=x'));
 const calls=[],client=new RunClient('http://127.0.0.1:8000','test-token',async(url,init)=>{calls.push({url,init});return url.includes('/events?')?new Response('data: {"sequence":8,"text":"done"}\n\n'):Response.json({run:{id:'run'},replayed:false})});
 const command={requestId:'same-id',expectedVersion:7,action:'pause'};await client.command('run',command);await client.command('run',command);
 assert.equal(calls[0].init.body,calls[1].init.body);assert.equal(calls[0].init.headers.Authorization,'Bearer test-token');assert.ok(!calls[0].url.includes('test-token'));
 const events=[];await client.watch('run',7,e=>events.push(e),new AbortController().signal);assert.equal(calls[2].url,'http://127.0.0.1:8000/api/v1/runs/run/events?after=7');assert.equal(events[0].sequence,8);
 const conflict=new RunClient('http://127.0.0.1:8000','x',async()=>Response.json({detail:'任务版本已变化'},{status:409}));await assert.rejects(conflict.get('run'),e=>e.status===409&&/版本/.test(e.message));
});
