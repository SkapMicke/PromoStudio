'use strict';

const MAX_BODY_BYTES=16*1024*1024;
const ALLOWED_SIZES=new Set(['1024x1024','896x1152','768x1344','1344x768']);

async function readJson(req){
 const chunks=[];let size=0;
 for await(const chunk of req){
  size+=chunk.length;
  if(size>MAX_BODY_BYTES)throw Object.assign(Error('The request is too large.'),{status:413});
  chunks.push(chunk);
 }
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
 catch{throw Object.assign(Error('Request must contain valid JSON.'),{status:400})}
}

function respond(res,status,payload){
 res.statusCode=status;
 res.setHeader('content-type','application/json; charset=utf-8');
 res.setHeader('cache-control','no-store');
 res.end(JSON.stringify(payload));
}

module.exports=async function imageGenerate(req,res){
 if(req.method!=='POST')return respond(res,405,{error:'Use POST to generate an image.'});
 if(!String(req.headers['content-type']||'').includes('application/json'))return respond(res,415,{error:'Send a JSON request.'});
 try{
  const body=await readJson(req),size=body.width+'x'+body.height;
  if(typeof body.prompt!=='string'||!body.prompt.trim()||body.prompt.length>1600)return respond(res,400,{error:'Write a prompt up to 1600 characters.'});
  if(!ALLOWED_SIZES.has(size))return respond(res,400,{error:'Choose a supported image format.'});
  if(body.image!==undefined&&body.image!==null&&
   (typeof body.image!=='string'||!/^data:image\/(?:jpeg|png|webp);base64,/.test(body.image))){
   return respond(res,400,{error:'Reference images must be PNG, JPG or WebP.'});
  }
  const generateUrl=process.env.SDM_AI_GENERATE_URL||process.env.IMAGE_GENERATE_URL||'http://127.0.0.1:8188/generate';
  const apiKey=process.env.SDM_AI_API_KEY||process.env.IMAGE_GENERATE_API_KEY||'';
  const headers={'content-type':'application/json'};
  if(apiKey)headers.authorization='Bearer '+apiKey;
  const localResponse=await fetch(generateUrl,{
   method:'POST',
   headers,
   body:JSON.stringify({prompt:body.prompt,theme:body.theme,width:body.width,height:body.height,image:body.image||null}),
   signal:AbortSignal.timeout(generateUrl==='http://127.0.0.1:8188/generate'?10*60*1000:55*1000)
  });
  let result;
  try{result=await localResponse.json()}
  catch{return respond(res,502,{error:'The local image model returned an invalid response.'})}
  if(!localResponse.ok)return respond(res,localResponse.status===429?429:502,{error:result.error||'The local image model failed.'});
  if(typeof result.image!=='string'||!result.image.startsWith('data:image/png;base64,')){
   return respond(res,502,{error:'The local image model returned an invalid image.'});
  }
  respond(res,200,result);
 }catch(error){
  const status=error.status||(/ECONNREFUSED|fetch failed/i.test(error.message)?503:error.name==='TimeoutError'?504:500);
  const generateUrl=process.env.SDM_AI_GENERATE_URL||process.env.IMAGE_GENERATE_URL;
  const message=status===503
   ?generateUrl
    ?'The configured cloud image service is unavailable.'
    :'Local AI is not running. Run setup-local-image-ai.ps1 and restart PromoStudio.'
   :status===504?'Image generation timed out. Try again with a shorter prompt.'
   :error.message||'Image generation failed.';
  respond(res,status,{error:message});
 }
};
