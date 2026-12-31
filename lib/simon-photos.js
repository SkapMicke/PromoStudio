import {createHash,randomUUID} from "node:crypto";
import {constants} from "node:fs";
import {copyFile,lstat,mkdir,readdir,readFile,rename,unlink,writeFile} from "node:fs/promises";
import path from "node:path";

const prefix="globalThis.SIMONPHOTOS=";
const imageFormats=/\.(?:jpg|jpeg|png|webp)$/i;
const groupPhoto=/grupp|group/i;

function bandKey(name){
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
}

async function digest(file){
  return createHash("sha256").update(await readFile(file)).digest("hex");
}

async function findGroupPhotos(dir,relative=""){
  const photos=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const name=path.join(relative,entry.name);
    const file=path.join(dir,entry.name);
    const info=await lstat(file);
    if(info.isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+file);
    if(info.isDirectory())photos.push(...await findGroupPhotos(file,name));
    else if(info.isFile()&&imageFormats.test(entry.name)&&groupPhoto.test(entry.name))photos.push(name);
  }
  return photos;
}

export async function buildSimonPhotos(root){
  const source=path.join(root,"Bandfoton","Simonsdansmedia");
  const output=path.join(root,"dist");
  const manifestPath=path.join(output,"simonphotos-data.js");
  if((await lstat(path.join(root,"Bandfoton"))).isSymbolicLink())throw Error("Symboliska länkar stöds inte: Bandfoton");
  if((await lstat(output)).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+output);

  let previous;
  try{
    if((await lstat(manifestPath)).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+manifestPath);
    previous=await readFile(manifestPath,"utf8");
  }catch(error){if(error.code!=="ENOENT")throw error}
  if(previous!==undefined&&(!previous.startsWith(prefix)||!previous.endsWith(";\n")))throw Error("Den befintliga Simon-bildförteckningen har ett okänt format.");

  let sourceInfo;
  try{sourceInfo=await lstat(source)}catch(error){if(error.code!=="ENOENT")throw error}
  if(sourceInfo?.isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+source);
  if(sourceInfo&&!sourceInfo.isDirectory())throw Error("Bildkällan är inte en mapp: "+source);
  if(!sourceInfo&&previous!==undefined){
    const manifest=JSON.parse(previous.slice(prefix.length,-2));
    if(!manifest.bands||typeof manifest.bands!=="object"||!Array.isArray(manifest.sources))throw Error("Den befintliga Simon-bildförteckningen saknar filinformation.");
    if(Object.keys(manifest.bands).length)return {photos:Object.keys(manifest.bands).length,sources:manifest.sources};
  }

  const bands={},files={},sources=[];
  if(sourceInfo){
    for(const entry of await readdir(source,{withFileTypes:true})){
      const bandDir=path.join(source,entry.name);
      const bandInfo=await lstat(bandDir);
      if(bandInfo.isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+bandDir);
      if(!bandInfo.isDirectory())continue;
      const key=bandKey(entry.name);
      const photos=(await findGroupPhotos(bandDir)).sort();
      if(!photos.length)continue;
      if(bands[key])throw Error("Flera bildmappar matchar bandet "+entry.name+".");

      const selected=photos[0];
      const sourceFile=path.join(bandDir,selected);
      const hash=await digest(sourceFile);
      const relative="simonphotos/"+key+"-"+hash+path.extname(selected).toLowerCase();
      const destination=path.join(output,...relative.split("/"));
      await mkdir(path.dirname(destination),{recursive:true});
      if((await lstat(path.dirname(destination))).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+path.dirname(destination));
      try{
        await copyFile(sourceFile,destination,constants.COPYFILE_EXCL);
      }catch(error){
        if(error.code!=="EEXIST")throw error;
        if((await lstat(destination)).isSymbolicLink()||await digest(destination)!==hash)throw Error("Befintlig Simon-bild har ändrats: "+destination);
      }
      bands[key]=relative;
      files[relative]=hash;
      sources.push({band:entry.name,filename:path.join(entry.name,selected).split(path.sep).join("/")});
    }
  }

  sources.sort((a,b)=>a.band.localeCompare(b.band,"sv"));
  const temp=manifestPath+"."+randomUUID()+".tmp";
  await writeFile(temp,prefix+JSON.stringify({bands,files,sources})+";\n",{encoding:"utf8",flag:"wx"});
  try{await rename(temp,manifestPath)}catch(error){await unlink(temp);throw error}
  return {photos:Object.keys(bands).length,sources};
}
