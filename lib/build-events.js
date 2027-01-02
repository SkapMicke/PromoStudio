import {readFile,writeFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";

const source=JSON.parse(await readFile(new URL("../New.json",import.meta.url),"utf8"));
const validator=runInNewContext((await readFile(new URL("../dist/import-data.js",import.meta.url),"utf8"))+"\nvalidateRows");
if(!Array.isArray(source.events)||!Array.isArray(source.bands))throw Error("New.json måste innehålla events- och bands-listor.");
if(source.stats?.events!=null&&source.stats.events!==source.events.length)throw Error("Antalet spelningar stämmer inte med stats.events.");
if(source.stats?.bands!=null&&source.stats.bands!==source.bands.length)throw Error("Antalet band stämmer inte med stats.bands.");
const bandNames=new Set(),bandIds=new Set();
const bands=source.bands.map(band=>{
  if(typeof band.id!=="string"||!band.id||bandIds.has(band.id)||typeof band.name!=="string"||!band.name.trim())throw Error("Varje band måste ha ett unikt ID och ett namn.");
  if(bandNames.has(band.name.trim().toLocaleLowerCase("sv-SE")))throw Error("Bandnamn får inte förekomma flera gånger: "+band.name);
  bandIds.add(band.id);
  bandNames.add(band.name.trim().toLocaleLowerCase("sv-SE"));
  return {id:band.id,name:band.name.trim(),website:band.website||"",calendar_url:band.calendar_url||"",source_ids:band.source_ids||[],verified_event_count:band.verified_event_count||0};
});
const ids=new Set();
const events=source.events.map(event=>{
  if(typeof event.id!=="string"||!event.id||ids.has(event.id))throw Error("Varje spelning måste ha ett unikt ID.");
  if(typeof event.band!=="string"||!bandNames.has(event.band.trim().toLocaleLowerCase("sv-SE")))throw Error("Spelningen hänvisar till ett band som saknas: "+event.band);
  ids.add(event.id);
  return {
    id:event.id,
    source_id:event.id,
    band:event.band,
    date:event.date,
    venue:event.venue||"Dansställe ej angivet",
    city:event.city,
    start_time:event.start_time||null,
    end_time:event.end_time||null,
    end_date:event.end_date||null,
    end_day_offset:event.end_day_offset??null,
    time:event.time||[event.start_time,event.end_time].filter(Boolean).join("-"),
    status:event.status==="cancelled"?"cancelled":"active",
    source_status:event.status||"",
    publication_status:event.publication_status||"",
    source_url:event.source_url||"",
    ticket_url:event.ticket_url||"",
    country:event.country||"",
    timezone:event.timezone||"",
    event_type:event.event_type||""
  };
});
validator(events);
await writeFile(new URL("../dist/spelningar-data.js",import.meta.url),"globalThis.DANSPROGRAM="+JSON.stringify({source:"New.json",year:source.year,events,bands})+";\n","utf8");
console.log(`${events.length} spelningar och ${bands.length} band förberedda från New.json.`);
