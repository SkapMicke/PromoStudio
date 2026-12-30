import {lstat,mkdir,readFile,readdir,writeFile} from "node:fs/promises";
import path from "node:path";
import {selectMaterial,selectMaterials} from "./press-material.js";
import {buildSimonPhotos} from "./simon-photos.js";

const prefix="globalThis.SOURCEINFO=";
const parts=["SDM-Pressmaterial-20271","SDM-Pressmaterial-20272","SDM-Pressmaterial-20273"];

function safeUrl(value){
  if(typeof value!=="string")return null;
  try{
    const url=new URL(value);
    return url.protocol==="http:"||url.protocol==="https:"?url.href:null;
  }catch{return null}
}

export async function buildSourceInfo(root){
  const source=JSON.parse(await readFile(path.join(root,"SDM-Danslogen-Spelningar-2027.json"),"utf8"));
  if(source.source!=="Danslogen"||!Array.isArray(source.events))throw Error("Spelprogrammet saknar giltig Danslogen-källa.");
  const bandNames=new Set(source.events.map(event=>event.band.trim()));
  const seen=new Set(),pressImages=[];
  const bandfoton=path.join(root,"Bandfoton");
  if((await lstat(bandfoton)).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+bandfoton);
  for(const part of parts){
    const base=path.join(bandfoton,part);
    if((await lstat(base)).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+base);
    for(const entry of await readdir(base,{withFileTypes:true})){
      if(!entry.isDirectory()||!bandNames.has(entry.name))continue;
      if(seen.has(entry.name))throw Error("Bandet finns i flera pressmappar: "+entry.name);
      seen.add(entry.name);
      const dir=path.join(base,entry.name),manifest=path.join(dir,"KALLOR.json");
      if((await lstat(dir)).isSymbolicLink()||(await lstat(manifest)).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+dir);
      const info=JSON.parse(await readFile(manifest,"utf8"));
      if(info.band!==entry.name||!Array.isArray(info.files))throw Error("Ogiltig källinformation för "+entry.name);
      for(const [kind,category] of [["photo","Pressbilder"],["logo","Logotyper"]]){
        const selected=kind==="logo"?selectMaterials(info.files,category):[selectMaterial(info.files,category)].filter(Boolean);
        for(const material of selected)pressImages.push({
          band:entry.name,
          kind:kind==="photo"?"Pressbild":"Logotyp",
          filename:material.file.split("/").pop(),
          sourcePage:safeUrl(material.source_page),
          downloadUrl:safeUrl(material.download_url)
        });
      }
    }
  }
  pressImages.sort((a,b)=>a.band.localeCompare(b.band,"sv")||a.kind.localeCompare(b.kind,"sv"));

  const simon=await buildSimonPhotos(root);
  const eventPages=new Set(source.events.map(event=>safeUrl(event.source_url)).filter(Boolean));
  const mainPage=safeUrl(source.source_url);
  if(mainPage)eventPages.add(mainPage);
  const data={
    events:{
      provider:source.source,
      url:mainPage,
      retrievedOn:source.retrieved_on||null,
      year:source.year,
      count:source.events.length,
      pages:[...eventPages].sort()
    },
    pressImages,
    simonPhotos:simon.sources
  };
  const output=path.join(root,"dist");
  if((await lstat(output)).isSymbolicLink())throw Error("Symboliska länkar stöds inte: "+output);
  await mkdir(output,{recursive:true});
  await writeFile(path.join(output,"source-info-data.js"),prefix+JSON.stringify(data)+";\n","utf8");
  return {events:data.events.count,pressImages:pressImages.length,simonPhotos:data.simonPhotos.length};
}
