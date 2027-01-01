const test=require('node:test');
const assert=require('node:assert/strict');
const {Readable}=require('node:stream');
const generate=require('../api/image-generate');

function request(body,method='POST',contentType='application/json'){
 const req=Readable.from([Buffer.from(JSON.stringify(body))]);
 req.method=method;
 req.headers={'content-type':contentType};
 return req;
}

function response(){
 return {
  headers:{},
  setHeader(name,value){this.headers[name]=value},
  end(body){this.body=body},
  statusCode:200
 };
}

test('image generation forwards only valid requests to the local model server',async()=>{
 const previousFetch=global.fetch;
 let forwardedUrl,forwardedBody;
 global.fetch=async(url,options)=>{
  forwardedUrl=url;
  forwardedBody=JSON.parse(options.body);
  return {ok:true,status:200,json:async()=>({image:'data:image/png;base64,ZmFrZQ=='})};
 };
 try{
  const res=response();
  await generate(request({prompt:'Christmas with snow',theme:'christmas',width:1024,height:1024}),res);
  assert.equal(forwardedUrl,'http://127.0.0.1:8188/generate');
  assert.equal(forwardedBody.prompt,'Christmas with snow');
  assert.equal(JSON.parse(res.body).image,'data:image/png;base64,ZmFrZQ==');
 }finally{global.fetch=previousFetch}
});

test('image generation rejects unsupported dimensions before calling the model',async()=>{
 const previousFetch=global.fetch;
 global.fetch=()=>{throw Error('must not call the model')};
 try{
  const res=response();
  await generate(request({prompt:'A winter scene',width:1080,height:1350}),res);
  assert.equal(res.statusCode,400);
  assert.match(JSON.parse(res.body).error,/supported image format/i);
 }finally{global.fetch=previousFetch}
});

test('image generation reports when the local model service is not running',async()=>{
 const previousFetch=global.fetch;
 global.fetch=async()=>{throw Error('fetch failed: ECONNREFUSED')};
 try{
  const res=response();
  await generate(request({prompt:'A winter scene',width:1024,height:1024}),res);
  assert.equal(res.statusCode,503);
  assert.match(JSON.parse(res.body).error,/setup-local-image-ai\.ps1/);
 }finally{global.fetch=previousFetch}
});

test('image generation uses a configured cloud endpoint and bearer key',async()=>{
 const previousFetch=global.fetch;
 const previousUrl=process.env.SDM_AI_GENERATE_URL;
 const previousKey=process.env.SDM_AI_API_KEY;
 let forwardedUrl,forwardedHeaders;
 process.env.SDM_AI_GENERATE_URL='https://ai.example/generate';
 process.env.SDM_AI_API_KEY='secret-key';
 global.fetch=async(url,options)=>{
 forwardedUrl=url;
 forwardedHeaders=options.headers;
 return {ok:true,status:200,json:async()=>({image:'data:image/png;base64,Y2xvdWQ='})};
 };
 try{
 const res=response();
 await generate(request({prompt:'A summer scene',width:1024,height:1024}),res);
 assert.equal(forwardedUrl,'https://ai.example/generate');
 assert.equal(forwardedHeaders.authorization,'Bearer secret-key');
 assert.equal(JSON.parse(res.body).image,'data:image/png;base64,Y2xvdWQ=');
 }finally{
 global.fetch=previousFetch;
 if(previousUrl===undefined)delete process.env.SDM_AI_GENERATE_URL;else process.env.SDM_AI_GENERATE_URL=previousUrl;
 if(previousKey===undefined)delete process.env.SDM_AI_API_KEY;else process.env.SDM_AI_API_KEY=previousKey;
 }
});
