import {createClient} from "@supabase/supabase-js";

let clientPromise;
async function client(){
  if(!clientPromise){
    clientPromise=(async()=>{
      const response=await fetch("/api/promohub/auth-config",{cache:"no-store"});
      const config=await response.json();
      if(!response.ok||!config.configured)throw Error(config.error||"Inloggningen är inte konfigurerad.");
      return createClient(config.url,config.anonKey,{
        auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"implicit"}
      });
    })().catch(error=>{clientPromise=null;throw error});
  }
  return clientPromise;
}

async function session(){
  const instance=await client();
  const {data,error}=await instance.auth.getSession();
  if(error)throw error;
  return {instance,session:data.session};
}

async function request(path,body){
  const active=await session();
  if(!active.session)throw Error("Logga in för att fortsätta.");
  let response;
  try{
    response=await fetch("/api/promohub/customers"+path,{
      method:body?"POST":"GET",
      cache:"no-store",
      headers:{Authorization:"Bearer "+active.session.access_token,...(body?{"Content-Type":"application/json"}:{})},
      ...(body?{body:JSON.stringify(body)}:{})
    });
  }catch{throw Error("Kontotjänsten kunde inte nås. Kontrollera internetanslutningen.")}
  let result;
  try{result=await response.json()}catch{throw Error("Kontotjänsten svarade inte korrekt. Kontrollera Vercel-driftsättningen.")}
  if(!response.ok)throw Object.assign(Error(result.error||"Kontotjänsten kunde inte användas."),{status:response.status});
  return result;
}

async function currentUser(){
  const active=await session();
  if(!active.session)return null;
  return (await request("?view=status")).user;
}

async function signIn(email,password){
  const instance=await client();
  const {error}=await instance.auth.signInWithPassword({email:email.trim(),password});
  if(error){
    if(error.code==="email_not_confirmed")throw Error("E-postadressen är inte bekräftad. Kontakta administratören.");
    if(error.code==="user_banned")throw Error("Kontot är spärrat. Kontakta administratören.");
    if(error.status===429)throw Error("För många inloggningsförsök. Försök igen senare.");
    if(error.code==="invalid_credentials"||!error.code&&error.status===400)throw Error("Fel e-postadress eller lösenord.");
    throw Error("Inloggningen misslyckades. Kontrollera anslutningen och Supabase-konfigurationen.");
  }
  try{return await currentUser()}
  catch(error){
    const {error:signOutError}=await instance.auth.signOut();
    if(signOutError)throw Error(error.message+" Utloggningen misslyckades; ladda om sidan.");
    throw error;
  }
}

async function signOut(){
  const instance=await client();
  const {error}=await instance.auth.signOut();
  if(error)throw error;
}

async function updatePassword(password){return request("",{action:"changePassword",password})}
async function isAdmin(user){return Boolean((user||await currentUser())?.isAdmin)}
function hasStoredSession(){return typeof localStorage!=="undefined"&&Object.keys(localStorage).some(key=>/^sb-.+-auth-token$/.test(key))}
async function hasPaidAccess(){
  if(!hasStoredSession())return false;
  try{
    const user=await currentUser();
    return Boolean(user?.access);
  }catch(error){
    if(error.status!==403&&error.status!==401)throw error;
    console.warn(error.message);
    return false;
  }
}
async function listCustomers(){return (await request("")).customers}
async function manageCustomer(body){return request("",body)}

async function requireProjectClient(){
  const active=await session();
  if(!active.session)throw Error("Logga in för att synkronisera projekt.");
  const user=await currentUser();
  if(!user?.access)throw Error("Byt ditt tillfälliga lösenord innan projekten synkroniseras.");
  return active;
}

async function listProjects(){
  const {instance}=await requireProjectClient();
  const {data,error}=await instance.from("promohub_projects").select("id,project,updated_at").order("updated_at",{ascending:false});
  if(error)throw error;
  return data;
}

async function saveProject(project){
  const {instance,session:active}=await requireProjectClient();
  if(JSON.stringify(project).length>4_000_000)throw Error("Projektet är för stort för molnsparning. Exportera projektet som fil i stället.");
  const {error}=await instance.from("promohub_projects").upsert({
    id:project.id,owner_id:active.user.id,project,updated_at:new Date().toISOString()
  },{onConflict:"owner_id,id"});
  if(error)throw error;
}

async function deleteProject(id){
  const {instance}=await requireProjectClient();
  const {error}=await instance.from("promohub_projects").delete().eq("id",id);
  if(error)throw error;
}

globalThis.PromoHubAuth={client,signIn,signOut,updatePassword,currentUser,isAdmin,hasStoredSession,hasPaidAccess,listProjects,saveProject,deleteProject,listCustomers,manageCustomer};
