const test=require('node:test');
const assert=require('node:assert/strict');
const createPdf=require('../lib/raster-pdf');

test('raster PDF has a valid header, page box, image stream and cross-reference offsets',()=>{
 const bytes=createPdf(new Uint8Array([255,216,255,217]),100,200,595.28,841.89),text=Buffer.from(bytes).toString('latin1');
 assert.ok(text.startsWith('%PDF-1.4'));
 assert.match(text,/\/MediaBox \[0 0 595\.28 841\.89\]/);
 assert.match(text,/\/Width 100 \/Height 200 \/ColorSpace \/DeviceRGB/);
 assert.ok(text.includes('\xff\xd8\xff\xd9'));
 const xrefOffset=Number(text.match(/startxref\n(\d+)/)[1]);
 assert.ok(text.slice(xrefOffset).startsWith('xref\n'));
 const offsets=[...text.slice(xrefOffset).matchAll(/\n(\d{10}) 00000 n/g)].map(match=>Number(match[1]));
 assert.equal(offsets.length,5);
 offsets.forEach((offset,index)=>assert.ok(text.startsWith((index+1)+' 0 obj\n',offset)));
});

test('raster PDF rejects empty or invalid input',()=>{
 assert.throws(()=>createPdf(new Uint8Array(),10,10,100,100),/Ogiltiga PDF-data/);
 assert.throws(()=>createPdf(new Uint8Array([1]),0,10,100,100),/Ogiltiga PDF-data/);
});
