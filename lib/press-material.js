import {createHash,randomUUID} from "node:crypto";
import {constants} from "node:fs";
import {copyFile,lstat,mkdir,readFile,readdir,rename,unlink,writeFile} from "node:fs/promises";
import path from "node:path";

const prefix="globalThis.PRESSMATERIAL=";
const allowed=/^pressmaterial-auto\/(?:photo|logo)-[0-9a-f]+-[a-f0-9]{64}\.(?:jpg|jpeg|png|webp)$/;
const formats=/\.(?:jpg|jpeg|png|webp)$/i;

export function selectMaterials(files,category){
  return files.filter(f=>(f.category===category||(f.user_authorized===true&&["Presentationsmaterial_EJ_bekraftat_press","Affischer_och_pressdokument"].includes(f.category)&&(f.material_kind||"photo")===(category==="Logotyper"?"logo":"photo")))&&(f.explicit_press===true||f.user_authorized===true||["CC-BY-2.0","CC-BY-SA-4.0"].includes(f.license?.id))&&typeof f.file==="string"&&formats.test(f.file));
}
export function selectPhotoMaterials(files){
  const all=selectMaterials(files,"Pressbilder"),candidates=[...all.filter(f=>f.category==="Pressbilder"),...all.filter(f=>f.category!=="Pressbilder")],selected=candidates[0];
  return selected?[selected,...candidates.slice(1).filter(item=>item.user_authorized===true||item.license?.id==="CC-BY-SA-4.0")]:[];
}
export function selectMaterial(files,category){
  const candidates=selectMaterials(files,category);
  return category==="Logotyper"?candidates.find(f=>/\.png$/i.test(f.file))||candidates[0]:candidates[0];
}

async function digest(file){return createHash("sha256").update(await readFile(file)).digest("hex")}
async function writeManifest(file,manifest){
  const temp=file+"."+randomUUID()+".tmp";
  await writeFile(temp,prefix+JSON.stringify(manifest)+";\n",{encoding:"utf8",flag:"wx"});
  try{await rename(temp,file)}catch(error){await unlink(temp);throw error}
}
async function existingManifest(file){
  let text;
  try{text=await readFile(file,"utf8")}catch(error){if(error.code==="ENOENT")return {files:{}};throw error}
  if(!text.startsWith(prefix)||!text.endsWith(";\n"))throw Error("Den befintliga pressmaterialförteckningen har ett okänt format.");
  const manifest=JSON.parse(text.slice(prefix.length,-2));
  if(!manifest.files||typeof manifest.files!=="object")throw Error("Pressmaterialförteckningen saknar filinformation.");
  for(const [name,hash] of Object.entries(manifest.files))if(!allowed.test(name)||!/^[a-f0-9]{64}$/.test(hash))throw Error("Ogiltig sökväg i pressmaterialförteckningen.");
  return manifest;
}

