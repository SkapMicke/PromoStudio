{
  if(window.isSecureContext&&"serviceWorker" in navigator){
    navigator.serviceWorker.register("service-worker.js").catch(error=>console.error("Kunde inte registrera appens service worker.",error));
  }
}
