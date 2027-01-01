import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,readFile,rm,writeFile,stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {buildPressMaterial,selectMaterial} from "../lib/press-material.js";

test("selects confirmed press or user-authorized assets and prefers a PNG logo",()=>{
  const files=[
    {file:"Presentationsmaterial_EJ_bekraftat_press/image.jpg",category:"Presentationsmaterial_EJ_bekraftat_press",explicit_press:false},
    {file:"Pressbilder/image.jpg",category:"Pressbilder",explicit_press:true},
    {file:"Logotyper/logo.jpg",category:"Logotyper",explicit_press:true},
    {file:"Logotyper/logo.png",category:"Logotyper",explicit_press:true}
  ];
  assert.equal(selectMaterial(files,"Pressbilder").file,"Pressbilder/image.jpg");
  assert.equal(selectMaterial(files,"Logotyper").file,"Logotyper/logo.png");
  assert.equal(selectMaterial(files.slice(0,1),"Pressbilder"),undefined);
  assert.equal(selectMaterial([{file:"Pressbilder/user.jpg",category:"Pressbilder",user_authorized:true}],"Pressbilder").file,"Pressbilder/user.jpg");
  assert.equal(selectMaterial([{file:"Pressbilder/user.jpg",category:"Pressbilder",user_authorized:false}],"Pressbilder"),undefined);
  assert.equal(selectMaterial([{file:"Pressbilder/free.jpg",category:"Pressbilder",license:{id:"CC-BY-2.0"}}],"Pressbilder").file,"Pressbilder/free.jpg");
});

test("uses the supplied PNG as Blender's user-authorized logo",async()=>{
  const dir=path.join(process.cwd(),"Bandfoton","SDM-Pressmaterial-20271","Blender");
  const info=JSON.parse(await readFile(path.join(dir,"KALLOR.json"),"utf8"));
  const logo=selectMaterial(info.files,"Logotyper");
  assert.equal(logo.file,"Logotyper/logotyp.png");
  assert.equal(logo.user_authorized,true);
  assert.equal((await stat(path.join(dir,logo.file))).size,logo.bytes);
});

test("records attribution for licensed photos and rejects missing credit",async t=>{
  const root=await mkdtemp(path.join(tmpdir(),"sdm-press-license-test-"));
  t.after(()=>rm(root,{recursive:true,force:true}));
  await mkdir(path.join(root,"dist"));
  for(const name of ["SDM-Pressmaterial-20271","SDM-Pressmaterial-20272","SDM-Pressmaterial-20273"])await mkdir(path.join(root,"Bandfoton",name),{recursive:true});
  const dir=path.join(root,"Bandfoton","SDM-Pressmaterial-20271","Testband");
  await mkdir(path.join(dir,"Pressbilder"),{recursive:true});
  await writeFile(path.join(root,"New.json"),JSON.stringify({events:[{band:"Testband"}],bands:[{name:"Testband"}]}));
  await writeFile(path.join(dir,"Pressbilder","foto.jpg"),"photo");
  const license={id:"CC-BY-2.0",author:"Fotograf",changes:"Beskuren",source:"https://commons.wikimedia.org/?curid=123"};
  const manifest=()=>writeFile(path.join(dir,"KALLOR.json"),JSON.stringify({band:"Testband",files:[{file:"Pressbilder/foto.jpg",category:"Pressbilder",license}]}));
  await manifest();await buildPressMaterial(root);
  const text=await readFile(path.join(root,"dist","pressmaterial-data.js"),"utf8");
  const data=JSON.parse(text.slice("globalThis.PRESSMATERIAL=".length,-2));
  assert.deepEqual(data.bands.testband.photoCredit,{author:license.author,changes:license.changes,source:license.source,id:license.id});
  license.author="";await manifest();
  await assert.rejects(buildPressMaterial(root),/licensuppgifter/);
});

