{
  const banner=document.getElementById("installBanner");
  const button=document.getElementById("installApp");
  const help=document.getElementById("installHelp");
  let installPrompt=null;

  if(window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)banner.hidden=true;
  window.addEventListener("beforeinstallprompt",event=>{
    event.preventDefault();
    installPrompt=event;
  });
  window.addEventListener("appinstalled",()=>{
    installPrompt=null;
    banner.hidden=true;
  });
  button.addEventListener("click",async()=>{
    if(!installPrompt){help.showModal();return}
    const prompt=installPrompt;
    installPrompt=null;
    try{await prompt.prompt();await prompt.userChoice}
    catch(error){console.error("Kunde inte öppna installationsdialogen.",error);help.showModal()}
  });

  if(window.isSecureContext&&"serviceWorker" in navigator){
    navigator.serviceWorker.register("service-worker.js").catch(error=>console.error("Kunde inte registrera appens service worker.",error));
  }
}
