import {createClient} from "@supabase/supabase-js";

let configPromise,clientPromise;

async function authConfig(){
  if(!configPromise){
    configPromise=(async()=>{
      const response=await fetch("/api/promohub/auth-config",{cache:"no-store"});
      const config=await response.json();
      if(!response.ok||!config.configured)throw Error(config.error||"Inloggning är inte konfigurerad ännu.");
      return config;
    })().catch(error=>{configPromise=null;throw error});
  }
  return configPromise;
}

async function client(){
  if(!clientPromise){
    clientPromise=(async()=>{
      const config=await authConfig();
      return createClient(config.url,config.anonKey,{
        auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"implicit"}
      });
    })().catch(error=>{clientPromise=null;throw error});
  }
  return clientPromise;
}

async function requireClient(){
  const instance=await client();
  const {data,error}=await instance.auth.getSession();
  if(error)throw error;
  if(!data.session)throw Error("Logga in för att synkronisera projekt.");
  return {instance,session:data.session};
}

async function signIn(email,password){
  const instance=await client();
  const {data,error}=await instance.auth.signInWithPassword({email,password});
  if(error)throw error;
  return data.user;
}

async function signOut(){
  const instance=await client();
  const {error}=await instance.auth.signOut();
  if(error)throw error;
}

async function updatePassword(password){
  const {instance}=await requireClient();
  const {data,error}=await instance.auth.updateUser({password});
  if(error)throw error;
  return data.user;
}

async function currentUser(){
  const instance=await client();
  const {data,error}=await instance.auth.getUser();
  if(error&&error.message!=="Auth session missing!")throw error;
  return data.user||null;
}

async function isAdmin(user){
  const account=user||await currentUser();
  const email=account?.email?.trim().toLowerCase();
  const allowed=(await authConfig()).adminEmail?.trim().toLowerCase();
  return Boolean(email&&allowed&&email===allowed);
}

function hasStoredSession(){
  return typeof localStorage!=="undefined"&&Object.keys(localStorage).some(key=>/^sb-.+-auth-token$/.test(key));
}

async function hasPaidAccess(){
  if(!hasStoredSession())return false;
  const {instance,session}=await requireClient();
  const {data,error}=await instance.auth.getUser(session.access_token);
  if(error)throw error;
  return data.user?.app_metadata?.promo_studio_paid===true||await isAdmin(data.user);
}

async function listProjects(){
  const {instance}=await requireClient();
  const {data,error}=await instance.from("promohub_projects").select("id,project,updated_at").order("updated_at",{ascending:false});
  if(error)throw error;
  return data;
}

async function saveProject(project){
  const {instance,session}=await requireClient();
  const data=JSON.stringify(project);
  if(data.length>4_000_000)throw Error("Projektet är för stort för molnsparning. Exportera projektet som fil i stället.");
  const {error}=await instance.from("promohub_projects").upsert({
    id:project.id,
    owner_id:session.user.id,
    project,
    updated_at:new Date().toISOString()
  },{onConflict:"owner_id,id"});
  if(error)throw error;
}

async function deleteProject(id){
  const {instance}=await requireClient();
  const {error}=await instance.from("promohub_projects").delete().eq("id",id);
  if(error)throw error;
}

async function invite(email){
  const {session}=await requireClient();
  const response=await fetch("/api/promohub/invite",{
    method:"POST",
    headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},
    body:JSON.stringify({email})
  });
  const result=await response.json();
  if(!response.ok)throw Error(result.error||"Inbjudan kunde inte skickas.");
  return result;
}

globalThis.PromoHubAuth={client,signIn,signOut,updatePassword,currentUser,isAdmin,hasStoredSession,hasPaidAccess,listProjects,saveProject,deleteProject,invite};
