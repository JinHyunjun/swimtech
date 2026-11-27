import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../frontend/static/api.js',import.meta.url),'utf8');
function boot(status,body){
 let requests=0;const window={location:{href:'/training_log'},SW:{showToast(){}}};
 vm.runInNewContext(source,{window,fetch:async()=>{requests++;return {status,ok:status>=200&&status<300,text:async()=>body};}});
 return {window,count:()=>requests};
}
test('temporary limits and cold starts neither log users out nor retry writes',async()=>{
 for(const status of [429,502,503,504]){
   const a=boot(status,'<html>Unavailable</html>');
   await assert.rejects(a.window.apiFetch('/api/training-logs',{method:'POST'}),e=>e.status===status&&e.retryable===true);
   assert.equal(a.count(),1);assert.equal(a.window.location.href,'/training_log');
 }
});
test('HTML 200 cannot appear as a successful save',async()=>{
 const a=boot(200,'<html>Starting server</html>');
 await assert.rejects(a.window.apiFetch('/api/training-logs',{method:'POST'}),e=>e.retryable===false);
 assert.equal(a.count(),1);
});
test('JSON, empty 204 and normal auth behavior remain compatible',async()=>{
 const a=boot(200,'{"ok":true}');assert.equal((await a.window.apiFetch('/api/x')).ok,true);
 assert.equal(await boot(204,'').window.apiFetch('/api/x'),null);
 assert.equal(await boot(200,'null').window.apiFetch('/api/x'),null);
 const b=boot(401,'{}');assert.equal(await b.window.apiFetch('/api/x'),null);assert.equal(b.window.location.href,'/login');
});
