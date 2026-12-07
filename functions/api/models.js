import {ALLOWED_MODELS} from '../_models.js';

export async function onRequestGet(){
  return new Response(JSON.stringify({models:ALLOWED_MODELS.map(id=>({id,name:id}))}),{
    headers:{'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=900'}
  });
}
