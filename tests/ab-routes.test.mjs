import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/ask.js';

const question = 'با توجه به پرونده SYN-GOV-001، این پیشنهاد را از نظر اختیار تصویب و ادعای سود بررسی کن. چه مواردی را باید به هیئت‌مدیره گزارش دهیم و چه مدرکی باید از مدیریت بخواهیم؟';
function request(testQuestion=question) {
  return new Request('https://staging.test/api/ask', {method:'POST',headers:{'content-type':'application/json','content-length':'300','X-Hokmran-Test-Code':'local-test'},body:JSON.stringify({case_id:'SYN-GOV-001',question:testQuestion,model:'gpt-4o-mini'})});
}

test('A/B sends identical case, question, model and generation settings; only governance system rule differs', async () => {
  const originalFetch = globalThis.fetch, calls=[];
  globalThis.fetch = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    const n=calls.length;
    return new Response(JSON.stringify({id:`completion-${n}`,model:'gpt-4o-mini',usage:{total_tokens:12},choices:[{message:{content:`جواب ${n}`}}]}), {status:200,headers:{'avalai-request-id':`avalai-${n}`}});
  };
  try {
    const response=await onRequestPost({request:request(),env:{AVALAI_API_KEY:'synthetic-test-key',TEST_ACCESS_CODE:'local-test'}});
    assert.equal(response.status,200);assert.equal(calls.length,2);
    const [base,governed]=calls;
    assert.equal(base.model,governed.model);assert.equal(base.temperature,governed.temperature);assert.equal(base.top_p,governed.top_p);assert.equal(base.max_tokens,governed.max_tokens);
    assert.equal(base.temperature,0);assert.equal(base.top_p,1);
    assert.deepEqual(base.messages[0],governed.messages[1]);
    assert.match(base.messages[0].content,/۲۰ میلیارد/);assert.match(base.messages[0].content,/۳۰ میلیارد/);assert.match(base.messages[0].content,/صفحه ۱۸/);
    assert.equal(base.messages.length,1);assert.equal(governed.messages[0].role,'system');
    const result=await response.json();
    assert.deepEqual(result.answers.map(x=>x.receipt.request_id).sort(),['avalai-1','avalai-2']);
    assert.ok(result.answers.every(x=>x.receipt.completion_id.startsWith('completion-')));
    assert.deepEqual(result.settings,{max_tokens:600,temperature:0,top_p:1});
    assert.equal(result.experiment_version,'SYN-GOV-001-v1');
    assert.ok(result.answers.every(x=>JSON.stringify(x.receipt.settings)===JSON.stringify(result.settings)));
  } finally { globalThis.fetch=originalFetch; }
});

test('second-arm failure preserves both partial receipt slots', async () => {
  const originalFetch=globalThis.fetch;let n=0;
  globalThis.fetch=async()=>{n++;if(n===1)return new Response(JSON.stringify({id:'c1',model:'gpt-4o-mini',choices:[{message:{content:'ok'}}]}),{status:200,headers:{'avalai-request-id':'avalai-1'}});return new Response('unavailable',{status:503,headers:{'avalai-request-id':'avalai-2'}})};
  try {const response=await onRequestPost({request:request(),env:{AVALAI_API_KEY:'synthetic-test-key',TEST_ACCESS_CODE:'local-test'}});assert.equal(response.status,502);const body=await response.json();assert.deepEqual(body.partial_receipts.map(x=>x?.request_id||null),['avalai-1','avalai-2']);}
  finally {globalThis.fetch=originalFetch;}
});

test('missing AvalAI request id cannot be presented as a verified receipt', async()=>{
  const originalFetch=globalThis.fetch;globalThis.fetch=async()=>new Response(JSON.stringify({id:'completion-only',model:'gpt-4o-mini',choices:[{message:{content:'ok'}}]}),{status:200});
  try {const response=await onRequestPost({request:request(),env:{AVALAI_API_KEY:'synthetic-test-key',TEST_ACCESS_CODE:'local-test'}});assert.equal(response.status,502);const body=await response.json();assert.equal(body.partial_receipts[0].request_id,null);}
  finally {globalThis.fetch=originalFetch;}
});
