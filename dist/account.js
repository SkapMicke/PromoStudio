(()=>{
  const button=document.getElementById("studioAccountBtn");
  if(!button)return;

  const dialog=document.createElement("dialog");
  dialog.id="studioAccountDialog";
  dialog.innerHTML='<div class="dialogHead"><h2 id="studioAccountTitle">Konto</h2><button class="iconBtn" type="button" id="studioAccountClose" aria-label="Stäng">×</button></div><div id="studioAccountContent"></div>';
  document.body.append(dialog);
  const $=selector=>dialog.querySelector(selector);
  let user=null,isAdmin=false;

  function setButton(){
    button.textContent=user?user.email:"Logga in";
    button.title=user?(isAdmin?"Administratörskonto":"Konto"):"Logga in";
    button.setAttribute("aria-label",user?"Konto för "+user.email:"Logga in");
  }

  function showLogin(error=""){
    $("#studioAccountTitle").textContent="Logga in";
    $("#studioAccountContent").innerHTML='<p class="accountIntro">Logga in för att ta bort vattenstämpeln på ditt konto. Administratörskontot kan skicka inbjudningar efter betalning.</p><form id="studioLoginForm"><div class="accountFields"><label>E-post<input id="studioLoginEmail" type="email" autocomplete="username" required></label><label>Lösenord<input id="studioLoginPassword" type="password" autocomplete="current-password" required></label></div><p class="accountStatus" id="studioAccountStatus" role="status"></p><div class="accountActions"><button class="gold" id="studioLoginSubmit" type="submit">Logga in</button></div></form>';
    $("#studioAccountStatus").textContent=error;
    $("#studioAccountStatus").setAttribute("role",error?"alert":"status");
    $("#studioLoginForm").onsubmit=async event=>{
      event.preventDefault();
      const submit=$("#studioLoginSubmit"),status=$("#studioAccountStatus");
      submit.disabled=true;status.textContent="Loggar in…";status.setAttribute("role","status");
      try{
        await PromoHubAuth.signIn($("#studioLoginEmail").value,$("#studioLoginPassword").value);
        location.reload();
      }catch(loginError){
        status.textContent=loginError.message;
        status.setAttribute("role","alert");
        submit.disabled=false;
      }
    };
  }

  function showAccount(){
    $("#studioAccountTitle").textContent=isAdmin?"Administratörskonto":"Ditt konto";
    const invite=isAdmin?'<section class="accountInvite"><h3>Skicka betalinbjudan</h3><p>Skicka först efter att betalningen är bekräftad. Inbjudan aktiverar vattenstämpelfria affischer.</p><form id="studioInviteForm"><div class="accountFields"><label>E-postadress<input id="studioInviteEmail" type="email" autocomplete="email" required></label><p class="accountStatus" id="studioAccountStatus" role="status"></p><div class="accountActions"><button class="gold" id="studioInviteSubmit" type="submit">Skicka inbjudan</button></div></div></form></section>':"";
    $("#studioAccountContent").innerHTML='<p class="accountIntro">Inloggad som <strong class="accountIdentity"></strong>. '+(isAdmin?"Administratörsinloggningen tar bort vattenstämpeln.":"Vattenstämpelfria affischer kräver ett konto som administratören har aktiverat efter betalning.")+'</p>'+invite+'<div class="accountActions"><button class="outline" id="studioLogout" type="button">Logga ut</button></div>';
    $(".accountIdentity").textContent=user.email;
    $("#studioLogout").onclick=async()=>{
      try{await PromoHubAuth.signOut();location.reload()}
      catch(error){const status=$("#studioAccountStatus");if(status){status.textContent=error.message;status.setAttribute("role","alert")}else{const message=document.createElement("p");message.className="accountStatus";message.setAttribute("role","alert");message.textContent=error.message;$("#studioAccountContent").append(message)}}
    };
    if(isAdmin)$("#studioInviteForm").onsubmit=async event=>{
      event.preventDefault();
      const submit=$("#studioInviteSubmit"),status=$("#studioAccountStatus"),email=$("#studioInviteEmail").value.trim();
      submit.disabled=true;status.textContent="Skickar inbjudan…";status.setAttribute("role","status");
      try{
        await PromoHubAuth.invite(email);
        status.textContent="Inbjudan skickad till "+email+". Betalåtkomst är aktiverad.";
        $("#studioInviteEmail").value="";
      }catch(error){
        status.textContent=error.message;
        status.setAttribute("role","alert");
      }finally{submit.disabled=false}
    };
  }

  async function refresh(){
    user=await PromoHubAuth.currentUser();
    isAdmin=user?await PromoHubAuth.isAdmin(user):false;
    setButton();
  }

  button.addEventListener("click",async()=>{
    dialog.showModal();
    try{
      await refresh();
      if(user)showAccount();else showLogin();
    }catch(error){user=null;isAdmin=false;setButton();showLogin(error.message)}
  });
  $("#studioAccountClose").onclick=()=>dialog.close();
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});

  if(PromoHubAuth.hasStoredSession())refresh().catch(error=>console.error("Could not load account status:",error));
})();
