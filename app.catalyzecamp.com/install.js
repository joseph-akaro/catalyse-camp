'use strict'
{
 const install=document.querySelector('#install')
 const installed=matchMedia('(display-mode: standalone)')
 let promptEvent
 const show=()=>{install.hidden=!isSecureContext||installed.matches||!!navigator.standalone}
 show()
 installed.addEventListener('change',show)
 addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  promptEvent=event
  show()
 })
 addEventListener('appinstalled',()=>{promptEvent=null;install.hidden=true})
 install.onclick=async()=>{
  if(!promptEvent)return msg('In Chrome, open ⋮ and choose Add to Home screen. Select Install if available.')
  const event=promptEvent
  promptEvent=null
  try{await event.prompt();await event.userChoice}
  catch{msg('In Chrome, open ⋮ and choose Add to Home screen.')}
 }
 if(isSecureContext&&'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{})
}
