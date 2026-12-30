import {lang,languages,t,useLanguage} from './text.js'

const band=(color,y,h)=>`<path fill="${color}" d="M0 ${y}h36v${h}H0z"/>`
const horizontal=(a,b,c)=>band(a,0,8)+band(b,8,8)+band(c,16,8)
const vertical=(a,c)=>`<path fill="${a}" d="M0 0h12v24H0z"/><path fill="${c}" d="M24 0h12v24H24z"/>`
const star='M0-5 1.12-1.55 4.76-1.55 1.82.59 2.94 4.05 0 1.91-2.94 4.05-1.82.59-4.76-1.55-1.12-1.55Z'
const flag={
  ru:horizontal('#fff','#1645ad','#d6292e'),
  en:band('#123373',0,24)+'<path stroke="#fff" stroke-width="5" d="m0 0 36 24M0 24 36 0"/><path stroke="#ce1436" stroke-width="2" d="m-1 0 16 10.67M37 24 21 13.33M0 25 16 14.33M36-1 20 9.67"/><path stroke="#fff" stroke-width="8" d="M0 12h36M18 0v24"/><path stroke="#ce1436" stroke-width="4.6" d="M0 12h36M18 0v24"/>',
  zh:band('#de2910',0,24)+['translate(6 6) scale(.74)','translate(12 2.4) rotate(23) scale(.25)','translate(14.4 4.8) rotate(46) scale(.25)','translate(14.4 8.4) rotate(2) scale(.25)','translate(12 10.8) rotate(24) scale(.25)'].map(m=>`<path fill="#ffdf00" transform="${m}" d="${star}"/>`).join(''),
  de:horizontal('#161616','#dd1025','#ffce00'),
  ja:'<circle cx="18" cy="12" r="7.2" fill="#bc002d"/>',
  fr:vertical('#002b7f','#ed2939'),
  it:vertical('#008c45','#ce2b37'),
  hi:horizontal('#ff9933','#fff','#138808')+'<circle cx="18" cy="12" r="3.3" stroke="#151b78" stroke-width=".58"/><circle cx="18" cy="12" r=".75" fill="#151b78"/>'+Array.from({length:12},(_,i)=>`<path transform="rotate(${i*15} 18 12)" stroke="#151b78" stroke-width=".23" d="M18 9v6"/>`).join(''),
  ar:horizontal('#00843d','#fff','#161616')+'<path fill="#ef1232" d="M0 0h9v24H0z"/>',
  es:band('#aa151b',0,24)+band('#f1bf00',6,12)+'<path fill="#aa151b" d="M8.2 10h5v4a2.5 2.5 0 0 1-5 0zM8 8h5.4l-.6 1.4H8.6z"/><path stroke="#fff" stroke-width=".9" d="M7 10v5m7.4-5v5M9 11.6h3.5m-2-1.5v4"/><circle cx="10.7" cy="12.5" r=".9" fill="#2250a0"/>'
}
const flagIcon=code=>`<svg class="flag" viewBox="0 0 36 24" aria-hidden="true">${flag[code]}</svg>`

export function languageMenu(changed){
  const menu=document.createElement('div')
  menu.id='languages'
  menu.setAttribute('role','menu')
  menu.innerHTML=Object.entries(languages).map(([code,name])=>
    `<button type="button" lang="${code}" data-language="${code}" role="menuitemradio" tabindex="-1">${flagIcon(code)}<span dir="auto">${name}</span><svg class="chosen" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5 11-11"/></svg></button>`).join('')
  let anchor
  function dismiss(focus=true){
    if(!anchor)return false
    const button=anchor
    anchor=null
    menu.remove()
    button.removeAttribute('aria-controls')
    button.setAttribute('aria-expanded','false')
    if(focus)button.focus({preventScroll:true})
    return true
  }
  function show(button){
    if(button===anchor)return dismiss()
    dismiss(false)
    anchor=button
    button.setAttribute('aria-controls',menu.id)
    button.setAttribute('aria-expanded','true')
    menu.setAttribute('aria-label',t.language)
    const panel=button.closest('dialog')
    if(panel)button.parentElement.after(menu)
    else button.parentElement.append(menu)
    for(const entry of menu.children)entry.setAttribute('aria-checked',entry.dataset.language===lang)
    const selected=menu.querySelector('[aria-checked=true]')
    selected.focus({preventScroll:true})
    selected.scrollIntoView({block:'nearest'})
  }
  document.addEventListener('pointerdown',e=>{
    if(anchor&&!menu.contains(e.target)&&!anchor.contains(e.target))dismiss(false)
  },true)
  document.addEventListener('focusin',e=>{
    if(anchor&&!menu.contains(e.target)&&e.target!==anchor)dismiss(false)
  })
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-languages]')
    if(button){show(button);return}
    const choice=e.target.closest('[data-language]')
    if(choice){
      const code=choice.dataset.language,previous=anchor
      dismiss()
      if(code!==lang){
        useLanguage(code,true)
        changed()
        if(!previous.isConnected)document.querySelector('dialog[open] [data-languages]')?.focus()
      }
    }else dismiss(false)
  })
  document.addEventListener('keydown',e=>{
    const button=e.target.closest('[data-languages]')
    if(!anchor){
      if(button&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();show(button)}
      return
    }
    const items=[...menu.children],i=items.indexOf(e.target)
    const move={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1}
    if(e.key==='Escape'||e.key==='Tab')dismiss()
    else if(Object.hasOwn(move,e.key))items[move[e.key]].focus()
    else return
    if(e.key!=='Tab')e.preventDefault()
    e.stopPropagation()
  },true)
  return dismiss
}
