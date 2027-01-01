import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,readFile,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {buildSourceInfo} from "../lib/source-info.js";

test("indexes event pages and the exact selected image sources",async t=>{
  const root=await mkdtemp(path.join(tmpdir(),"sdm-source-info-test-"));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const bandfoton=path.join(root,"Bandfoton");
  const simonDir=path.join(bandfoton,"Simonsdansmedia","Testband");
  await mkdir(simonDir,{recursive:true});
  await mkdir(path.join(root,"dist"));
  for(const part of ["SDM-Pressmaterial-20271","SDM-Pressmaterial-20272","SDM-Pressmaterial-20273"]){
    await mkdir(path.join(bandfoton,part),{recursive:true});
  }
  const pressDir=path.join(bandfoton,"SDM-Pressmaterial-20271","Testband");
  await mkdir(pressDir);
  await writeFile(path.join(pressDir,"KALLOR.json"),JSON.stringify({band:"Testband",files:[
    {file:"Pressbilder/press.jpg",category:"Pressbilder",explicit_press:true,source_page:"https://source.example/press",download_url:"https://source.example/press.jpg"},
    {file:"Logotyper/logo.png",category:"Logotyper",explicit_press:true,source_page:"https://source.example/logo"},
    {file:"Logotyper/alternativ.jpg",category:"Logotyper",explicit_press:true,source_page:"https://source.example/alternate"},
    {file:"Logotyper/user.jpg",category:"Logotyper",user_authorized:true},
    {file:"Pressbilder/unconfirmed.jpg",category:"Pressbilder",explicit_press:false,source_page:"https://source.example/unused"}
  ]}));
  await writeFile(path.join(simonDir,"testgrupp.jpg"),"group photo");
  await writeFile(path.join(root,"New.json"),JSON.stringify({
    researched_at:"2026-12-31",year:2027,bands:[{name:"Testband"}],
    sources:[{id:"ticket",url:"https://ticket.example/event"}],
    events:[{band:"Testband",source_url:"https://testband.example/events",source_urls:["https://organizer.example/event"],source_ids:["ticket"]}]
  }));

  assert.deepEqual(await buildSourceInfo(root),{events:1,pressImages:4,simonPhotos:1});
  const text=await readFile(path.join(root,"dist","source-info-data.js"),"utf8");
  const info=JSON.parse(text.slice("globalThis.SOURCEINFO=".length,-2));
  assert.equal(info.events.provider,"New.json");
  assert.equal(info.events.retrievedOn,"2026-12-31");
  assert.deepEqual(info.events.pages,["https://organizer.example/event","https://testband.example/events","https://ticket.example/event"]);
  assert.deepEqual(info.pressImages.map(image=>image.filename),["logo.png","alternativ.jpg","user.jpg","press.jpg"]);
  assert.match(info.pressImages.find(image=>image.filename==="user.jpg").origin,/användaren/);
  assert.equal(info.pressImages.find(image=>image.kind==="Pressbild").downloadUrl,"https://source.example/press.jpg");
  assert.deepEqual(info.simonPhotos,[{band:"Testband",filename:"Testband/testgrupp.jpg"}]);
});
