import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const {parseCsv,validateRows,mergeRows}=runInNewContext(readFileSync(new URL("../dist/import-data.js",import.meta.url),"utf8")+"\n({parseCsv,validateRows,mergeRows})",{crypto});

test("imports a JSON snapshot and updates the same event on reimport",()=>{
  const snapshot={source:"External",events:[
    {id:"dl_1",band:"Bandet",date:"2027-01-03",venue:"Parken",time:null,county:"Skåne",notes:"Information"},
    {id:"dl_2",band:"Bandet",date:"2027-01-04",venue:"Parken"}
  ]};
  const state={events:[],bands:[]};
  mergeRows(state,validateRows(snapshot));
  assert.equal(state.events.length,2);
  assert.equal(state.bands.length,1);
  assert.equal(state.events[0].time,"");
  assert.equal(state.events[0].county,"Skåne");
  assert.equal(state.events[0].notes,"Information");
  snapshot.events[0].date="2027-01-05";
  mergeRows(state,validateRows(snapshot));
  assert.equal(state.events.length,2);
  assert.equal(state.events[0].date,"2027-01-05");
});

test("preserves ordinary CSV and JSON imports and rejects invalid snapshots",()=>{
  const row=validateRows(parseCsv("band,date,venue\nBand,2027-02-01,Park"))[0];
  assert.equal(row.band,"Band");
  assert.equal(row.source_id,"");
  assert.equal(validateRows([{band:"Band",date:"2027-02-01",venue:"Park",source_id:"original"}])[0].source_id,"original");
  assert.throws(()=>validateRows(null));
  assert.throws(()=>validateRows({source:"External",events:[{band:"Band",date:"2027-02-31",venue:"Park"}]}));
  assert.throws(()=>validateRows({source:"External",events:[]}));
  assert.equal(validateRows({source:"External",events:[{id:"old-id",band:"Band",date:"2027-02-01",venue:"Park"}]})[0].source_id,"old-id");
});

test("the bundled program matches the source file",()=>{
  const source=JSON.parse(readFileSync(new URL("../New.json",import.meta.url),"utf8"));
  const bundled=runInNewContext(readFileSync(new URL("../dist/spelningar-data.js",import.meta.url),"utf8")+"\nDANSPROGRAM");
  const fields=r=>[r.source_id,r.band,r.date,r.venue,r.city,r.time,r.status,r.publication_status];
  const imported=validateRows(bundled);
  const expected=source.events.map(event=>({
    ...event,
    venue:event.venue||"Dansställe ej angivet",
    city:event.city||"",
    id:event.id,
    source_id:event.id,
    time:event.time||[event.start_time,event.end_time].filter(Boolean).join("-"),
    status:event.status==="cancelled"?"cancelled":"active"
  }));
  assert.equal(JSON.stringify(imported.map(fields)),JSON.stringify(expected.map(fields)),"Kör npm run generate:events för att uppdatera kopian.");
  assert.equal(JSON.stringify(bundled.bands.map(band=>band.name)),JSON.stringify(source.bands.map(band=>band.name)));
  assert.equal(imported.find(event=>event.id==="blender-2027-01-03-folkets-park").end_day_offset,1);
});

test("loads all New.json bands without replacing saved profile data",()=>{
  const bundled=runInNewContext(readFileSync(new URL("../dist/spelningar-data.js",import.meta.url),"utf8")+"\nDANSPROGRAM");
  const existing={id:"saved-allstars",name:"Allstars",photo:"saved-photo"};
  const state={events:[],bands:[existing]};
  mergeRows(state,validateRows(bundled),bundled.bands);
  assert.equal(state.events.length,bundled.events.length);
  assert.equal(state.bands.length,bundled.bands.length);
  assert.equal(state.bands.find(band=>band.name==="Allstars").id,existing.id);
  assert.equal(state.bands.find(band=>band.name==="Allstars").photo,existing.photo);
  assert.equal(state.events.find(event=>event.id==="brogrens-2027-01-10-herrljunga").venue,"Dansställe ej angivet");
});
