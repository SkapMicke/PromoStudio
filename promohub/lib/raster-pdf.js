'use strict';

(function(root,factory){
 const createPdf=factory();
 if(typeof module==='object'&&module.exports)module.exports=createPdf;
 else root.createRasterPdfFromJpeg=createPdf;
})(globalThis,function(){
 return function createRasterPdfFromJpeg(jpeg,width,height,pageWidth,pageHeight){
  if(!(jpeg instanceof Uint8Array)||!jpeg.length||![width,height,pageWidth,pageHeight].every(Number.isFinite)||width<1||height<1||pageWidth<=0||pageHeight<=0)throw Error('Ogiltiga PDF-data.');
  const encoder=new TextEncoder(),stream=encoder.encode('q\n'+pageWidth+' 0 0 '+pageHeight+' 0 0 cm\n/Im0 Do\nQ\n');
  const join=parts=>{const output=new Uint8Array(parts.reduce((size,part)=>size+part.length,0));let offset=0;for(const part of parts){output.set(part,offset);offset+=part.length}return output};
  const objects=[
   encoder.encode('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'),
   encoder.encode('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'),
   encoder.encode('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pageWidth+' '+pageHeight+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'),
   join([encoder.encode('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n'),jpeg,encoder.encode('\nendstream\nendobj\n')]),
   join([encoder.encode('5 0 obj\n<< /Length '+stream.length+' >>\nstream\n'),stream,encoder.encode('endstream\nendobj\n')])
  ];
  const header=encoder.encode('%PDF-1.4\n% PromoStudio\n'),parts=[header],offsets=[0];let position=header.length;
  for(const object of objects){offsets.push(position);parts.push(object);position+=object.length}
  const xrefOffset=position,xref='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join('');
  parts.push(encoder.encode(xref+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xrefOffset+'\n%%EOF'));
  return join(parts);
 };
});
