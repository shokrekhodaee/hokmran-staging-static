function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}})}
function equal(a,b){if(typeof a!=='string'||typeof b!=='string')return false;let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0}
export async function onRequestPost({request,env}){
 if(!env.TEST_ACCESS_CODE)return json({error:'تنظیمات سرور کامل نیست.'},503);
 if(!equal(request.headers.get('X-Hokmran-Test-Code'),env.TEST_ACCESS_CODE))return json({error:'رمز آزمون درست نیست.'},403);
 let body;try{body=await request.json()}catch{return json({error:'درخواست نامعتبر است.'},400)}
 if(typeof body?.token!=='string'||body.token.length>1000)return json({error:'توکن افشا نامعتبر است.'},400);
 try{const padded=body.token.replace(/-/g,'+').replace(/_/g,'/');const data=JSON.parse(atob(padded));if(data.case_id!=='SYN-GOV-001'||!data.mapping?.A||!data.mapping?.B)return json({error:'توکن افشا نامعتبر است.'},400);const labels={baseline:'مدل پایه بدون قواعد',governed:'قواعد و زمینه حکمران'};if(!['baseline','governed'].includes(data.mapping.A)||!['baseline','governed'].includes(data.mapping.B))return json({error:'توکن افشا نامعتبر است.'},400);return json({mapping:{A:labels[data.mapping.A],B:labels[data.mapping.B]}})}catch{return json({error:'توکن افشا نامعتبر است.'},400)}
}