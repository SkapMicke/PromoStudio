import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,readFile,rm,writeFile,stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {buildPressMaterial,selectMaterial} from "../lib/press-material.js";

test("selects only confirmed press assets and prefers a PNG logo",()=>{
  const files=[
    {file:"Presentationsmaterial_EJ_bekraftat_press/image.jpg",category:"Presentationsmaterial_EJ_bekraftat_press",explicit_press:false},
    {file:"Pressbilder/image.jpg",category:"Pressbilder",explicit_press:true},
    {file:"Logotyper/logo.jpg",category:"Logotyper",explicit_press:true},
    {file:"Logotyper/logo.png",category:"Logotyper",explicit_press:true}
  ];
  assert.equal(selectMaterial(files,"Pressbilder").file,"Pressbilder/image.jpg");
  assert.equal(selectMaterial(files,"Logotyper").file,"Logotyper/logo.png");
  assert.equal(selectMaterial(files.slice(0,1),"Pressbilder"),undefined);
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
  await writeFile(path.join(root,"SDM-Danslogen-Spelningar-2027.json"),JSON.stringify({events:[{band:"Testband"},{band:"Saknas"}]}));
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
