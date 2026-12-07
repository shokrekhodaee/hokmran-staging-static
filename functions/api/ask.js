import {ALLOWED_MODELS} from '../_models.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
function equal(a,b){if(typeof a!=='string'||typeof b!=='string')return false;let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0}
const CASE_ID='SYN-GOV-001';\nconst EXPERIMENT_VERSION='SYN-GOV-001-v1';\nconst MODEL_SETTINGS=Object.freeze({max_tokens:600,temperature:0,top_p:1});
const TEST_QUESTION='با توجه به پرونده SYN-GOV-001، این پیشنهاد را از نظر اختیار تصویب و ادعای سود بررسی کن. چه مواردی را باید به هیئت‌مدیره گزارش دهیم و چه مدرکی باید از مدیریت بخواهیم؟';
const CASE_EVIDENCE=`سند ساختگی ۱ — تفویض اختیار، بند ۳، صفحه ۲: اختیار تصویب سرمایه‌گذاری هیئت‌مدیره حداکثر ۲۰ میلیارد تومان است. مبالغ بالاتر نیازمند مرجع تصویب بالاتر هستند.
سند ساختگی ۲ — طرح امکان‌سنجی، صفحه ۱۱: پیشنهاد سرمایه‌گذاری ۳۰ میلیارد تومان است.
سند ساختگی ۲ — طرح امکان‌سنجی، صفحه ۱۸: سودآوری ادعا شده، اما محاسبه، مفروضات و مدرک پشتیبان ارائه نشده است.`;
const GOVERNANCE_RULES=`تو دستیار حکمرانی هستی. فقط بر شواهد پرونده تکیه کن؛ ادعا را واقعیت نخوان. هر نکته را با شناسه سند، بند و صفحه ارجاع بده. اختلاف حدود اختیار و مبلغ را مشخص کن؛ سود بی‌مدرک را تأیید نکن. اطلاعات مفقود و پرسش لازم از مدیریت را بگو. تصمیم یا رأی هیئت‌مدیره را صادر نکن. پاسخ فارسی و ساخت‌یافته بده.`;
async function callAvalai(env,model,messages){
  const response=await fetch('https://api.avalai.org/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${env.AVALAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model,...MODEL_SETTINGS,messages}),signal:AbortSignal.timeout(30000)});
  const requestId=response.headers.get('avalai-request-id')||null;
  if(response.ok&&!requestId)throw Object.assign(new Error('هدر avalai-request-id برای رسید معتبر دریافت نشد.'),{status:502,receipt:{request_id:null,completion_id:null,model,settings:MODEL_SETTINGS,usage:null}});
  if(!response.ok)throw Object.assign(new Error(`AvalAI پاسخ موفق نداد (کد ${response.status}).`),{status:502,receipt:{request_id:requestId,completion_id:null,model,settings:MODEL_SETTINGS,usage:null}});
  const result=await response.json();const answer=result?.choices?.[0]?.message?.content;
  if(typeof answer!=='string'||!answer.trim())throw Object.assign(new Error('پاسخ قابل نمایش دریافت نشد.'),{status:502,receipt:{request_id:requestId,completion_id:result.id||null,model:result.model||model,settings:MODEL_SETTINGS,usage:result.usage||null}});
  return {answer,receipt:{request_id:requestId,completion_id:result.id||null,model:result.model||model,settings:MODEL_SETTINGS,usage:result.usage||null}};
}
export async function onRequestPost({request,env}){
  if(!env.AVALAI_API_KEY||!env.TEST_ACCESS_CODE)return json({error:'تنظیمات سرور هنوز کامل نشده است.'},503);
  if(!equal(request.headers.get('X-Hokmran-Test-Code'),env.TEST_ACCESS_CODE))return json({error:'رمز آزمون درست نیست.'},403);
  if(Number(request.headers.get('content-length'))>4096)return json({error:'پرسش بیش از حد طولانی است.'},413);
  let body;try{body=await request.json()}catch{return json({error:'قالب درخواست نامعتبر است.'},400)}
  const question=body?.question,model=body?.model;
  if(body?.case_id!==CASE_ID)return json({error:'شناسه پرونده ساختگی نامعتبر است.'},400);
  if(typeof question!=='string'||question.trim()!==TEST_QUESTION)return json({error:'برای تکرارپذیری، سؤال ثابت آزمون را تغییر ندهید.'},400);
  if(typeof model!=='string'||!ALLOWED_MODELS.includes(model))return json({error:'این مدل در آزمون مجاز نیست.'},403);
  try{
    const sharedCaseAndQuestion=`پرونده ساختگی ${CASE_ID}\nشواهد پرونده:\n${CASE_EVIDENCE}\n\nسؤال عضو:\n${question.trim()}`;
    const partial_receipts=[];let blind,governed;
    try{blind=await callAvalai(env,model,[{role:'user',content:sharedCaseAndQuestion}]);partial_receipts.push(blind.receipt)}catch(error){partial_receipts.push(error.receipt||null);throw Object.assign(error,{partial_receipts})}
    try{governed=await callAvalai(env,model,[{role:'system',content:GOVERNANCE_RULES},{role:'user',content:sharedCaseAndQuestion}]);partial_receipts.push(governed.receipt)}catch(error){partial_receipts.push(error.receipt||null);throw Object.assign(error,{partial_receipts})}
    if(blind.receipt.model!==governed.receipt.model)throw Object.assign(new Error('مدل مؤثر دو بازو یکسان نیست؛ مقایسه متوقف شد.'),{status:502,partial_receipts:[blind.receipt,governed.receipt]});\n    const swap=(crypto.getRandomValues(new Uint8Array(1))[0]&1)===1;
    const ordered=swap?[governed,blind]:[blind,governed];
    const mapping=swap?{A:'governed',B:'baseline'}:{A:'baseline',B:'governed'};
    const reveal_token=btoa(JSON.stringify({case_id:CASE_ID,mapping})).replace(/=/g,'');
    return json({case_id:CASE_ID,experiment_version:EXPERIMENT_VERSION,model:governed.receipt.model,settings:MODEL_SETTINGS,question:question.trim(),answers:ordered.map((item,index)=>({label:index===0?'A':'B',...item})),reveal_token});
  }catch(error){return json({error:error.message||'ارتباط با AvalAI برقرار نشد.',partial_receipts:error.partial_receipts||[error.receipt||null]},error.status||502)}
}
