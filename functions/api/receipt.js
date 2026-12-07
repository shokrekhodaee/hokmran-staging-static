function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}})}
function equal(a,b){if(typeof a!=='string'||typeof b!=='string')return false;let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0}
export async function onRequestPost({request,env}){
 if(!env.AVALAI_API_KEY||!env.TEST_ACCESS_CODE)return json({error:'تنظیمات سرور کامل نیست.'},503);
 if(!equal(request.headers.get('X-Hokmran-Test-Code'),env.TEST_ACCESS_CODE))return json({error:'رمز آزمون درست نیست.'},403);
 let body;try{body=await request.json()}catch{return json({error:'درخواست نامعتبر است.'},400)}
 const ids=body?.transaction_ids;
 if(!Array.isArray(ids)||ids.length!==2||ids.some(x=>typeof x!=='string'||x.length>100))return json({error:'دو شناسهٔ تراکنش لازم است.'},400);
 try{
  const response=await fetch('https://api.avalai.ir/user/v1/transactions/lookup',{method:'POST',headers:{Authorization:`Bearer ${env.AVALAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({transaction_ids:ids}),signal:AbortSignal.timeout(12000)});
  const data=await response.json();if(!response.ok)return json({error:`استعلام هزینه AvalAI ناموفق بود (${response.status}).`,detail:data?.detail||null},502);
  return json({transactions:data.transactions||[],summary:data.summary||null});
 }catch{return json({error:'استعلام هزینه با AvalAI برقرار نشد.'},502)}
}