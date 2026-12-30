import {robotNo as num,t as tr,fmt,lang,decimal,mission,day,seconds as secs,meters,tally,bases,robots,deliveries} from '../i18n/text.js'
import {cityName,areaName,placeName,shopName} from '../i18n/places.js'
import {city,sites} from '../core/city.js'
import {calendar} from '../core/seasons.js'
import {missions,HZ,PERIOD,TIME_SCALE,secondsAt1x,fleetAllowed,linesAllowed} from '../core/shifts.js'
import {PRICE,COST,SLOTS,limit,turboCount,lossLimit,fee,full} from '../core/game.js'
import {pad,money,icon,waveIndex,savedTime,dayTitle,seasonIcon,seasonTip,degrees,previewDay} from './panels.js'

export const $=s=>document.querySelector(s)
const all=s=>document.querySelectorAll(s)
export function set(s,v){
  const node=$(s)
  if(node.textContent!==String(v))node.textContent=v
}
function html(s,v){
  const node=$(s)
  if(node.dataset.mark!==v){node.dataset.mark=v;node.innerHTML=v}
}
function toggle(s,on){
  const node=$(s)
  if(node.hidden===on)node.hidden=!on
}
export function flash(s,cls='pop'){
  const n=$(s)
  n.classList.remove(cls)
  requestAnimationFrame(()=>{n.classList.add(cls)})
}
export function soundButtons(enabled){
  for(const b of all('nav [data-a=sound],.top-tools [data-a=sound]')){
    b.title=enabled?tr.mute:tr.unmute
    b.setAttribute('aria-label',b.title)
    b.querySelector('use').setAttribute('href',enabled?'#sound':'#quiet')
  }
}
function meter(s,n,size,step=size){
  html(s,Array.from({length:size},(_,i)=>'<i'+(i<n?' class="'+(i<Math.floor(n/step)*step?'full lit':'lit')+'"':'')+'></i>').join(''))
}
function controls(g,ui){
  const waiting=ui.paused||ui.guide||ui.plan||!!ui.coach
  const following=!!ui.tracking
  $('#rate').classList.toggle('slow',following)
  for(const b of all('#rate button')){
    if(b.dataset.a==='speed'){
      const label=following?'1/'+(12/b.dataset.v)+'×':b.dataset.v+'×'
      if(b.textContent!==label)b.textContent=label
    }
    const checked=b.dataset.a==='pause'?waiting:!waiting&&+b.dataset.v===(following?ui.lens:ui.speed)
    b.classList.toggle('selected',checked);b.setAttribute('aria-pressed',checked)
  }
  const pause=$('[data-a=pause]')
  pause.querySelector('use').setAttribute('href',waiting?'#play':'#pause')
  pause.title=(waiting?tr.resume:tr.paused)+' · '+tr.space
  pause.setAttribute('aria-label',waiting?tr.resume:tr.paused)
  for(const b of all('#dock .action'))b.setAttribute('aria-pressed',b.dataset.a===ui.tool)
  const fleet=fleetAllowed(g),max=fleet&&full(g),lines=linesAllowed(g)
  toggle('.aid',!lines);toggle('.lane',lines)
  toggle('.buy',fleet&&!max);toggle('.build',fleet&&!max);toggle('.reserve',max)
  $('#tools').classList.toggle('lesson',!fleet)
  if(max){
    set('#fee',g.reserve?fmt(tr.leftTime,secs(Math.ceil(secondsAt1x(g.reserve.until-g.time)))):money(fee(g))+' · '+secs(PERIOD*TIME_SCALE))
    $('.reserve').classList.toggle('active',!!g.reserve)
    $('.reserve').classList.toggle('locked',!g.reserve&&g.cash<fee(g))
  }
  $('.buy').classList.toggle('locked',g.cash<PRICE||g.robots.length===g.bases.length*SLOTS)
  $('.build').classList.toggle('locked',g.cash<COST||g.bases.length===sites.length)
  $('.boost').classList.toggle('locked',!turboCount(g))
}
const note=(title,body)=>title+'<small>'+body+'</small>'
function prompt(g,ui){
  if(ui.tool==='line'){
    const t=ui.preview
    if(ui.guide&&!t)return ui.source<0?note(tr.baseOrShop,tr.highlight):
      ui.source===0?note(tr.nowShop,shopName(g.waves[0].from)):note(tr.nowBase,tr.purple)
    if(!t&&ui.keep)return note(ui.source<0?tr.startSecond:tr.endSecond,fmt(tr.afterMove,money(fee(g))))
    if(!t)return ui.source<0?note(tr.lineStart,tr.twoPaths):note(tr.lineEnd,fmt(tr.maxLength,meters(g.range)))
    const impact=t.saved||t.risk?fmt(tr.impact,t.saved,t.risk):t.later?fmt(tr.delay,t.earlier,t.later):
      fmt(tr.saving,secs(decimal(t.saving*TIME_SCALE)))
    return note(tr.line+' · '+Math.round(t.length)+' / '+meters(g.range),(t.truncated?'<b>'+tr.limit+' · </b>':'')+impact)
  }
  if(ui.tool==='turbo')return note(tr.yellow,tr.untilDrop)
  if(ui.tool==='transfer')return fmt(tr.newHome,num(ui.bot))
  if(ui.tool==='build'){
    const a=ui.approaches[ui.site]
    if(a)return note(shopName(a.to)+' · '+meters(Math.round(a.length)),fmt(tr.fourFor,money(COST)))
    return note(tr.tapPlus,tr.nearestKitchen)
  }
  if(ui.tool==='buy')return tr.whereBuy
  return ''
}
function hint(g,ui){
  if(ui.guide)return ['guide',note(...tr.guide)]
  if(ui.plan){
    if(g.mode===3)return ['plan',note([tr.titles[2],bases(g.bases.length),robots(g.robots.length)].join(' · '),tr.prep)]
    const cal=calendar(g)
    const title=cal?.holiday?tr.newYear:cal?previewDay(cal):day(g.day)
    const tip=g.mode===5&&g.day===1?tr.snowPrep:cal?seasonTip(cal,g.perks.grip):tr.canPlan
    return ['plan',note(title+' · '+tally(g.jobs.length),tip)]
  }
  if(ui.coach==='help')return ['coach',note(...tr.stuckTip)]
  if(ui.coach==='turbo')return ['coach',note(...tr.rushTip)]
  if(ui.paused)return ['pause',note(tr.paused,tr.whilePaused[fleetAllowed(g)?2:linesAllowed(g)?1:0])]
  const sec=g.tick/HZ,w=waveIndex(g)
  if(g.mode===2&&w&&sec-w*PERIOD<9&&![g.from,g.to].includes(g.waves[w].from))
    return ['wave'+w,note(tr.newShop[0]+' · '+shopName(g.waves[w].from),tr.newShop[1])]
  if(!g.mode&&g.day===1&&sec<3){
    const cal=calendar(g)
    return ['june',note(previewDay(cal)+' · '+tr.months,seasonTip(cal,g.perks.grip))]
  }
  if(g.mode!==1)return []
  if(!ui.seen.help&&sec<2)return ['go',note(...tr.collect)]
  if(!g.turbos&&turboCount(g)&&g.orders.some(o=>o.star&&!o.boost))return ['boost',note(...tr.boostTip)]
  if(g.done===2&&!ui.seen.watch&&!g.robots.some(r=>r.wait))return ['watch',note(...tr.followTip)]
  return []
}
export function hud(g,ui,view){
  const seconds=g.tick/HZ,m=missions[g.mode],w=waveIndex(g),station=g.waves[w],prefix=g.mode?mission(g.mode):'∞'
  const minutes=480+Math.min(839,Math.floor(seconds*840/(g.span||3*PERIOD)))
  set('#time',pad(Math.floor(minutes/60))+':'+pad(minutes%60))
  const cal=calendar(g),field=$('#playfield')
  const theme=cal?seasonIcon(cal):''
  if(field.dataset.season!==theme){
    field.dataset.season=theme
    $('#stats [data-a=orders] use').setAttribute('href',cal?.holiday?'#gift':'#parcel')
  }
  set('#day',dayTitle(g,innerWidth<550))
  set('#cash',money(g.cash));set('#done',g.done)
  set('#target',m?g.done>=m.target?' ✓':' / '+m.target:'')
  $('#target').classList.toggle('met',!!m&&g.done>=m.target)
  $('#stats [data-a=orders]').title=m?tr.target+' · '+deliveries(m.target):tr.orders
  set('#lost',g.lost);set('#bots',g.robots.length)
  set('#ceiling',' / '+lossLimit(g))
  $('#lost').classList.toggle('warn',g.lost+1>=lossLimit(g))
  $('#level').classList.toggle('endless',!g.mode)
  const map=city(g)
  const place=g.mode&&innerWidth>=1040?cityName(map)+' · '+areaName(map):g.mode===4||g.mode===5?cityName(map):areaName(map)
  set('#level',prefix);set('#place',place)
  const weather=(g.rain&&theme!=='rain'?icon('rain'):'')+(g.closed>=0&&!g.driftUntil?icon('cone'):'')
  html('#weather',(theme?icon(theme):'')+weather+(cal?'<span>'+dayTitle(g)+'</span>'+(degrees(cal)?'<b>'+degrees(cal)+'</b>':''):''))
  $('.mission').title=cal?dayTitle(g)+' · '+seasonTip(cal,g.perks.grip):tr.plan
  const left=Math.ceil(secondsAt1x((w+1)*PERIOD*HZ-g.tick)),next=g.waves[w+1]
  const announce=next&&next.from!==station.from&&left<=6*TIME_SCALE
  set('#busy',announce?(lang==='ar'?'← ':'→ ')+shopName(next.from):shopName(station.from))
  $('#wave').classList.toggle('soon',!!announce)
  set('#soon',next?secs(left):fmt(tr.left,g.jobs.length-g.spawned+g.orders.length))
  $('#wave').title=next?fmt(tr.nextIn,shopName(next.from),secs(left)):tr.endShift
  set('#series',tr.streak+(innerWidth>550?' · ':' ')+g.combo)
  meter('#bonus',g.combo%5||Number(g.combo>0)*5,5)
  set('#energy',turboCount(g))
  meter('#charge',g.charge,limit(g)*2,limit(g))
  set('#gain',g.saved*TIME_SCALE<1?'×'+decimal(2.6):'−'+savedTime(g,true))
  $('.lane').title=tr.saved+' · '+savedTime(g)+' · Q'
  const stuck=g.robots.find(r=>r.wait)
  toggle('#sos',!!stuck&&(g.mode!==1||!!ui.tool))
  const call=stuck?num(stuck.n)+' · '+secs(Math.ceil(secondsAt1x(stuck.wait))):tr.allGood
  if(g.mode===1&&!ui.tool){
    const button=$('.aid')
    button.disabled=!stuck
    button.classList.toggle('locked',!stuck)
    set('#aid-state',call)
  }else if(stuck)set('#sos',tr.aid+' '+call)
  const line=prompt(g,ui)
  toggle('#status',!!line)
  if(line){
    html('#status span',line)
    toggle('#status [data-a=unline]',ui.tool==='line'&&!ui.keep&&!!g.lane.length)
  }
  const [id,body]=hint(g,ui)
  ui.hint=id
  const on=!!id&&!line&&(!view.tracking||!!ui.coach)&&!ui.seen[id]
  toggle('#hint',on)
  if(on){
    $('#hint').classList.toggle('compact',id==='pause')
    html('#hint span',body)
    html('[data-a=skip]',id==='plan'?tr.go:id==='pause'?icon('play'):icon('close'))
    const skip=$('[data-a=skip]')
    skip.classList.toggle('start-day',id==='plan')
    skip.title=id==='plan'?tr.startShift:id==='pause'?tr.resume:tr.skip
    skip.setAttribute('aria-label',skip.title)
  }
  toggle('#follow',!!view.tracking&&!line&&!on)
  if(view.tracking){
    const r=g.robots[view.tracking-1]
    const destination=placeName(city(g).points[r.goal].name)
    const action=r.wait?fmt(tr.rescueIn,secs(Math.ceil(secondsAt1x(r.wait)))):
      g.slick?.includes(r.edge)?cal?.snow?tr.ice:tr.puddles:tr[r.mode]
    set('#follow b',num(r.n)+' · '+action+' · '+Math.round(r.battery)+'%')
    const left=view.metres(g,r)
    set('#follow small',destination+(left>0?' · '+meters(Math.ceil(left)):''))
  }
  $('#elapsed').style.transform='scaleX('+Math.min(1,seconds/(g.span||3*PERIOD))+')'
  controls(g,ui)
}
