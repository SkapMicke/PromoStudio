import {readFile,writeFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";

const source=JSON.parse(await readFile(new URL("../SDM-Danslogen-Spelningar-2027.json",import.meta.url),"utf8"));
const validator=runInNewContext((await readFile(new URL("../dist/import-data.js",import.meta.url),"utf8"))+"\nvalidateRows");
if(source.source!=="Danslogen"||!Array.isArray(source.events))throw Error("Filen måste vara en Danslogen-JSON med en events-lista.");
validator(source);
const ids=new Set();
const events=source.events.map(event=>{
  if(typeof event.id!=="string"||!event.id||ids.has(event.id))throw Error("Varje spelning måste ha ett unikt ID.");
  ids.add(event.id);
  return {id:event.id,band:event.band,date:event.date,venue:event.venue,city:event.city,time:event.time,status:event.status};
});
if(source.total_events!=null&&source.total_events!==events.length)throw Error("Antalet spelningar stämmer inte med filens total_events.");
await writeFile(new URL("../dist/spelningar-data.js",import.meta.url),"globalThis.DANSPROGRAM="+JSON.stringify({source:"Danslogen",events})+";\n","utf8");
console.log(`${events.length} spelningar förberedda.`);
