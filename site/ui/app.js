import {DAY,LIMIT,PAY,PRICE,COST,num,create,step,buy,build,transfer,help,missions,finished,won,demand,vacancies,canBuild} from '../core/game.js'
import {points} from '../core/map.js'
import {load,save,connect} from '../io/session.js'
import {viewport} from '../graphics/view.js'
import {bind} from './pointer.js'

const $=s=>document.querySelector(s),set=(s,v)=>{const p=$(s);if(p.textContent!==String(v))p.textContent=v}
const dlg=$('dialog'),canvas=$('#map'),view=viewport(canvas),profile=load()
const pad=n=>String(n).padStart(2,'0'),money=n=>n.toLocaleString('ru-RU')+' ₽'
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const states={pickup:'В ресторан',drop:'Везёт заказ',return:'На базу',idle:'Готов к работе',charge:'Заряжается'}
const summary=n=>missions[n].target+' доставок за '+n+(n===1?' день':' дня')
const duration=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60))
let g=null,speed=1,paused=false,placement=false,effects=[],timer,acc=0,previous=0,lastSave=0,lastHUD='',lastDraw=0,warned=false
let selected=profile.mode,stage=selected||missions.findIndex((m,i)=>m&&!profile.won[i])
if(stage<1)stage=1

function persist(){
  if(g&&!finished(g))profile.runs[g.mode]={game:g,speed,paused}
  if(!save(profile)&&!warned){warned=true;toast('Браузер не сохраняет прогресс')}
}
function toast(s){
  clearTimeout(timer);set('#toast',s);$('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,2400)
}
function choose(n){
  selected=profile.mode=n
  if(n)stage=n
  const run=profile.runs[n],m=missions[n]
  for(const b of document.querySelectorAll('[data-a=mode]'))b.setAttribute('aria-pressed',+b.dataset.v===Number(!!n))
  const tracks=missions.slice(1).map((_,i)=>{
    const j=i+1,done=profile.won[j],played=profile.runs[j]
    return '<button data-a="stage" data-v="'+j+'" aria-pressed="'+(j===n)+'" class="'+(done?'complete':played?'ongoing':'')+'" aria-label="Миссия '+j+' · '+missions[j].title+(done?' · Пройдена':played?' · В процессе':'')+'">'+j+(done?icon('check'):'')+'</button>'
  }).join('')
  const desc=run?'День '+run.game.day+' · Доставлено '+run.game.done+' · '+money(run.game.cash):
    n?summary(n)+(profile.won[n]?' · Рекорд '+profile.won[n]:''):'Успейте доставить как можно больше заказов до восьмой жалобы.'
  $('#briefing').innerHTML=(n?'<div class="tracks">'+tracks+'</div>':'<div class="record">'+icon('cup')+'Рекорд по доставкам · '+profile.best+'</div>')+
    '<h1>'+(n?m.title:run?.game.legacy?'Прошлая смена':'Бесконечный режим')+'</h1><p>'+desc+'</p>'
  set('.launch span',run?'Продолжить':n?'Начать миссию':'Начать игру')
  $('.again').hidden=!run
}
function hide(){
  dlg.close();placement=false;view.invalidate();previous=performance.now()
}
function home(){
  hide();persist();g=null
  document.body.className='home';$('#start').hidden=false;$('#playfield').inert=true;$('#toast').hidden=true
  choose(selected)
}
function launch(n,fresh=false){
  if(g&&!finished(g)&&n!==g.mode)persist()
  const run=!fresh&&profile.runs[n]
  selected=profile.mode=n
  g=run?run.game:create(Date.now(),n)
  speed=run?run.speed:1;paused=false;effects=[];acc=0;lastHUD='';lastDraw=0
  hide();$('#toast').hidden=true;$('#start').hidden=true;$('#playfield').inert=false;document.body.className=''
  update();view.resize();view.draw(g,false,performance.now(),[],true)
  if(g.legacy)toast('Перенесённая смена · вне зачёта')
  persist()
}
function update(){
  if(!g)return
  const m=missions[g.mode],minutes=480+Math.min(720,Math.floor((g.time/DAY-g.day+1)*720))
  const stuck=g.robots.find(r=>r.wait>0),free=vacancies(g)
  const key=[minutes,g.day,g.cash,g.done,g.lost,g.robots.length,speed,paused,placement,free,stuck?.n].join()
  if(key===lastHUD)return
  lastHUD=key
  const reached=m&&g.done>=m.target
  set('#time',pad(Math.floor(minutes/60))+':'+pad(minutes%60));set('#day','День '+g.day+(m?' из '+g.mode:''))
  set('#cash',money(g.cash));set('#done',g.done);set('#lost',g.lost);set('#bots',g.robots.length);set('#limit',LIMIT)
  set('#objective',m?'Доставки':'Доставлено');set('#target',m?' / '+m.target:'')
  $('#elapsed').style.transform='scaleX('+((minutes-480)/720)+')'
  $('#done').classList.toggle('met',!!reached)
  $('#lost').classList.toggle('danger',g.lost>=5)
  set('#level',m?'Миссия '+g.mode:'∞')
  set('#detail',m?(reached?'План выполнен · доиграйте смену':m.title):'Адресов свободно · '+free)
  $('.mission').classList.toggle('warn',!m&&free<4)
  $('#sos').hidden=!stuck
  if(stuck)set('#sos','Помочь '+num(stuck.n))
  for(const button of document.querySelectorAll('[data-a=speed]')){
    const on=+button.dataset.v===speed&&!paused
    button.classList.toggle('selected',on);button.setAttribute('aria-pressed',on)
  }
  const p=$('[data-a=pause]'),name=paused?'Продолжить':'Пауза'
  p.title=name+' · Пробел';p.setAttribute('aria-label',name)
  p.querySelector('use').setAttribute('href',paused?'#play':'#pause')
  p.classList.toggle('selected',paused)
  $('.buy').disabled=g.cash<PRICE;$('.build').disabled=g.cash<COST||!points.some((_,i)=>canBuild(g,i))
  $('#status').hidden=!placement
  if(placement)set('#available','Свободные адреса после постройки · '+(free-1))
  document.body.classList.toggle('placing',placement)
}
function modal(title,body,locked=false){
  $('#toast').hidden=true
  dlg.querySelector('section').innerHTML='<h1 id="title">'+title+'</h1>'+body
  $('.close').hidden=locked
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
  dlg.querySelector('button:not([hidden])')?.focus({preventScroll:true})
}
const row=(a,label,v='',desc='',cls='')=>'<button class="'+cls+'" data-a="'+a+'" data-v="'+v+'"><span>'+label+(desc?'<small>'+desc+'</small>':'')+'</span>'+(cls?'':icon('next'))+'</button>'
const primary=(a,t,v)=>row(a,t,v,'','primary')
const item=(s,x)=>'<div class="item"><span>'+s+'</span><b>'+x+'</b></div>'
const status=r=>r.wait?'Застрял':states[r.mode]
const baseName=b=>'База '+(1+g.bases.indexOf(b))
const lineup=b=>g.robots.filter(r=>r.home===b)
const list=b=>lineup(b).sort((a,b)=>b.wait-a.wait).map(r=>row('bot','Робот '+num(r.n),r.n,status(r)+' · '+Math.ceil(r.battery)+'%',r.wait?'rescue':'')).join('')
const bases=a=>g.bases.map(b=>row(a,baseName(b),b,'Роботов · '+lineup(b).length)).join('')
const hero='<img class="hero" alt="" src="./assets/rover.webp">'
function finish(){
  const n=g.mode,ok=won(g),m=missions[n],record=!n&&!g.legacy&&g.done>profile.best
  if(ok)profile.won[n]=Math.max(profile.won[n]||0,g.done)
  if(record)profile.best=g.done
  delete profile.runs[n];update();persist()
  const why=ok?'План выполнен. '+(g.done>m.target?'Сверх плана — '+(g.done-m.target)+'.':'Все заказы по плану доставлены.'):g.lost>=LIMIT?'Восемь недовольных клиентов. Служба остановлена.':'Смена окончена. План по доставкам не выполнен.'
  const more=n<4?'К миссии '+(n+1):'В бесконечный режим'
  modal(ok?'Миссия пройдена':record?'Новый рекорд':n?'Миссия не пройдена':'Смена завершена',
    '<div class="score">'+icon(ok||record?'cup':'parcel')+'<b>'+g.done+'</b>'+(m?'план · '+m.target:'доставлено')+'</div><p>'+why+'</p>'+
    item('Время в игре',duration(g.time))+item('Опоздания',g.lost-g.refused)+item('Отказы',g.refused)+
    (n?'':item(g.legacy?'Статус':'Рекорд',g.legacy?'Вне зачёта':profile.best))+
    (ok?primary('next',more,n===4?0:n+1)+row('restart','Пройти ещё раз'):primary('restart','Попробовать снова'))+row('home','На главный экран'),true)
}
function place(){
  if(g.cash<COST)return
  if(!points.some((_,i)=>canBuild(g,i))){hide();toast('Нет свободных мест для базы');return}
  hide();placement=true;view.fit();$('#toast').hidden=true
}
function rules(){
  const keys=[['fork','Робот сам заберёт заказ в ресторане. Зелёная посылка означает, что он уже везёт еду.'],
   ['house','Кольцо показывает ожидание клиента. Через 34 секунды заказ пропадёт. Доставка приносит '+money(PAY)+'.'],
   ['flash','Курьеры заряжаются на базе. После постройки переведите туда роботов через «Парк».'],
   ['','Нажмите на застрявшего курьера или дождитесь помощи прохожего.']]
  modal('Как играть','<p>Выполните план к концу последнего дня. В бесконечном режиме играйте на рекорд. Восемь опозданий или отказов суммарно заканчивают игру.</p>'+
    keys.map(([k,t],i)=>'<div class="item"><span class="key k'+i+'">'+(k?icon(k):'!')+'</span><span>'+t+'</span></div>').join('')+
    '<p>По одному заказу на адрес. Если свободных адресов нет, новый заказ получит отказ.</p>'+
    '<small>Масштаб — колесо или щипок. Пауза — пробел. Скорость — 1, 2 или 4.</small>'+primary('close','Понятно'))
}
function action(a,v){
  const n=Number(v)
  if(a==='help'){rules();return}
  if(a==='close'||a==='cancel'){
    if(!g||!finished(g)){hide();update()}
    return
  }
  if(a==='screen'){
    const op=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
    op.catch(()=>toast('Полноэкранный режим недоступен'));return
  }
  if(a==='home'){home();return}
  if(a==='mode'||a==='stage'){choose(a==='mode'&&n?stage:n);persist();return}
  if(a==='start'||a==='next'){launch(a==='start'?selected:n);return}
  if(a==='restart'){launch(selected,true);return}
  if(a==='reset'){
    modal('Начать заново?','<p>Текущая партия в этом режиме будет заменена. Остальные сохранения и рекорды останутся.</p>'+row('close','Отмена')+primary('restart','Начать заново'));return
  }
  if(!g||finished(g))return
  if(placement&&a!=='slot')placement=false
  switch(a){
    case 'menu':
      modal('Пауза',row('objective',g.mode?missions[g.mode].title:'Бесконечный режим','',g.mode?summary(g.mode):'Рекорд · '+profile.best)+row('fleet','Парк роботов')+row('help','Как играть')+row('reset','Начать заново')+row('home','На главный экран','','Прогресс сохранится')+primary('close','Вернуться к игре'));break
    case 'objective':{
      const m=missions[g.mode]
      modal(m?m.title:'Бесконечный режим','<p class="lead">'+(m?summary(g.mode):'Продержитесь как можно дольше')+'</p>'+
        '<p>'+(m?m.tip+' Для победы закончите последний день с выполненным планом.':'С восьмого дня спрос растёт на 35% в день.')+'</p>'+
        item('Заказы сегодня',demand(g.day))+(g.day!==g.mode?item('Заказы завтра',demand(g.day+1)):'')+
        item('Свободные адреса',vacancies(g))+item('Опоздания',g.lost-g.refused)+item('Отказы',g.refused)+
        '<p>Если все адреса заняты, клиент получает отказ. Восемь жалоб завершают партию.</p>'+primary('close','К игре'));break
    }
    case 'pause':paused=!paused;break
    case 'speed':speed=n;paused=false;break
    case 'in':view.scale(1.3);break
    case 'out':view.scale(1/1.3);break
    case 'fit':view.fit();break
    case 'assist':help(g,g.robots.find(r=>r.wait>0)?.n);break
    case 'build':place();break
    case 'slot':
      if(placement&&build(g,n)){
        hide();modal('База открыта','<p>'+baseName(n)+' готова к работе. Назначьте на неё курьера из парка или купите нового.</p>'+row('choose','Перевести робота',n)+(g.cash>=PRICE?row('new','Купить за '+money(PRICE),n):'')+primary('close','Готово'))
      }break
    case 'buy':
      if(g.bases.length===1)buy(g,g.bases[0])
      else modal('Купить робота','<p>На какую базу отправить курьера за '+money(PRICE)+'?</p>'+bases('new'))
      break
    case 'new':if(buy(g,n))hide();break
    case 'fleet':
      modal('Парк роботов',g.bases.map(b=>'<h2>'+baseName(b)+' · '+lineup(b).length+'</h2>'+ (list(b)||row('base','Назначить робота',b))).join('')+(g.cash>=COST?row('build','Поставить базу · '+money(COST)):''))
      break
    case 'base':
      modal(baseName(n),(g.bases.length>1?row('choose','Перевести сюда',n):'')+(g.cash>=PRICE?row('new','Купить робота · '+money(PRICE),n):'')+list(n));break
    case 'choose':
      modal('Кого перевести?',g.robots.filter(r=>r.home!==n).map(r=>row('move','Робот '+num(r.n),r.n+','+n,baseName(r.home)+' · '+status(r))).join('')||'<p>Все роботы уже здесь.</p>');break
    case 'move':transfer(g,...v.split(',').map(Number));hide();break
    case 'bot':{
      const r=g.robots[n-1]
      if(r.wait){help(g,n);hide();break}
      const o=g.orders.find(o=>o.id===r.order)
      modal('Робот '+num(n),hero+item('Статус',status(r))+item('Заряд',Math.ceil(r.battery)+'%')+item('Приписан',baseName(r.home))+(o?item('До опоздания',Math.ceil(o.left)+' с'):'')+
        (g.bases.length===1?'<p>Поставьте ещё одну базу, чтобы переводить курьеров между районами.</p>'+(g.cash>=COST?primary('build','Поставить базу · '+money(COST)):''):
        '<h2>'+(r.order?'Перевести после заказа':'Перевести на другую базу')+'</h2>'+g.bases.filter(b=>b!==r.home).map(b=>row('move',baseName(b),r.n+','+b)).join('')));break
    }
    case 'food':{
      const jobs=g.orders.filter(o=>o.from===n)
      modal('Ресторан '+(g.diners.indexOf(n)+1),item('Активные заказы',jobs.length)+jobs.map(o=>row('order','Заказ '+o.id,o.id,o.bot?'Робот '+num(o.bot):'Ждёт курьера')).join(''));break
    }
    case 'order':{
      const o=g.orders.find(o=>o.id===n)
      if(o)modal('Заказ '+n,item('До опоздания',Math.ceil(o.left)+' с')+item('Оплата',money(PAY))+(o.bot?row('bot','Робот '+num(o.bot),o.bot,status(g.robots[o.bot-1])):'<p>Ждёт свободного курьера</p>'));break
    }
  }
  update();view.invalidate();persist()
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b)action(b.dataset.a,b.dataset.v)
  else if(e.target===dlg){
    const r=dlg.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)action('close')
  }
})
dlg.addEventListener('cancel',e=>{e.preventDefault();action('close')})
document.addEventListener('keydown',e=>{
  if(!g||dlg.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Escape')action(placement?'cancel':'menu')
  else if(placement)return
  else if(e.code==='Space'){e.preventDefault();action('pause')}
  else if(['1','2','4'].includes(e.key))action('speed',e.key)
  else if(e.key==='+'||e.key==='=')action('in')
  else if(e.key==='-')action('out')
  else if(e.key==='0')action('fit')
})
bind(canvas,view,action)
window.addEventListener('resize',view.resize)
document.fonts.ready.then(view.invalidate)
window.addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{previous=0;persist()})
const fs=$('[data-a=screen]')
fs.hidden=!document.fullscreenEnabled
document.addEventListener('fullscreenchange',()=>{
  fs.title=document.fullscreenElement?'Свернуть':'Во весь экран';fs.setAttribute('aria-label',fs.title)
  fs.querySelector('use').setAttribute('href',document.fullscreenElement?'#shrink':'#screen')
})
function frame(now){
  requestAnimationFrame(frame)
  if(!g||document.hidden)return
  const run=!paused&&!placement&&!dlg.open&&!finished(g)
  if(run&&previous)acc+=Math.min(.25,(now-previous)/1000)*speed
  previous=now
  while(run&&acc>=1/30){
    step(g,1/30);acc-=1/30
    if(finished(g)){finish();break}
  }
  if(now-lastSave>3000&&run){persist();lastSave=now}
  for(const e of g.events){
    if(e.kind==='paid'&&g.orders.length>=7&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('#cash').animate([{color:'#08774d'},{color:'#151619'}],450)
    if(['paid','opened','late'].includes(e.kind))effects.push({...e,t:now})
    if(!dlg.open&&(e.kind==='late'||e.kind==='refused'||e.kind==='opened'||e.kind==='info'&&!e.text.includes('помог')))toast(e.text)
  }
  g.events.length=0
  const animate=effects.length>0
  if(animate)effects=effects.filter(e=>now-e.t<1500)
  const refresh=(run||animate)&&now-lastDraw>=1000/30-1
  if(refresh){lastDraw=now;update()}
  view.draw(g,placement,now,effects,refresh)
}
connect();choose(selected)
requestAnimationFrame(frame)
