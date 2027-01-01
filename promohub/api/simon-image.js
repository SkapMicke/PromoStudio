'use strict';
const BASE='https://www.simonsdansmedia.com/assets/portfolio-previews/v1/';
async function handler(req,res){
 if(req.method!=='GET'){res.statusCode=405;return res.end('Method not allowed')}
 const file=new URL(req.url,'http://localhost').searchParams.get('file');
 // Fixed host and strict file format. No arbitrary URL proxy.
 if(!/^[a-f0-9]{24}-(?:480|1600)\.webp$/.test(file||'')){res.statusCode=400;return res.end('Invalid image reference')}
 try{const source=await fetch(BASE+file,{signal:AbortSignal.timeout(15000),redirect:'error',headers:{accept:'image/webp,image/*'}});
  if(!source.ok){res.statusCode=source.status===404?404:502;return res.end('Source image unavailable')}
  const type=source.headers.get('content-type')||'';if(!/^image\/(webp|jpeg|png)(?:;|$)/i.test(type)){res.statusCode=415;return res.end('Invalid image type')}
  const length=Number(source.headers.get('content-length'));if(length>12*1024*1024){res.statusCode=413;return res.end('Image too large')}
  const bytes=Buffer.from(await source.arrayBuffer());if(bytes.length>12*1024*1024){res.statusCode=413;return res.end('Image too large')}
  res.setHeader('Content-Type',type);res.setHeader('Cache-Control','public, max-age=86400, stale-while-revalidate=86400');res.setHeader('X-Content-Type-Options','nosniff');res.end(bytes)
 }catch{res.statusCode=502;res.end('Source image unavailable')}
}
module.exports=handler;
