import {timingSafeEqual} from "node:crypto";

function send(res,status,payload){
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(payload));
}

async function bodyOf(req){
  if(req.body&&typeof req.body==="object")return req.body;
  if(typeof req.body==="string")return JSON.parse(req.body);
  const chunks=[];let size=0;
  for await(const chunk of req){
    size+=chunk.length;
    if(size>16_384)throw Object.assign(Error("Request too large."),{status:413});
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString("utf8"))}
  catch{throw Object.assign(Error("Request must contain valid JSON."),{status:400})}
}

function authorized(req){
  const expected=process.env.ADMIN_TOKEN||"";
  const actual=req.headers.authorization||"";
  if(expected.length<16)return false;
  const left=Buffer.from(actual),right=Buffer.from("Bearer "+expected);
  return left.length===right.length&&timingSafeEqual(left,right);
}

export default async function handler(req,res){
  if(req.method!=="POST")return send(res,405,{error:"Use POST to send an invitation."});
  if(!authorized(req))return send(res,401,{error:"Åtkomst nekad."});
  const url=process.env.SUPABASE_URL||"";
  const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY||"";
  const siteUrl=process.env.PROMOHUB_SITE_URL||"";
  let supabase,site;
  try{
    supabase=new URL(url);
    site=new URL(siteUrl);
  }catch{return send(res,503,{error:"Supabase Auth eller PROMOHUB_SITE_URL är inte konfigurerat."})}
  if(supabase.protocol!=="https:"||!serviceKey||!["https:","http:"].includes(site.protocol)||site.protocol==="http:"&&!["localhost","127.0.0.1"].includes(site.hostname)){
    return send(res,503,{error:"Supabase Auth eller PROMOHUB_SITE_URL är inte konfigurerat."});
  }
  let body;
  try{body=await bodyOf(req)}catch(error){return send(res,error.status||400,{error:error.message})}
  const email=String(body.email||"").trim().toLowerCase();
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return send(res,400,{error:"Ange en giltig e-postadress."});

  const redirectTo=new URL("/promohub/index.html?invite=1",site.origin);
  let response;
  try{
    response=await fetch(new URL("/auth/v1/invite?redirect_to="+encodeURIComponent(redirectTo.href),supabase.origin),{
      method:"POST",
      headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"},
      body:JSON.stringify({email}),
      signal:AbortSignal.timeout(15_000)
    });
  }catch(error){
    console.error("PromoHub invitation request failed:",error.message);
    return send(res,502,{error:"Kunde inte nå e-postinbjudningstjänsten."});
  }
  if(!response.ok){
    let detail="";
    try{const result=await response.json();detail=result.msg||result.message||""}catch{}
    return send(res,502,{error:detail||"Supabase kunde inte skicka inbjudan. Kontrollera Auth och e-postinställningarna."});
  }
  let invited;
  try{invited=await response.json()}catch{return send(res,502,{error:"Inbjudan skickades, men kontots betalåtkomst kunde inte aktiveras."})}
  if(typeof invited?.id!=="string"||!invited.id)return send(res,502,{error:"Inbjudan skickades, men kontots betalåtkomst kunde inte aktiveras."});
  let entitlement;
  try{
    entitlement=await fetch(new URL("/auth/v1/admin/users/"+encodeURIComponent(invited.id),supabase.origin),{
      method:"PUT",
      headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"},
      body:JSON.stringify({app_metadata:{promo_studio_paid:true}}),
      signal:AbortSignal.timeout(15_000)
    });
  }catch(error){
    console.error("PromoStudio paid access activation failed:",error.message);
    return send(res,502,{error:"Inbjudan skickades, men betalåtkomsten kunde inte aktiveras. Kontakta administratören innan du delar inlogget."});
  }
  if(!entitlement.ok){
    let detail="";
    try{const result=await entitlement.json();detail=result.msg||result.message||""}catch{}
    console.error("PromoStudio paid access activation failed:",detail||entitlement.status);
    return send(res,502,{error:"Inbjudan skickades, men betalåtkomsten kunde inte aktiveras. Kontakta administratören innan du delar inlogget."});
  }
  send(res,200,{sent:true,paidAccess:true});
}
