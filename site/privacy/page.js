import {brand,t,lang} from '../i18n/text.js'
import {languageMenu} from '../i18n/menu.js'
import {translatePolicy} from './content.js'

const $=s=>document.querySelector(s)
function refresh(){
  document.title=t.ppTitle+' · '+brand+' · Android'
  $('meta[name=description]').content=t.ppLead
  const logo=$('header a'),image=new Image()
  logo.setAttribute('aria-label',brand)
  image.src='/assets/wordmark'+(lang==='ru'?'':'-latin')+'.svg'
  image.alt=brand
  logo.replaceChildren(image)
  $('header span').textContent=t.ppAndroid
  $('h1').textContent=t.ppTitle
  const date=document.createElement('time')
  date.dateTime='2026-12-29'
  date.dir=document.documentElement.dir
  date.textContent=new Intl.DateTimeFormat(lang,{dateStyle:'long'}).format(new Date(2026,11,29))
  $('.date').replaceChildren(brand+' · Android · ',date)
  $('.lead').textContent=t.ppLead
  $('[data-languages]').setAttribute('aria-label',t.language)
  translatePolicy($('article'))
}
languageMenu(refresh)
refresh()
