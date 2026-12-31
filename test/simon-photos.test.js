import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdtemp,mkdir,readFile,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {buildSimonPhotos} from "../lib/simon-photos.js";

test("builds one group-photo copy per band and ignores unrelated images",async t=>{
  const root=await mkdtemp(path.join(tmpdir(),"sdm-simon-test-"));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const source=path.join(root,"Bandfoton","Simonsdansmedia");
  await mkdir(path.join(source,"MickeAhlgrens"),{recursive:true});
  await mkdir(path.join(source,"NoGroup"),{recursive:true});
  await mkdir(path.join(root,"dist"));
  await writeFile(path.join(source,"MickeAhlgrens","grupp.jpg"),"group image");
  await writeFile(path.join(source,"MickeAhlgrens","portratt.jpg"),"unrelated image");
  await writeFile(path.join(source,"NoGroup","foto.png"),"no group image");

  const expected={photos:1,sources:[{band:"MickeAhlgrens",filename:"MickeAhlgrens/grupp.jpg"}]};
  assert.deepEqual(await buildSimonPhotos(root),expected);
  const manifestText=await readFile(path.join(root,"dist","simonphotos-data.js"),"utf8");
  const manifest=JSON.parse(manifestText.slice("globalThis.SIMONPHOTOS=".length,-2));
  assert.deepEqual(Object.keys(manifest.bands),["mickeahlgrens"]);
  const copied=path.join(root,"dist",manifest.bands.mickeahlgrens);
  assert.equal(await readFile(copied,"utf8"),"group image");
  assert.deepEqual(await buildSimonPhotos(root),expected);
});

test("maps the supplied Wahlströms photo to its band profile",async()=>{
  const text=await readFile(new URL("../dist/simonphotos-data.js",import.meta.url),"utf8");
  const manifest=JSON.parse(text.slice("globalThis.SIMONPHOTOS=".length,-2));
  const photo=manifest.bands.wahlstroms;
  assert.equal(photo,"simonphotos/wahlströms.png");
  const bytes=await readFile(new URL("../dist/"+photo,import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"),manifest.files[photo]);
});

test("keeps generated photo mappings when their original folder is unavailable",async t=>{
  const root=await mkdtemp(path.join(tmpdir(),"sdm-simon-photo-preserve-"));
  t.after(()=>rm(root,{recursive:true,force:true}));
  await mkdir(path.join(root,"Bandfoton"));
  await mkdir(path.join(root,"dist"));
  const manifest={bands:{wahlstroms:"simonphotos/wahlströms.png"},files:{},sources:[{band:"Wahlströms",filename:"Wahlströms/grupp.png"}]};
  const manifestPath=path.join(root,"dist","simonphotos-data.js");
  const contents="globalThis.SIMONPHOTOS="+JSON.stringify(manifest)+";\n";
  await writeFile(manifestPath,contents);

  assert.deepEqual(await buildSimonPhotos(root),{photos:1,sources:manifest.sources});
  assert.equal(await readFile(manifestPath,"utf8"),contents);
});
