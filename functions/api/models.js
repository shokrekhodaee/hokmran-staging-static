export async function onRequestGet(){
  try{
    const response=await fetch('https://api.avalai.org/public/models',{signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('models unavailable');
    const data=await response.json();
    const models=(Array.isArray(data.data)?data.data:[])
      .filter(item=>item&&item.mode==='chat'&&typeof item.id==='string'&&/^[A-Za-z0-9._:-]{2,100}$/.test(item.id))
      .map(item=>({id:item.id,name:item.id})).sort((a,b)=>a.id.localeCompare(b.id));
    if(!models.length)throw Error('empty model list');
    return new Response(JSON.stringify({models}),{headers:{'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=900'}});
  }catch{return new Response(JSON.stringify({models:[{id:'gpt-4.1-mini',name:'gpt-4.1-mini'}]}),{headers:{'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=60'}})}
}