test("keeps the original photo and exposes authorized alternatives with their own credits",async t=>{
  const root=await mkdtemp(path.join(tmpdir(),"sdm-photo-variants-"));
  t.after(()=>rm(root,{recursive:true,force:true}));
  await mkdir(path.join(root,"dist"));
  for(const name of ["SDM-Pressmaterial-20271","SDM-Pressmaterial-20272","SDM-Pressmaterial-20273"])await mkdir(path.join(root,"Bandfoton",name),{recursive:true});
  const dir=path.join(root,"Bandfoton","SDM-Pressmaterial-20271","Testband");
  await mkdir(path.join(dir,"Pressbilder"),{recursive:true});
  await mkdir(path.join(dir,"Presentationsmaterial_EJ_bekraftat_press"));
  await writeFile(path.join(root,"New.json"),JSON.stringify({events:[{band:"Testband"}],bands:[{name:"Testband"}]}));
  for(const [folder,name] of [["Pressbilder","first.jpg"],["Pressbilder","commons.jpg"],["Presentationsmaterial_EJ_bekraftat_press","second.jpg"]])await writeFile(path.join(dir,folder,name),name);
  const license={id:"CC-BY-SA-4.0",author:"Fotograf",changes:"Beskuren",source:"https://commons.wikimedia.org/?curid=123"};
  await writeFile(path.join(dir,"KALLOR.json"),JSON.stringify({band:"Testband",files:[
    {file:"Presentationsmaterial_EJ_bekraftat_press/second.jpg",category:"Presentationsmaterial_EJ_bekraftat_press",user_authorized:true},
    {file:"Pressbilder/first.jpg",category:"Pressbilder",explicit_press:true},
    {file:"Pressbilder/commons.jpg",category:"Pressbilder",license},
    {file:"Presentationsmaterial_EJ_bekraftat_press/no.jpg",category:"Presentationsmaterial_EJ_bekraftat_press"}
  ]}));
  await buildPressMaterial(root);
  const text=await readFile(path.join(root,"dist","pressmaterial-data.js"),"utf8");
  const band=JSON.parse(text.slice("globalThis.PRESSMATERIAL=".length,-2)).bands.testband;
  assert.deepEqual(band.photos.map(item=>item.name),["first.jpg","commons.jpg","second.jpg"]);
  assert.equal(band.photo,band.photos[0].src);
  assert.equal(band.photoCredit,undefined);
  assert.equal(band.photos[1].photoCredit.id,"CC-BY-SA-4.0");
  assert.equal(band.photos[2].photoCredit,undefined);
});

test("builds and updates copies without changing original or modified files",async t=>{
  const root=await mkdtemp(path.join(tmpdir(),"sdm-press-test-"));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const base=path.join(root,"Bandfoton");
  await mkdir(path.join(root,"dist"));
  for(const name of ["SDM-Pressmaterial-20271","SDM-Pressmaterial-20272","SDM-Pressmaterial-20273"])await mkdir(path.join(base,name),{recursive:true});
  const dir=path.join(base,"SDM-Pressmaterial-20271","Testband");
  await mkdir(path.join(dir,"Pressbilder"),{recursive:true});
  await mkdir(path.join(dir,"Logotyper"));
  await writeFile(path.join(root,"New.json"),JSON.stringify({events:[{band:"Testband"},{band:"Saknas"}],bands:[{name:"Testband"},{name:"Saknas"}]}));
  await writeFile(path.join(dir,"KALLOR.json"),JSON.stringify({band:"Testband",files:[
    {file:"Pressbilder/bild.jpg",category:"Pressbilder",explicit_press:true},
    {file:"Logotyper/logo.jpg",category:"Logotyper",explicit_press:true},
    {file:"Logotyper/logo.png",category:"Logotyper",explicit_press:true},
    {file:"Logotyper/unconfirmed.png",category:"Logotyper",explicit_press:false},
    {file:"Presentationsmaterial_EJ_bekraftat_press/ej.jpg",category:"Presentationsmaterial_EJ_bekraftat_press",explicit_press:false}
  ]}));
  const original=path.join(dir,"Pressbilder","bild.jpg");
  await writeFile(original,"original");
  await writeFile(path.join(dir,"Logotyper","logo.png"),"logo");
  await writeFile(path.join(dir,"Logotyper","logo.jpg"),"alternate logo");
  assert.deepEqual(await buildPressMaterial(root),{photos:1,logos:1});
  const readManifest=async()=>JSON.parse((await readFile(path.join(root,"dist","pressmaterial-data.js"),"utf8")).slice("globalThis.PRESSMATERIAL=".length,-2));
  const first=await readManifest();
  assert.deepEqual(first.bands.testband.logos.map(item=>item.name),["logo.png","logo.jpg"]);
  assert.equal(first.bands.testband.logo,first.bands.testband.logos[0].src);
  assert.equal(await readFile(path.join(root,"dist",first.bands.testband.logos[1].src),"utf8"),"alternate logo");
  const old=path.join(root,"dist",first.bands.testband.photo);
  assert.equal(await readFile(old,"utf8"),"original");
  assert.equal(first.bands.saknas,undefined);
  await writeFile(original,"updated");
  await buildPressMaterial(root);
  const updated=await readManifest(), current=path.join(root,"dist",updated.bands.testband.photo);
  await assert.rejects(stat(old),{code:"ENOENT"});
  assert.equal(await readFile(current,"utf8"),"updated");
  await writeFile(current,"user change");
  await writeFile(original,"next update");
  await assert.rejects(buildPressMaterial(root),/ändrats/);
  assert.equal(await readFile(current,"utf8"),"user change");
  assert.equal(await readFile(original,"utf8"),"next update");
});
