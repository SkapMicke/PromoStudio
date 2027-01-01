import {lstat,mkdir,readFile,readdir,writeFile} from "node:fs/promises";
import path from "node:path";
import {selectPhotoMaterials,selectMaterials} from "./press-material.js";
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

export async function buildSourceInfo(root,{simonSources}={}){
  const source=JSON.parse(await readFile(path.join(root,"New.json"),"utf8"));
  if(!Array.isArray(source.events)||!Array.isArray(source.bands))throw Error("New.json måste innehålla events- och bands-listor.");
  const bandNames=new Set([...source.events.map(event=>event.band.trim()),...source.bands.map(band=>band.name.trim())]);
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
        const selected=kind==="logo"?selectMaterials(info.files,category):selectPhotoMaterials(info.files);
        for(const material of selected)pressImages.push({
          band:entry.name,
          kind:kind==="photo"?(material.explicit_press===true?"Pressbild":"Bandbild"):"Logotyp",
          filename:material.file.split("/").pop(),
          sourcePage:safeUrl(material.source_page),
          downloadUrl:safeUrl(material.download_url),
          ...(["CC-BY-2.0","CC-BY-SA-4.0"].includes(material.license?.id)?{credit:material.license}:material.photo_credit?{credit:{author:material.photo_credit,changes:"Används med tillstånd",source:material.source_page,id:"PERMISSION"}}:{}),
          ...(material.user_authorized===true?{origin:"Användningsrätt bekräftad av användaren."}:{})
        });
      }
    }
  }
  pressImages.sort((a,b)=>a.band.localeCompare(b.band,"sv")||a.kind.localeCompare(b.kind,"sv"));

  const simon=simonSources?{sources:simonSources}:await buildSimonPhotos(root);
  const eventPages=new Set(source.events.flatMap(event=>[event.source_url,...(event.source_urls||[])].map(safeUrl)).filter(Boolean));
  const sourceById=new Map((source.sources||[]).map(item=>[item.id,item]));
  for(const event of source.events){
    for(const id of event.source_ids||[]){
      const url=safeUrl(sourceById.get(id)?.url);
      if(url)eventPages.add(url);
    }
  }
  const mainPage=safeUrl(source.source_url);
  if(mainPage)eventPages.add(mainPage);
  const data={
    events:{
      provider:"New.json",
      url:mainPage,
      retrievedOn:source.researched_at||source.retrieved_on||null,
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
