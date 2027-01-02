import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
import customerRequest from "../api/customer-request.js";

test("customer portal email links preserve Swedish text and encode message content",async()=>{
  const source=await readFile(new URL("../dist/app.js",import.meta.url),"utf8");
  const declaration=source.match(/^function contactMail\(subject,body\)\{.*\}$/m);
  assert.ok(declaration,"contactMail function is present");
  const contactMail=runInNewContext(declaration[0]+"\ncontactMail");
  const url=new URL(contactMail("Förslag & idé","Hej!\nBand & företag"));
  assert.equal(url.protocol,"mailto:");
  assert.equal(url.pathname,"dansmedian@gmail.com");
  assert.equal(url.searchParams.get("subject"),"Förslag & idé");
  assert.equal(url.searchParams.get("body"),"Hej!\r\nBand & företag");
  assert.deepEqual([...url.searchParams.keys()],["subject","body"]);
});

test("customer requests validate inputs and deliver privately to Discord",async()=>{
  const previous=process.env.CUSTOMER_DISCORD_WEBHOOK_URL,originalFetch=global.fetch;
  const webhook="https://discord.com/api/webhooks/123456789/fake-test-token";
  const valid={type:"design",name:"Testperson",email:"test@example.com",message:"En affisch @everyone",organization:"Testband",deadline:"Maj"};
  const call=async(body,method="POST")=>{
    const res={headers:{},setHeader(name,value){this.headers[name]=value},end(value){this.body=value}};
    await customerRequest({method,headers:{"content-type":"application/json"},body},res);
    return {status:res.statusCode,data:JSON.parse(res.body)};
  };
  let deliveries=[];
  global.fetch=async(url,options)=>{
    deliveries.push({url,body:JSON.parse(options.body)});
    return new Response(null,{status:204});
  };
  try{
    delete process.env.CUSTOMER_DISCORD_WEBHOOK_URL;
    assert.equal((await call(valid)).status,503);
    process.env.CUSTOMER_DISCORD_WEBHOOK_URL="https://example.com/api/webhooks/1/token";
    assert.equal((await call(valid)).status,503);
    process.env.CUSTOMER_DISCORD_WEBHOOK_URL=webhook;
    assert.equal((await call(valid,"GET")).status,405);
    assert.equal((await call({...valid,email:"not-an-email"})).status,400);
    assert.equal((await call({...valid,message:" ".repeat(2)})).status,400);
    assert.equal((await call({...valid,message:"x".repeat(1001)})).status,400);
    assert.equal((await call({...valid,type:"other"})).status,400);
    assert.equal(deliveries.length,0);

    assert.deepEqual(await call(valid),{status:200,data:{ok:true}});
    assert.equal(deliveries[0].url,webhook+"?wait=true");
    assert.deepEqual(deliveries[0].body.allowed_mentions,{parse:[]});
    assert.equal(deliveries[0].body.embeds[0].title,"Ny förfrågan om specialdesign");
    assert.deepEqual(deliveries[0].body.embeds[0].fields.map(field=>field.value),["Testperson","test@example.com","Testband","Maj","En affisch @everyone"]);
    assert.equal((await call({...valid,type:"suggestion"})).status,200);
    assert.equal(deliveries[1].body.embeds[0].title,"Nytt förslag");
    assert.equal(deliveries[1].body.embeds[0].fields.length,3);

    global.fetch=async()=>new Response(null,{status:429});
    assert.equal((await call(valid)).status,429);
    global.fetch=async()=>{throw new Error(webhook)};
    const failed=await call(valid);
    assert.equal(failed.status,502);
    assert.doesNotMatch(JSON.stringify(failed),/fake-test-token/);
  }finally{
    global.fetch=originalFetch;
    if(previous===undefined)delete process.env.CUSTOMER_DISCORD_WEBHOOK_URL;
    else process.env.CUSTOMER_DISCORD_WEBHOOK_URL=previous;
  }
});
