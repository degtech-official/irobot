import {city,areaName,sites} from '../core/city.js'
import {calendar} from '../core/seasons.js'
import {missions,HZ,PERIOD,TIME_SCALE,secondsAt1x,fleetAllowed,linesAllowed} from '../core/shifts.js'
import {PRICE,COST,SLOTS,limit,turboCount,lossLimit,fee,full} from '../core/game.js'
import {pad,money,icon,shopName,waveIndex,plural,modeNames,savedTime,dayTitle,seasonIcon,seasonTip,tally,degrees,previewDay} from './panels.js'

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
    b.title=enabled?'Выключить звук':'Включить звук'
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
  pause.title=(waiting?'Продолжить':'Пауза')+' · Пробел'
  pause.setAttribute('aria-label',waiting?'Продолжить':'Пауза')
  for(const b of all('#dock .action'))b.setAttribute('aria-pressed',b.dataset.a===ui.tool)
  const fleet=fleetAllowed(g),max=fleet&&full(g),lines=linesAllowed(g)
  toggle('.aid',!lines);toggle('.lane',lines)
  toggle('.buy',fleet&&!max);toggle('.build',fleet&&!max);toggle('.reserve',max)
  $('#tools').classList.toggle('lesson',!fleet)
  if(max){
    set('#fee',g.reserve?'Осталось '+Math.ceil(secondsAt1x(g.reserve.until-g.time))+' с':money(fee(g))+' · '+PERIOD*TIME_SCALE+' с')
    $('.reserve').classList.toggle('active',!!g.reserve)
    $('.reserve').classList.toggle('locked',!g.reserve&&g.cash<fee(g))
  }
  $('.buy').classList.toggle('locked',g.cash<PRICE||g.robots.length===g.bases.length*SLOTS)
  $('.build').classList.toggle('locked',g.cash<COST||g.bases.length===sites.length)
  $('.boost').classList.toggle('locked',!turboCount(g))
}
function prompt(g,ui){
  if(ui.tool==='line'){
    const t=ui.preview
    if(ui.guide&&!t)return ui.source<0?'Укажите базу или кухню<small>Обе точки выделены красным</small>':ui.source===0?'Теперь нажмите на кухню<small>'+shopName(g.waves[0].from)+'</small>':'Теперь нажмите на базу<small>Фиолетовый значок с молнией</small>'
    if(!t&&ui.keep)return (ui.source<0?'Укажите начало':'Укажите конец')+' второй линии<small>'+money(fee(g))+' после переноса</small>'
    if(!t)return ui.source<0?'Укажите начало быстрой линии<small>Выберите две точки на тротуарах</small>':'Укажите конец линии<small>Можно провести до '+g.range+' м</small>'
    const impact=t.saved||t.risk?'Успеют ещё '+t.saved+' · под угрозой '+t.risk:
      t.later?'Раньше '+t.earlier+' · позже '+t.later:
      'Экономия '+(t.saving*TIME_SCALE).toFixed(1).replace('.',',')+' с за проезд'
    return 'Линия · '+Math.round(t.length)+' / '+g.range+' м<small>'+(t.truncated?'<b>Лимит. </b>':'')+impact+'</small>'
  }
  if(ui.tool==='turbo')return 'Нажмите на жёлтый дом<small>Турбо до вручения заказа</small>'
  if(ui.tool==='transfer')return 'Выберите новую базу для №'+String(ui.bot).padStart(3,'0')
  if(ui.tool==='build'){
    const a=ui.approaches[ui.site]
    if(a)return shopName(a.to)+' · '+Math.round(a.length)+' м<small>База на 4 места за '+money(COST)+'</small>'
    return 'Нажмите на плюс · 4 места<small>Расстояние до ближайшей кухни</small>'
  }
  if(ui.tool==='buy')return 'На какой базе поставить робота?'
  return ''
}
function hint(g,ui){
  if(ui.guide)return ['guide','От базы до лапшичной · 1 км<small>Проведите линию или нажмите на оба значка</small>']
  if(ui.plan){
    if(g.mode===3)return ['plan','Час пик · '+g.bases.length+' '+plural(g.bases.length,'база','базы','баз')+' · '+g.robots.length+' '+plural(g.robots.length,'робот','робота','роботов')+'<small>До старта расставьте базы и купите роботов</small>']
    const cal=calendar(g)
    const title=cal?.holiday?'С Новым годом!':cal?previewDay(cal):'День '+g.day
    const tip=g.mode===5&&g.day===1?'До старта откройте базы и купите роботов. Сроки удвоены.':cal?seasonTip(cal,g.perks.grip):'Можно открыть базы и перенести линию'
    return ['plan',title+' · '+tally(g.jobs.length)+'<small>'+tip+'</small>']
  }
  if(ui.coach==='help')return ['coach','Робот <b>застрял</b> на бордюре<small>Нажмите «Помочь» или на самого робота</small>']
  if(ui.coach==='turbo')return ['coach','Срочный заказ · нужно <b>турбо</b><small>Нажмите на жёлтый дом со звездой</small>']
  if(ui.paused)return ['pause','Пауза<small>'+(fleetAllowed(g)?'Можно менять линию и управлять парком':linesAllowed(g)?'Можно перенести линию или включить турбо':'Можно помочь роботу или включить турбо')+'</small>']
  const sec=g.tick/HZ,w=waveIndex(g)
  if(g.mode===2&&w&&sec-w*PERIOD<9&&![g.from,g.to].includes(g.waves[w].from))return ['wave'+w,'Новая кухня · '+shopName(g.waves[w].from)+'<small>Нажмите на базу и на новую кухню</small>']
  if(!g.mode&&g.day===1&&sec<3){
    const cal=calendar(g)
    return ['june',previewDay(cal)+' · день за месяц<small>'+seasonTip(cal,g.perks.grip)+'</small>']
  }
  if(g.mode!==1)return []
  if(!ui.seen.help&&sec<2)return ['go','Курьеры забирают заказы сами<small>Следите за роботами и берегите турбо для звёзд</small>']
  if(!g.turbos&&turboCount(g)&&g.orders.some(o=>o.star&&!o.boost))return ['boost','Дайте турбо заказу <b>со звездой</b><small>Коснитесь жёлтого дома на карте</small>']
  if(g.done===2&&!ui.seen.watch&&!g.robots.some(r=>r.wait))return ['watch','Нажмите на робота, чтобы ехать с ним<small>Крестик вернёт вас к карте района</small>']
  return []
}
export function hud(g,ui,view){
  const seconds=g.tick/HZ,m=missions[g.mode],w=waveIndex(g),station=g.waves[w],prefix=g.mode?'Миссия '+g.mode:'∞'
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
  $('#stats [data-a=orders]').title=m?'План · '+m.target+' доставок':'Заказы'
  set('#lost',g.lost);set('#bots',g.robots.length)
  set('#ceiling',' / '+lossLimit(g))
  $('#lost').classList.toggle('warn',g.lost+1>=lossLimit(g))
  $('#level').classList.toggle('endless',!g.mode)
  const map=city(g)
  const place=g.mode&&innerWidth>=1040?map.city+' · '+map.name:g.mode===4||g.mode===5?map.city:areaName(map)
  set('#level',prefix);set('#place',place)
  const weather=(g.rain&&theme!=='rain'?icon('rain'):'')+(g.closed>=0&&!g.driftUntil?icon('cone'):'')
  html('#weather',(theme?icon(theme):'')+weather+(cal?'<span>'+dayTitle(g)+'</span>'+(degrees(cal)?'<b>'+degrees(cal)+'</b>':''):''))
  $('.mission').title=cal?dayTitle(g)+' · '+seasonTip(cal,g.perks.grip):'План смены'
  const left=Math.ceil(secondsAt1x((w+1)*PERIOD*HZ-g.tick)),next=g.waves[w+1]
  const announce=next&&next.from!==station.from&&left<=6*TIME_SCALE
  set('#busy',announce?'→ '+shopName(next.from):shopName(station.from))
  $('#wave').classList.toggle('soon',!!announce)
  set('#soon',next?left+' с':'Ещё '+(g.jobs.length-g.spawned+g.orders.length))
  $('#wave').title=next?'Далее · '+shopName(next.from)+' через '+left+' с':'До конца смены'
  set('#series',(innerWidth>550?'Серия · ':'Серия ')+g.combo)
  meter('#bonus',g.combo%5||Number(g.combo>0)*5,5)
  set('#energy',turboCount(g))
  meter('#charge',g.charge,limit(g)*2,limit(g))
  set('#gain',g.saved*TIME_SCALE<1?'×2,6':'−'+savedTime(g,true))
  $('.lane').title='Сэкономлено на линии · '+savedTime(g)+' · Q'
  const stuck=g.robots.find(r=>r.wait)
  toggle('#sos',!!stuck&&(g.mode!==1||!!ui.tool))
  const call=stuck?'№'+String(stuck.n).padStart(3,'0')+' · '+Math.ceil(secondsAt1x(stuck.wait))+' с':'Все в норме'
  if(g.mode===1&&!ui.tool){
    const button=$('.aid')
    button.disabled=!stuck
    button.classList.toggle('locked',!stuck)
    set('#aid-state',call)
  }else if(stuck)set('#sos','Помочь '+call)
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
    html('[data-a=skip]',id==='plan'?'Поехали':id==='pause'?icon('play'):icon('close'))
    const skip=$('[data-a=skip]')
    skip.classList.toggle('start-day',id==='plan')
    skip.title=id==='plan'?'Запустить смену':id==='pause'?'Продолжить':'Пропустить подсказку'
    skip.setAttribute('aria-label',skip.title)
  }
  toggle('#follow',!!view.tracking&&!line&&!on)
  if(view.tracking){
    const r=g.robots[view.tracking-1]
    const destination=city(g).points[r.goal].name
    const action=r.wait?'Помощь через '+Math.ceil(secondsAt1x(r.wait))+' с':
      g.slick?.includes(r.edge)?cal?.snow?'Гололёд':'Лужи':modeNames[r.mode]
    set('#follow b','№'+String(r.n).padStart(3,'0')+' · '+action+' · '+Math.round(r.battery)+'%')
    const left=view.metres(g,r)
    set('#follow small',destination+(left>0?' · '+Math.ceil(left)+' м':''))
  }
  $('#elapsed').style.transform='scaleX('+Math.min(1,seconds/(g.span||3*PERIOD))+')'
  controls(g,ui)
}
