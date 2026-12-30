import {brand,lang} from './i18n/text.js'
import {translatePolicy} from './privacy/content.js'
import {back,suspend} from './ui/app.js'

// Only an explicit switch should override the system language on future starts.
let languagePort,chosen
addEventListener('message',e=>{
  if(e.data!=='irobot.language'||!e.ports?.[0])return
  languagePort?.close()
  languagePort=e.ports[0]
  if(chosen)languagePort.postMessage(chosen)
})
new MutationObserver(()=>{
  chosen=lang
  languagePort?.postMessage(chosen)
}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})

const about=document.querySelector('#about')
const world=document.querySelector('[data-a=world]')
const invite=document.querySelector('#network')
const notice='irobot.map-notice'
let seen=false
try{seen=localStorage.getItem(notice)==='1'}catch{}
function info(policy=false){
  about.querySelector('#about-title').textContent=brand
  translatePolicy(about.querySelector('.legal'))
  about.querySelector('#privacy').open=policy
  about.showModal()
  about.scrollTop=0
}
document.querySelector('#info').onclick=()=>info()
document.querySelector('#learn').onclick=()=>{invite.close();info(true)}
world.onclick=e=>{
  if(seen)return
  e.stopPropagation()
  invite.showModal()
}
document.querySelector('#go-online').onclick=()=>{
  seen=true
  try{localStorage.setItem(notice,'1')}catch{}
  invite.close()
  world.click()
}
for(const dlg of [about,invite]){
  dlg.querySelector('.close').onclick=()=>dlg.close()
  dlg.addEventListener('click',e=>{
    if(e.target!==dlg)return
    const box=dlg.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dlg.close()
  })
}
window.irobot=Object.freeze({back,suspend})
