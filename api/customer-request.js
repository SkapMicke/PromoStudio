function send(res,status,payload){
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(payload));
}

function fail(status,message){return Object.assign(new Error(message),{status})}

async function readBody(req){
  let text;
  if(req.body&&typeof req.body==="object")text=JSON.stringify(req.body);
  else if(typeof req.body==="string")text=req.body;
  else{
    const chunks=[];let size=0;
    for await(const chunk of req){
      size+=chunk.length;
      if(size>8192)throw fail(413,"Meddelandet är för stort.");
      chunks.push(chunk);
    }
    text=Buffer.concat(chunks).toString("utf8");
  }
  if(Buffer.byteLength(text)>8192)throw fail(413,"Meddelandet är för stort.");
  try{return JSON.parse(text)}catch{throw fail(400,"Förfrågan innehåller ogiltig JSON.")}
}

function field(body,key,max,required=false){
  const value=body[key];
  if(value===undefined&&!required)return "";
  if(typeof value!=="string"||value.length>max||required&&!value.trim())throw fail(400,"Kontrollera att alla obligatoriska fält är ifyllda och inte är för långa.");
  return value.trim();
}

function webhookUrl(value){
  try{
    const url=new URL(value);
    if(url.protocol!=="https:"||!["discord.com","discordapp.com"].includes(url.hostname)||url.port||url.username||url.password||url.search||url.hash||!/^\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+$/.test(url.pathname))return null;
    url.searchParams.set("wait","true");
    return url.href;
  }catch{return null}
}

export default async function handler(req,res){
  if(req.method!=="POST"){res.setHeader("Allow","POST");return send(res,405,{error:"Endast POST stöds."})}
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.["content-type"]||""))return send(res,415,{error:"Förfrågan måste skickas som JSON."});
  const webhook=webhookUrl(process.env.CUSTOMER_DISCORD_WEBHOOK_URL||"");
  if(!webhook)return send(res,503,{error:"Formuläret är inte konfigurerat ännu. Kontakta oss via e-post eller telefon."});
  try{
    const body=await readBody(req);
    if(!body||typeof body!=="object"||Array.isArray(body)||!["suggestion","design"].includes(body.type))throw fail(400,"Välj en giltig typ av förfrågan.");
    const name=field(body,"name",80,true),email=field(body,"email",254,true),message=field(body,"message",1000,true);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw fail(400,"Ange en giltig e-postadress.");
    const fields=[{name:"Namn",value:name},{name:"E-post",value:email}];
    if(body.type==="design"){
      const organization=field(body,"organization",100),deadline=field(body,"deadline",80);
      if(organization)fields.push({name:"Band eller företag",value:organization});
      if(deadline)fields.push({name:"Önskad tid",value:deadline});
    }
    fields.push({name:body.type==="design"?"Önskemål":"Förslag",value:message});
    let response;
    try{
      response=await fetch(webhook,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({allowed_mentions:{parse:[]},embeds:[{title:body.type==="design"?"Ny förfrågan om specialdesign":"Nytt förslag",color:13867823,fields}]}),redirect:"error",signal:AbortSignal.timeout(8000)});
    }catch{
      console.error("Customer request delivery could not be confirmed.");
      return send(res,502,{error:"Det gick inte att bekräfta leveransen. Meddelandet kan ha skickats; kontakta oss via e-post om du är osäker."});
    }
    if(!response.ok){
      console.error("Customer request delivery failed:",response.status);
      if(response.status===429)return send(res,429,{error:"För många meddelanden just nu. Vänta en stund och försök igen."});
      return send(res,502,{error:"Meddelandet kunde inte levereras. Försök igen eller kontakta oss via e-post."});
    }
    return send(res,200,{ok:true});
  }catch(error){
    if(error.status)return send(res,error.status,{error:error.message});
    console.error("Customer request failed:",error.name);
    return send(res,500,{error:"Meddelandet kunde inte behandlas. Försök igen eller kontakta oss via e-post."});
  }
}
