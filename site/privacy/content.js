import {t,fmt} from '../i18n/text.js'

export function translatePolicy(article){
  article.querySelectorAll('h2,h3').forEach((el,i)=>el.textContent=t.ppHeadings[i])
  article.querySelectorAll('p').forEach((el,i)=>{
    const text=t['pp'+(i+1)]
    if(i===10){
      const links=[...el.querySelectorAll('a')].map((link,j)=>{
        link.textContent=j?t.ppHelp:t.ppDev
        return link.outerHTML
      })
      el.innerHTML=fmt(text,...links)
    }else{
      el.textContent=text
      if(i>=4&&i<=6){
        const label=document.createElement('strong')
        label.textContent=t.ppKinds[i-4]
        el.prepend(label,' · ')
      }
    }
  })
}
