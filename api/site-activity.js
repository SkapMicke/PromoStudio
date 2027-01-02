function send(res,status,payload){
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(payload));
}

function fail(status,message){return Object.assign(new Error(message),{status})}

function webhookUrl(value){
  try{
    const url=new URL(value);
    if(url.protocol!=="https:"||!["discord.com","discordapp.com"].includes(url.hostname)||url.port||url.username||url.password||url.search||url.hash||!/^\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+$/.test(url.pathname))return null;
    url.searchParams.set("wait","true");
    return url.href;
  }catch{return null}
}

async function readBody(req){
  let text;
  if(req.body&&typeof req.body==="object")text=JSON.stringify(req.body);
  else if(typeof req.body==="string")text=req.body;
  else{
    const chunks=[];let size=0;
    for await(const chunk of req){
      size+=chunk.length;
      if(size>4096)throw fail(413,"Förfrågan är för stor.");
      chunks.push(chunk);
    }
    text=Buffer.concat(chunks).toString("utf8");
  }
  if(Buffer.byteLength(text)>4096)throw fail(413,"Förfrågan är för stor.");
  try{return JSON.parse(text)}catch{throw fail(400,"Förfrågan innehåller ogiltig JSON.")}
}

function field(body,key,max,required=false){
  const value=body[key];
  if(value===undefined&&!required)return "";
  if(typeof value!=="string"||value.length>max||required&&!value.trim())throw fail(400,"Förfrågan innehåller ogiltiga uppgifter.");
  return value.trim();
}

function eventDetails(body){
  if(body.type==="visit"){
    const page=field(body,"page",20,true);
    if(!["overview","events","organizers","bands","promohub","contact"].includes(page))throw fail(400,"Ogiltig sidvy.");
    return {
      webhook:process.env.DISCORD_VISIT_WEBHOOK_URL||"",
      embed:{title:"Besök över 10 sekunder",color:13867823,fields:[{name:"Sidvy",value:page}]}
    };
  }
  if(body.type==="download"){
    const image=field(body,"image",20,true),band=field(body,"band",80),date=field(body,"date",10);
    if(!["poster","facebook","schedule","promohub"].includes(image))throw fail(400,"Ogiltig bildtyp.");
    if(date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))throw fail(400,"Ogiltigt datum.");
    const fields=[{name:"Bildtyp",value:{poster:"Reklamaffisch",facebook:"Facebook-bild",schedule:"Spelplansaffisch",promohub:"PromoHub-bild"}[image]}];
    if(band)fields.push({name:"Band",value:band});
    if(date)fields.push({name:"Datum",value:date});
    return {
      webhook:process.env.DISCORD_DOWNLOAD_WEBHOOK_URL||"",
      embed:{title:"Bildnedladdning",color:13867823,fields}
    };
  }
  throw fail(400,"Ogiltig typ av notis.");
}

export default async function handler(req,res){
  if(req.method!=="POST"){res.setHeader("Allow","POST");return send(res,405,{error:"Endast POST stöds."})}
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.["content-type"]||""))return send(res,415,{error:"Förfrågan måste skickas som JSON."});
  try{
    const body=await readBody(req);
    if(!body||typeof body!=="object"||Array.isArray(body))throw fail(400,"Ogiltig förfrågan.");
    const {webhook:configuredWebhook,embed}=eventDetails(body);
    const webhook=webhookUrl(configuredWebhook);
    if(!webhook)return send(res,503,{error:"Notiserna är inte konfigurerade ännu."});
    let response;
    try{
      response=await fetch(webhook,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({allowed_mentions:{parse:[]},embeds:[{...embed,footer:{text:"Anonym notifiering · inga besökaruppgifter"} }]}),redirect:"error",signal:AbortSignal.timeout(8000)});
    }catch{
      console.error("Site activity delivery could not be confirmed.");
      return send(res,502,{error:"Notisen kunde inte levereras."});
    }
    if(!response.ok){
      console.error("Site activity delivery failed:",response.status);
      return send(res,502,{error:"Notisen kunde inte levereras."});
    }
    return send(res,200,{ok:true});
  }catch(error){
    if(error.status)return send(res,error.status,{error:error.message});
    console.error("Site activity request failed:",error.name);
    return send(res,500,{error:"Notisen kunde inte behandlas."});
  }
}
