import {t,lang,brand,money,decimal} from './text.js'
import {PRICE,COST} from '../core/game.js'

export function localizePage(){
  document.title=brand+' — '+t.tagline
  const root=document.documentElement
  root.style.setProperty('--pending',JSON.stringify(t.preparing+'…'))
  root.style.setProperty('--paused',JSON.stringify(t.paused))
  document.querySelector('meta[name=description]').content=t.description
  document.querySelector('meta[property="og:title"]')?.setAttribute('content',brand)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content',t.challenge)
  for(const image of document.querySelectorAll('.brand,.logo img')){
    image.src='./assets/wordmark'+(lang==='ru'?'':'-latin')+'.svg'
    image.alt=brand
  }
  for(const el of document.querySelectorAll('[data-text]')){
    const node=[...el.childNodes].find(n=>n.nodeType===3&&n.data.trim())
    if(node)node.data=node.data.replace(/\S(?:[\s\S]*\S)?/,()=>t[el.dataset.text])
  }
  for(const el of document.querySelectorAll('[data-label]'))el.setAttribute('aria-label',t[el.dataset.label])
  for(const el of document.querySelectorAll('[data-tip]')){
    const [label,key]=el.dataset.tip.split(' ')
    el.title=t[label]+(key?' · '+(key==='space'?t.space:key):'')
  }
  document.querySelector('.buy b').textContent=money(PRICE)
  document.querySelector('.build b').textContent=money(COST)
  document.querySelector('#gain').textContent='×'+decimal(2.6)
  root.classList.add('localized')
}
