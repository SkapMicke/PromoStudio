'use strict';
const snapshot=require('../gallery-snapshot.js');
const {extractAlbums}=require('../lib/gallery-catalog.js');
const SOURCE='https://www.simonsdansmedia.com/assets/portfolio/gallery-data.js';
let cache=null;
async function catalog(force=false){
 if(!force&&cache&&Date.now()-cache.at<5*60*1000)return cache.data;
 let data={mode:'snapshot',albums:snapshot,updated:'2026-12-28',matched:0};
 try{
  const res=await fetch(SOURCE,{signal:AbortSignal.timeout(8000),redirect:'error',headers:{accept:'application/javascript,application/json,text/javascript'}});
  if(!res.ok)throw Error('Gallery unavailable');
  const bytes=await res.arrayBuffer();if(bytes.byteLength>8*1024*1024)throw Error('Gallery too large');
  const input=new TextDecoder().decode(bytes),parsed=extractAlbums(input,snapshot);
  if(parsed.matched){data={mode:'live',albums:parsed.albums,updated:new Date().toISOString(),matched:parsed.matched}}
 }catch{}
 cache={at:Date.now(),data};return data;
}
async function handler(req,res){if(req.method!=='GET'){res.statusCode=405;return res.end('Method not allowed')}let refresh=new URL(req.url,'http://localhost').searchParams.get('refresh')==='1';const data=await catalog(refresh);res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control',refresh?'no-store':'public, max-age=60');res.end(JSON.stringify(data))}
module.exports=handler; module.exports.catalog=catalog;
