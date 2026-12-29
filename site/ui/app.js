import {city,district,mount,areas,areaName,start,sites} from '../core/city.js'
import {TIME_SCALE,ticksPerSecond,region,missions,linesAllowed,fleetAllowed} from '../core/shifts.js'
import {create,live,finished,won,preview,step,help,build,buy,transfer,turbo,turboCount,line,unline,upgrade,limit,canAdd,full,fee,PRICE,COST,lineup,SLOTS} from '../core/game.js'
import {nearestKitchen} from '../core/map.js'
import {explore} from './explore.js'
import {saved,summary} from '../io/atlas.js'
import {load,save,slot,connect,valid} from '../io/session.js'
import {audio} from '../io/feedback.js'
import {scenery} from '../graphics/scenery.js'
import {viewport} from '../graphics/view.js'
import {bind} from './pointer.js'
import {chooser,info,money,waveIndex,shopName} from './panels.js'
import {$,set,hud,flash,soundButtons} from './hud.js'

const android=document.documentElement.hasAttribute('data-android')
const controls=android?'android':matchMedia('(pointer:coarse)').matches?'touch':'keyboard'
const profile=load(),fx=audio(profile)
const dlg=$('dialog'),canvas=$('#map'),view=viewport(canvas)
const ui={speed:1,lens:1,paused:false,tool:'',source:-1,target:-1,preview:null,guide:false,plan:false,seen:{}}
let g=null,panel='',stage=profile.mode||missions.findIndex((m,i)=>m&&!profile.won[i])
let warming,loading=false,timer,warning=false,best=false,previous=0,acc=0,lastSave=0,lastHUD=0,lastDraw=0,repaint=false
if(stage<1)stage=1

