import test from "node:test";
import assert from "node:assert/strict";
import siteActivity from "../api/site-activity.js";

test("site activity routes visits and image downloads to separate private webhooks",async()=>{
  const previousDownload=process.env.DISCORD_DOWNLOAD_WEBHOOK_URL,previousVisit=process.env.DISCORD_VISIT_WEBHOOK_URL,originalFetch=global.fetch;
  const downloadWebhook="https://discord.com/api/webhooks/123456789/download-token";
  const visitWebhook="https://discord.com/api/webhooks/987654321/visit-token";
  const deliveries=[];
  const call=async(body,method="POST",contentType="application/json")=>{
    const res={headers:{},setHeader(name,value){this.headers[name]=value},end(value){this.body=value}};
    await siteActivity({method,headers:{"content-type":contentType},body},res);
    return {status:res.statusCode,data:JSON.parse(res.body)};
  };
  global.fetch=async(url,options)=>{
    deliveries.push({url,body:JSON.parse(options.body)});
    return new Response(null,{status:204});
  };
  try{
    delete process.env.DISCORD_DOWNLOAD_WEBHOOK_URL;
    delete process.env.DISCORD_VISIT_WEBHOOK_URL;
    assert.equal((await call({type:"download",image:"poster"})).status,503);
    assert.equal((await call({type:"visit",page:"overview"})).status,503);

    process.env.DISCORD_DOWNLOAD_WEBHOOK_URL=downloadWebhook;
    process.env.DISCORD_VISIT_WEBHOOK_URL=visitWebhook;
    assert.equal((await call({type:"download",image:"poster",band:"Sounders",date:"2027-01-27"})).status,200);
    assert.equal((await call({type:"visit",page:"organizers"})).status,200);
    assert.equal(deliveries[0].url,downloadWebhook+"?wait=true");
    assert.equal(deliveries[0].body.embeds[0].title,"Bildnedladdning");
    assert.deepEqual(deliveries[0].body.embeds[0].fields.map(field=>field.value),["Reklamaffisch","Sounders","2027-01-27"]);
    assert.equal(deliveries[1].url,visitWebhook+"?wait=true");
    assert.equal(deliveries[1].body.embeds[0].title,"Besök över 10 sekunder");
    assert.equal(deliveries[1].body.embeds[0].fields[0].value,"organizers");
    assert.deepEqual(deliveries[0].body.allowed_mentions,{parse:[]});
    assert.doesNotMatch(JSON.stringify(deliveries),/ip|email|cookie/i);

    assert.equal((await call({type:"visit",page:"/account?email=private@example.com"})).status,400);
    assert.equal((await call({type:"download",image:"unknown"})).status,400);
    assert.equal((await call({type:"visit",page:"overview"},"GET")).status,405);
    assert.equal((await call({type:"visit",page:"overview"},"POST","text/plain")).status,415);
    assert.equal(deliveries.length,2);
  }finally{
    global.fetch=originalFetch;
    if(previousDownload===undefined)delete process.env.DISCORD_DOWNLOAD_WEBHOOK_URL;
    else process.env.DISCORD_DOWNLOAD_WEBHOOK_URL=previousDownload;
    if(previousVisit===undefined)delete process.env.DISCORD_VISIT_WEBHOOK_URL;
    else process.env.DISCORD_VISIT_WEBHOOK_URL=previousVisit;
  }
});
