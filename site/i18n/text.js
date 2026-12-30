import {selectFace} from './font.js'
import ru from './ru.js'
import en from './en.js'
import zh from './zh.js'
import de from './de.js'
import ja from './ja.js'
import fr from './fr.js'
import it from './it.js'
import hi from './hi.js'
import ar from './ar.js'
import es from './es.js'

export const catalogs={ru,en,zh,de,ja,fr,it,hi,ar,es}
export const languages={ru:'Русский',en:'English',zh:'简体中文',de:'Deutsch',ja:'日本語',fr:'Français',it:'Italiano',hi:'हिन्दी',ar:'العربية',es:'Español'}
const key='irobot.language'
export function pick(candidates){
  for(const entry of candidates){
    const code=entry?.toLowerCase().split(/[-_]/,1)[0]
    if(Object.hasOwn(catalogs,code))return code
  }
  return 'en'
}
function initial(){
  if(typeof document==='undefined')return 'ru'
  let stored
  try{stored=localStorage.getItem(key)}catch{}
  return pick([new URLSearchParams(location.search).get('lang'),stored,...(navigator.languages??[]),navigator.language])
}
export let lang,t,brand
let grouping,tenths,plural
export function useLanguage(code,remember=false){
  if(!Object.hasOwn(catalogs,code))return
  lang=code
  selectFace(lang)
  t=catalogs[code]
  brand=code==='ru'?'Я.Робот':'iRobot'
  const locale=code==='ar'?'ar-u-nu-latn':code
  grouping=new Intl.NumberFormat(locale)
  tenths=new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1})
  plural=new Intl.PluralRules(locale)
  if(typeof document==='undefined')return
  const root=document.documentElement
  root.lang=lang==='zh'?'zh-Hans':lang
  root.dir=lang==='ar'?'rtl':'ltr'
  if(remember){
    try{localStorage.setItem(key,code)}catch{}
    try{
      const url=new URL(location.href)
      if(url.searchParams.has('lang')){
        url.searchParams.set('lang',code)
        history.replaceState(history.state,'',url)
      }
    }catch{}
  }
}
useLanguage(initial())
export const fmt=(pattern,...values)=>pattern.replace(/\{(\d+)\}/g,(_,i)=>values[i])
const few={ru:['заказа','жалобы','доставки','базы','робота'],ar:['طلبات','شكاوى','توصيلات','قواعد','روبوتات']}
const dual=['طلبان','شكويان','توصيلتان','قاعدتان','روبوتان']
function quantity(n,i){
  const form=plural.select(n)
  if(form==='two'&&lang==='ar')return dual[i]
  return unit(n,(form==='one'?t.one:form==='few'?few[lang]:t.other)[i])
}
export const tally=n=>quantity(n,0),complaints=n=>quantity(n,1),deliveries=n=>quantity(n,2)
export const bases=n=>quantity(n,3),robots=n=>quantity(n,4)
export const ltr=value=>lang==='ar'?'\u2066'+value+'\u2069':value
export const money=n=>ltr(grouping.format(n)+' ₽')
export const robotNo=n=>ltr('№'+String(n).padStart(3,'0'))
export const decimal=n=>tenths.format(n)
export const unit=(n,name)=>(lang==='zh'||lang==='ja'?n+name:n+' '+name)
export const seconds=n=>unit(n,t.sec)
export const meters=n=>unit(n,t.meter)
export const scaleLabel=m=>m>=1?meters(m):unit(Math.round(m*100),t.cm)
export const day=n=>fmt(t.day,n)
export const mission=n=>fmt(t.mission,n)