function toast(msg,ms=2100){
  clearTimeout(timer)
  set('#toast',msg);$('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,ms)
}
function persist(){
  if(g&&!finished(g)){
    const {guide,plan,coach,paused,speed,seen}=ui
    profile.runs[slot(g.mode,g.area)]={game:g,guide,plan,coach,paused,speed,seen}
  }
  if(!save(profile)&&!warning){warning=true;toast('Не удалось сохранить прогресс')}
}
function mix(){fx.sync(g,ui,panel,view.k)}
function update(force=true){
  if(g){ui.tracking=view.tracking;ui.site=view.site;hud(g,ui,view)}
  mix()
  if(force)repaint=true
}
function resetTool(){
  Object.assign(ui,{tool:'',source:-1,target:-1,preview:null,approaches:null,keep:false,bot:0,origin:-1})
}
function close(){
  panel='';dlg.close();previous=performance.now()
  update()
}
function cancel(){
  resetTool();update()
}
function open(id,arg){
  const [title,body,style]=info(g,profile,controls)[id](arg)
  panel=id
  mix()
  const required=id==='end'||id==='upgrade'
  dlg.className=style||''
  $('.close').hidden=required
  $('dialog section').innerHTML='<h1 id="title">'+title+'</h1>'+body
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
  $('#toast').hidden=true
}
function choose(n){
  profile.mode=n
  if(n)stage=n
  for(const b of document.querySelectorAll('[data-a=mode]'))b.setAttribute('aria-pressed',+b.dataset.v===Number(!!n))
  const {body,run}=chooser(profile)
  $('#briefing').innerHTML=body
  set('.launch span',run?'Продолжить':n?'Начать миссию':'Начать игру')
  $('.again').hidden=!run
  clearTimeout(warming)
  const id=n?region(n):profile.area
  if(district(id))warming=setTimeout(()=>view.prepare(id,true,scenery(n,run?.day??1,id)),130)
  persist()
}
function home(){
  persist()
  g=null;close()
  document.body.className='home';$('#start').hidden=false;$('#playfield').inert=true;$('#toast').hidden=true
  choose(profile.mode)
}
function openWorld(){
  explore(profile,custom,area=>{profile.area=area;choose(0);launch(0)})
}
async function custom(source,stored){
  const area=mount(source)
  profile.area=area.id
  profile.records[area.id]??=0
  profile.places=[summary(area),...profile.places.filter(p=>p.id!==area.id)]
  choose(0)
  await launch(0)
  if(!stored)toast('Не удалось сохранить карту. Она доступна до закрытия игры.',4200)
}
async function launch(n,fresh=false,seed=Date.now()){
  const a=n?region(n):profile.area
  loading=true
  clearTimeout(warming)
  const wait=setTimeout(()=>document.body.classList.add('loading'),110)
  try{
    if(a>=areas.length&&!district(a)){
      const source=await saved(a)
      if(!source||source.meta.id!==a)throw Error('missing')
      mount(source)
    }
    const savedRun=profile.runs[slot(n,a)]
    const day=!fresh&&savedRun&&valid(savedRun,slot(n,a))?savedRun.game.day:1
    await view.prepare(a,false,scenery(n,day,a))
  }catch{
    if(a>=areas.length&&!g)openWorld()
    else toast('Не удалось построить карту. Попробуйте ещё раз.')
    return
  }finally{
    loading=false
    clearTimeout(wait)
    document.body.classList.remove('loading')
  }
  const key=slot(n,a)
  const run=!fresh&&profile.runs[key]&&valid(profile.runs[key],key)?profile.runs[key]:null
  $('#omt').hidden=a<2
  const game=run?run.game:create(seed,n,a)
  profile.mode=n
  if(n)stage=n
  view.fit()
  g=game;best=false
  resetTool()
  Object.assign(ui,{speed:run?.speed||1,paused:!!run?.paused,guide:n===2&&!g.time&&(!run||!!run.guide),
    plan:run?!!run.plan:n===3||n===5,coach:run?.coach||'',seen:run?.seen||{}})
  canvas.setAttribute('aria-label','Карта · '+areaName(city(g))+'. '+(linesAllowed(g)?'Потяните от базы к кухне для быстрой линии. ':'')+'Нажмите на дом для турбо. Нажмите на застрявшего робота, чтобы помочь.')
  lastSave=lastHUD=lastDraw=acc=0
  close()
  $('#toast').hidden=true;$('#start').hidden=true;$('#playfield').inert=false;document.body.className=''
  view.reset()
  if(g.day===1&&a<2)view.intro(g)
  update();view.draw(g,ui,performance.now(),true)
  g.events.length=0
  if(!live(g))open('upgrade')
  else if(!run&&(!n||n===4))toast(areaName(city(g))+' · '+shopName(g.waves[0].from))
  previous=performance.now()
  persist()
}
function settle(){
  resetTool()
  if(g.state==='break'){
    fx.play('break');open('upgrade')
  }else if(finished(g)){
    delete profile.runs[slot(g.mode,g.area)]
    if(won(g))profile.won[g.mode]=Math.max(profile.won[g.mode]||0,g.done)
    if(!g.mode&&g.done>profile.records[g.area]){profile.records[g.area]=g.done;best=true}
    fx.play(won(g)||best?'won':'lost')
    open('end',best)
  }
  update();persist()
}
function events(now){
  if(!g.events.length)return
  view.emit(g,g.events,now)
  for(const e of g.events){
    const urgent=e.kind==='spawn'&&g.orders.find(o=>o.id===e.value)?.star
    fx.play(urgent?'star':e.kind)
    if(g.mode===1){
      const lesson=e.kind==='stuck'?'help':urgent&&turboCount(g)?'turbo':''
      if(lesson&&!ui.seen[lesson]){
        ui.coach=lesson;ui.seen[lesson]=true
        view.fit();view.intro(g)
        flash(lesson==='help'?'.aid':'.boost','ready')
      }
      if(ui.coach===e.kind)ui.coach=''
    }
    if(e.kind==='combo'){flash('#combo');toast('Серия '+e.value+'  ·  +100 ₽',1580)}
    if(!ui.seen[e.kind]&&['ice','drift','puddle'].includes(e.kind)){
      const message={ice:'Гололёд · голубые участки замедляют роботов',drift:'Сугроб · роботы нашли объезд',puddle:'Оттепель · в лужах роботы едут медленнее'}
      toast(message[e.kind],2800);ui.seen[e.kind]=true
    }
    if(e.kind==='expiry')toast('Время второй линии истекло')
    if(e.kind==='keep'){flash('#cash');flash('.reserve','ready')}
    if(e.kind==='buy'&&full(g)){flash('.reserve','ready');toast('Парк укомплектован · доступна вторая линия',3200)}
    if(e.kind==='charged')flash('.boost','ready')
    if(['paid','hot','express'].includes(e.kind)){
      flash('#cash');flash('#done')
      if(fleetAllowed(g)&&g.cash>=PRICE&&g.cash-e.value<PRICE&&g.robots.length<g.bases.length*4)flash('.buy','ready')
      if(fleetAllowed(g)&&g.cash>=COST&&g.cash-e.value<COST)flash('.build','ready')
    }
    if(e.kind==='late'||e.kind==='refused')flash('#lost')
  }
  g.events.length=0
  update()
}
function applied(){
  resetTool();close();events(performance.now());persist()
}
function tool(name,n){
  if(ui.tool===name){cancel();return}
  cancel();close()
  if(full(g)&&name==='buy'){open('fleet');return}
  if(full(g)&&name==='build'){open('reserve');return}
  if(name==='turbo'){
    if(!turboCount(g)){toast('Ещё '+(limit(g)-g.charge)+' до заряда турбо');return}
    if(!g.orders.some(o=>!o.boost)){toast('Нет заказов для ускорения');return}
  }
  if(name==='buy'){
    if(g.cash<PRICE){toast('На робота не хватает '+money(PRICE-g.cash));return}
    const free=g.bases.filter(b=>canAdd(g,b))
    if(!free.length){toast('Все места заняты. Откройте ещё одну базу');return}
    if(free.length===1){if(buy(g,free[0]))applied();return}
  }
  if(name==='build'){
    if(g.bases.length===sites.length){toast('Все площадки уже заняты');return}
    if(g.cash<COST){toast('На базу не хватает '+money(COST-g.cash));return}
    ui.approaches=sites.map(i=>g.bases.includes(i)?null:nearestKitchen(g,i))
  }
  if(name==='transfer'){
    ui.bot=n;ui.origin=g.robots[n-1].home
  }
  if(name==='build'||name==='transfer'||name==='buy'||name==='turbo')view.fit()
  if(view.tracking||name==='line'&&view.k>5)view.fit()
  ui.tool=name
  update()
}
function over(node){
  if(ui.tool!=='line'||ui.source<0||ui.target===node)return
  ui.target=node
  ui.preview=preview(g,ui.source,node,ui.keep)
  update()
}
function drag(source,to){
  if(!g||!live(g)||!linesAllowed(g)||dlg.open)return
  if(ui.tool!=='line'){resetTool();ui.tool='line'}
  if(ui.source<0)ui.source=source
  over(to)
}
function connectLine(a,b){
  if(!linesAllowed(g))return
  const to=g.waves[0].from
  if(ui.guide&&!(a===start&&b===to||a===to&&b===start)){
    cancel();toast('Соедините базу и «'+shopName(to)+'»');return
  }
  const path=preview(g,a,b,ui.keep)
  if(!path){if(a!==b)toast('Выберите два участка тротуара');return}
  const moved=line(g,a,b,ui.keep)
  if(moved){
    const first=ui.guide
    ui.guide=false
    const cut=path.truncated?' · лимит длины':''
    const delta=(path.saving*TIME_SCALE).toFixed(1).replace('.',',')
    const result=path.saved?'Теперь успеют ещё '+path.saved:('−'+delta+' с за проезд')
    toast(ui.keep?'Две линии · −'+money(fee(g)):first?'Линия ×2,6 · робот уже в пути':'Линия · '+Math.round(path.length)+' м'+cut+' · '+result,1700)
  }else if(ui.keep){toast('Выберите другой путь. Деньги остались в кассе.');return}
  else toast('Линия уже здесь')
  applied()
}
function quick(id){
  const o=g.orders.find(o=>o.id===id)
  if(!o){cancel();return}
  if(o.boost){toast('Турбо уже работает');return}
  if(turbo(g,id)){applied();return}
  open('orders')
}
function select(hit,node,marker){
  if(!g||!live(g)||dlg.open)return
  const type=hit?.type,id=hit?.id
  const guide=g.mode===2&&!view.tracking&&view.k<=5&&(marker?.type==='base'||marker?.type==='shop')&&
    type!=='order'&&(type!=='bot'||!g.robots[id-1]?.wait&&g.to!==g.waves[waveIndex(g)].from)
  if(ui.tool==='line'||!ui.tool&&(ui.guide||guide)){
    if(guide&&!ui.tool)node=marker.node
    if(ui.source<0){
      if(ui.guide&&node!==start&&node!==g.waves[0].from){
        toast('Начните с базы или точки «'+shopName(g.waves[0].from)+'»')
        return
      }
      ui.tool='line';ui.source=node;ui.target=-1;ui.preview=null
      fx.play('click');update();return
    }
    if(ui.source===node)cancel()
    else connectLine(ui.source,node)
    return
  }
  if(ui.tool==='turbo'){if(type==='order')quick(id);else toast('Нажмите на жёлтый дом');return}
  if(ui.tool==='build'){
    if(type==='site'&&build(g,id)){
      applied();open('fleet',id)
    }else toast('Базу можно поставить только на свободной площадке')
    return
  }
  if(ui.tool==='buy'||ui.tool==='transfer'){
    if(type==='base'&&(ui.tool==='buy'?buy(g,id):transfer(g,ui.bot,id)))applied()
    else toast('Выберите подсвеченную базу со свободным местом')
    return
  }
  if(type==='dog'){view.pet(id);fx.play('pet');return}
  if(type==='order')quick(id)
  if(type==='base')open('fleet',id)
  if(type==='shop')open('shop',id)
  if(type==='bot'){
    const r=g.robots[id-1]
    if(help(g,id))applied()
    else if(r){
      if(view.tracking===id)open('robot',id)
      else watch(id)
    }
  }
}
function watch(n){
  ui.lens=1;ui.seen.watch=true
  view.focus(g.robots[n-1],n)
  close()
}
function resume(){
  ui.plan=ui.guide=ui.paused=false;ui.coach=''
  cancel()
  previous=performance.now()
}
function pause(){
  if(ui.plan||ui.guide||ui.paused||ui.coach)resume()
  else{ui.paused=true;cancel()}
  update();persist()
}
function skip(){
  if(['guide','plan','pause','coach'].includes(ui.hint))resume()
  else if(ui.hint)ui.seen[ui.hint]=true
  update();persist()
}
const panels=['menu','finance','objective','orders','fleet','robot','pickTransfer','reset','help','reserve']
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
    if(panel==='menu')open('menu')
  }catch{toast('Полноэкранный режим недоступен')}
}
async function advance(id){
  if(g.state!=='break'||!g.cards.includes(id))return
  loading=true
  try{await view.prepare(g.area,false,scenery(g.mode,g.day+1,g.area))}
  catch{toast('Не удалось подготовить карту. Попробуйте ещё раз.');return}
  finally{loading=false}
  if(!upgrade(g,id))return
  ui.plan=true;ui.paused=false
  view.fit()
  if(g.area<2)view.intro(g)
  fx.play('build')
  applied()
}
function act(a,v){
  if(loading)return
  const n=Number(v)
  if(g){
    if(!linesAllowed(g)&&['line','unline'].includes(a))return
    if(!fleetAllowed(g)&&['build','buy','purchase','fill','transfer','rehome','pickTransfer','reserve','keep','connect'].includes(a))return
  }
  if(a==='sound'){
    profile.sound=!profile.sound;fx.unlock();mix();fx.play('click')
    soundButtons(profile.sound);persist()
    if(panel==='menu')open('menu')
    return
  }
  fx.play('click')
  if(panels.includes(a)){cancel();open(a,n);return}
  switch(a){
    case 'world':openWorld();break
    case 'stage':choose(n);break
    case 'mode':choose(n?stage:0);break
    case 'area':profile.area=n;choose(0);break
    case 'start':launch(profile.mode);break
    case 'home':home();break
    case 'restart':launch(profile.mode,true);break
    case 'repeat':launch(g.mode,true,g.seed);break
    case 'advance':launch(n);break
    case 'close':close();break
    case 'skip':skip();break
    case 'cancel':cancel();break
    case 'screen':fullscreen();break
    case 'perk':advance(v);break
    case 'line':case 'turbo':case 'build':case 'buy':case 'transfer':tool(a,n);break
    case 'keep':tool('line');ui.keep=true;break
    case 'boost':quick(n);break
    case 'unline':unline(g);applied();break
    case 'connect':connectLine(Math.floor(n/100),n%100);break
    case 'purchase':case 'fill':{
      const count=a==='fill'?Math.min(SLOTS-lineup(g,n).length,Math.floor(g.cash/PRICE)):1
      if(count&&buy(g,n)){
        for(let i=1;i<count;i++)buy(g,n)
        applied()
        if(ui.plan&&canAdd(g,n)&&g.cash>=PRICE)open('fleet',n)
      }
      break
    }
    case 'rehome':if(transfer(g,Math.floor(n/10),n%10))applied();break
    case 'watch':watch(n);break
    case 'assist':case 'rescue':if(help(g,n||g.robots.find(r=>r.wait)?.n))applied();break
    case 'pause':pause();break
    case 'speed':
      if(view.tracking)ui.lens=n
      else ui.speed=n
      resume();persist();break
    case 'in':view.scale(1.68);break
    case 'out':view.scale(1/1.68);break
    case 'fit':view.fit();break
  }
  update()
}
export function back(){
  if(loading)return true
  const layer=document.querySelector('dialog[open]')
  if(layer){
    if(layer===dlg&&['end','upgrade'].includes(panel))home()
    else if(layer.dispatchEvent(new Event('cancel',{cancelable:true})))layer.close()
  }else if(!g)return false
  else if(ui.tool)cancel()
  else if(view.tracking)act('fit')
  else open('menu')
  return true
}
function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  fx.unlock()
  if(loading||dlg.open||!g||!live(g))return
  if(e.code==='Escape'){
    back();return
  }
  const action={KeyM:'sound',Space:'pause',KeyQ:'line',KeyW:'turbo',KeyR:'buy',KeyB:'build',KeyF:'fit',KeyH:'help',KeyS:'assist',KeyO:'orders',Equal:'in',Minus:'out'}[e.code]
  if(action){
    if(e.code==='Space'&&document.activeElement?.matches('button:focus-visible'))return
    e.preventDefault();act(action)
  }else if(['1','2','4'].includes(e.key))act('speed',+e.key)
}
function frame(now){
  requestAnimationFrame(frame)
  const elapsed=Math.min(Math.max(0,now-previous),250)
  previous=now
  if(!g||loading||document.hidden)return
  if(view.tracking!==ui.tracking||ui.tool==='build'&&view.site!==ui.site)update()
  const run=live(g)&&!ui.paused&&!ui.tool&&!ui.plan&&!ui.guide&&!ui.coach&&!dlg.open
  if(run){
    const last=waveIndex(g)
    acc+=elapsed*ticksPerSecond(view.tracking?ui.lens/12:ui.speed)
    while(acc>=1000&&live(g)){step(g);acc-=1000}
    events(now)
    if(!live(g))settle()
    else if(waveIndex(g)!==last&&g.waves[waveIndex(g)].from!==g.waves[last].from){
      flash('#wave')
      toast('Новый спрос · '+shopName(g.waves[waveIndex(g)].from),2000)
    }
    if(now-lastSave>=2500){lastSave=now;persist()}
  }
  if(run&&now-lastHUD>210){lastHUD=now;update(false)}
  if(!repaint&&(dlg.open||now-lastDraw<(view.k>=2||view.tracking?13:30)))return
  view.draw(g,ui,now,repaint||ui.guide||!!ui.tool,acc/1000)
  lastDraw=now;repaint=false
}
bind(canvas,view,{
  select,drag,cancel,over,unlock:fx.unlock,
  filter:()=>ui.tool==='turbo'?'order':ui.tool==='build'?'site':ui.tool==='buy'||ui.tool==='transfer'?'base':false,
  anchor:(hit,node)=>{
    if(!g||!live(g)||!linesAllowed(g)||ui.tool&&ui.tool!=='line'||!ui.tool&&view.k>5&&!ui.guide)return -1
    if(ui.source>=0)return ui.source
    return hit?.node??(ui.tool==='line'?node:-1)
  },
  finish(node){
    if(ui.tool!=='line')return
    if(ui.source===node)cancel()
    else connectLine(ui.source,node)
  }
})
function resize(){
  if(!g)return
  const n=view.tracking
  view.resize()
  if(n)view.focus(g.robots[n-1],n)
  else if(ui.guide||ui.coach)view.intro(g)
  update()
}
export function suspend(){
  if(!g){mix();return}
  if(live(g)&&!ui.guide&&!ui.coach&&!ui.plan&&!dlg.open)ui.paused=true
  persist();update()
}
dlg.addEventListener('input',e=>{
  const input=e.target,k=input.dataset.volume
  if(k!=='music'&&k!=='effects')return
  profile[k]=input.valueAsNumber
  input.nextElementSibling.textContent=input.value+'%'
  input.setAttribute('aria-valuetext',input.value+'%')
  fx.unlock();mix()
})
dlg.addEventListener('change',e=>{
  if(!e.target.dataset.volume)return
  if(e.target.dataset.volume==='effects')fx.play('click')
  persist()
})
document.addEventListener('keydown',key)
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-a]')
  if(!button)return
  fx.unlock()
  act(button.dataset.a,button.dataset.v)
})
dlg.addEventListener('cancel',e=>{
  e.preventDefault()
  if(!loading&&!['end','upgrade'].includes(panel))close()
})
dlg.addEventListener('click',e=>{
  if(e.target!==dlg||['end','upgrade'].includes(panel))return
  const r=dlg.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
})
addEventListener('resize',resize)
addEventListener('pagehide',suspend)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)suspend()
  else{previous=performance.now();update()}
})
document.addEventListener('fullscreenchange',()=>{
  const b=$('.top-tools [data-a=screen]')
  b.title=document.fullscreenElement?'В окне':'На весь экран'
  b.setAttribute('aria-label',b.title)
  b.querySelector('use').setAttribute('href',document.fullscreenElement?'#shrink':'#screen')
})
if(!document.fullscreenEnabled)$('.top-tools [data-a=screen]').hidden=true
soundButtons(profile.sound);choose(profile.mode)
if(!android)connect()
requestAnimationFrame(frame)