export async function buildPressMaterial(root){
  const output=path.join(root,"dist"), manifestPath=path.join(output,"pressmaterial-data.js");
  for(const dir of [output,path.join(root,"Bandfoton")])if((await lstat(dir)).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+dir);
  const source=JSON.parse(await readFile(path.join(root,"New.json"),"utf8"));
  if(!Array.isArray(source.events)||!Array.isArray(source.bands))throw Error("New.json måste innehålla events- och bands-listor.");
  const names=new Set([...source.events.map(e=>e.band.trim()),...source.bands.map(b=>b.name.trim())]);
  try{
    const archived=JSON.parse(await readFile(path.join(root,"SDM-Danslogen-Spelningar-2027.json"),"utf8"));
    for(const event of archived.events||[])if(typeof event.band==="string")names.add(event.band.trim());
  }catch(error){if(error.code!=="ENOENT")throw error}
  const previous=await existingManifest(manifestPath);
  const bands={}, files={}, pending=[], seen=new Set();
  for(const part of ["SDM-Pressmaterial-20271","SDM-Pressmaterial-20272","SDM-Pressmaterial-20273"]){
    const base=path.join(root,"Bandfoton",part);
    for(const entry of await readdir(base,{withFileTypes:true})){
      if(!entry.isDirectory())continue;
      const band=entry.name,dir=path.join(base,band);
      if(!names.has(band))continue;
      if(seen.has(band))throw Error("Bandet finns i flera pressmappar: "+band);
      seen.add(band);
      const info=JSON.parse(await readFile(path.join(dir,"KALLOR.json"),"utf8"));
      if(info.band!==band||!Array.isArray(info.files))throw Error("Ogiltig källinformation för "+band);
      const result={};
      for(const [kind,category] of [["photo","Pressbilder"],["logo","Logotyper"]]){
        const selected=kind==="photo"?selectPhotoMaterials(info.files)[0]:selectMaterial(info.files,category);
        if(!selected)continue;
        const materials=kind==="logo"?[selected,...selectMaterials(info.files,category).filter(item=>item!==selected)]:selectPhotoMaterials(info.files);
        if(kind==="logo")result.logos=[];
        else result.photos=[];
        for(const material of materials){
        const parts=material.file.split("/");
        if(parts.length!==2||parts[0]!==material.category||!parts[1]||parts[1]==="."||parts[1]===".."||/[\\:]/.test(parts[1]))throw Error("Ogiltig materialsökväg för "+band);
        const folder=path.join(dir,material.category),sourceFile=path.join(folder,parts[1]);
        for(const target of [base,dir,folder,sourceFile])if((await lstat(target)).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+target);
        if(!(await lstat(sourceFile)).isFile())throw Error("Materialet är inte en fil: "+sourceFile);
        const hash=await digest(sourceFile);
        const relative="pressmaterial-auto/"+kind+"-"+Buffer.from(band,"utf8").toString("hex")+"-"+hash+path.extname(parts[1]).toLowerCase();
        files[relative]=hash;
        let photoCredit;
        if(material.license?.id==="CC-BY-2.0"||material.license?.id==="CC-BY-SA-4.0"){
            const license=material.license;
            if(kind!=="photo"||!license.author||!license.changes||!/^https:\/\/commons\.wikimedia\.org\/\?curid=\d+$/.test(license.source))throw Error("Bildens licensuppgifter saknas eller är ogiltiga för "+band);
            photoCredit={author:license.author,changes:license.changes,source:license.source,id:license.id};
        }else if(kind==="photo"&&material.photo_credit){
          photoCredit={author:material.photo_credit,changes:"Används med tillstånd",source:material.source_page,id:"PERMISSION"};
        }
        if(material===selected){
          result[kind]=relative;
          if(photoCredit)result.photoCredit=photoCredit;
          if(kind==="photo"&&material.display_name)result.photoLabel=material.display_name;
        }
        if(kind==="photo")result.photos.push({name:material.display_name||parts[1],src:relative,...(photoCredit?{photoCredit}:{})});
        if(kind==="logo")result.logos.push({name:parts[1],src:relative});
        pending.push({sourceFile,destination:path.join(output,...relative.split("/")),relative,hash});
        }
      }
      if(result.photo||result.logo)bands[band.toLowerCase()]=result;
    }
  }
  await mkdir(path.join(output,"pressmaterial-auto"),{recursive:true});
  if((await lstat(path.join(output,"pressmaterial-auto"))).isSymbolicLink())throw Error("Symboliska länkar stöds inte för utmatningsmappen.");
  for(const [relative,hash] of Object.entries(previous.files)){
    if(files[relative])continue;
    const file=path.join(output,...relative.split("/"));
    let stat;
    try{stat=await lstat(file)}catch(error){if(error.code==="ENOENT")continue;throw error}
    if(!stat.isFile()||stat.isSymbolicLink()||await digest(file)!==hash)throw Error("Tidigare genererad bild har ändrats: "+file);
  }
  for(const item of pending){
    let stat;
    try{stat=await lstat(item.destination)}catch(error){if(error.code!=="ENOENT")throw error}
    if(stat){
      if(!stat.isFile()||stat.isSymbolicLink()||await digest(item.destination)!==item.hash)throw Error("Befintlig bild har ändrats eller skapats separat: "+item.destination);
    }else await copyFile(item.sourceFile,item.destination,constants.COPYFILE_EXCL);
  }
  await writeManifest(manifestPath,{bands,files:{...previous.files,...files}});
  for(const [relative,hash] of Object.entries(previous.files)){
    if(files[relative])continue;
    const file=path.join(output,...relative.split("/"));
    let stat;
    try{stat=await lstat(file)}catch(error){if(error.code==="ENOENT")continue;throw error}
    if(!stat.isFile()||stat.isSymbolicLink()||await digest(file)!==hash)throw Error("Tidigare genererad bild har ändrats: "+file);
    await unlink(file);
  }
  await writeManifest(manifestPath,{bands,files});
  return {photos:Object.values(bands).filter(b=>b.photo).length,logos:Object.values(bands).filter(b=>b.logo).length};
}
