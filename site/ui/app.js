import {DAY,LIMIT,PAY,PRICE,COST,num,create,step,buy,build,transfer,help} from '../core/game.js'
import {load,save,connect} from '../io/session.js'
import {viewport} from '../graphics/view.js'
import {bind} from './pointer.js'

const $=s=>document.querySelector(s),set=(s,v)=>{const p=$(s);if(p.textContent!==String(v))p.textContent=v}
const dlg=$('dialog'),canvas=$('#map'),view=viewport(canvas),stored=load()
const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],pad=n=>String(n).padStart(2,'0')
const money=n=>n.toLocaleString('ru-RU')+' ₽'
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const states={pickup:'В ресторан',drop:'Везёт заказ',return:'На базу',idle:'Готов к работе',charge:'Заряжается'}
let g=stored?.game??create(),speed=stored?.speed??1,paused=stored?.paused??false,best=stored?.best??0
let placement=false,effects=[],timer,acc=0,previous=0,lastSave=0,lastHUD='',lastDraw=0

function persist(){save(g,speed,paused,Math.max(g.done,best))}
function toast(s){
  clearTimeout(timer);set('#toast',s);$('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,2600)
}
function update(){
  const m=480+Math.floor((g.time%DAY)/DAY*720),key=[m,g.day,g.cash,g.done,g.lost,g.robots.length,speed,paused,placement].join()
  if(key===lastHUD)return
  lastHUD=key
  set('#time',pad(Math.floor(m/60))+':'+pad(m%60));set('#day','День '+g.day+' · '+weekdays[(g.day-1)%7])
  set('#cash',money(g.cash));set('#done',g.done);set('#lost',g.lost);set('#bots',g.robots.length);set('#limit',LIMIT)
  for(const button of document.querySelectorAll('[data-a=speed]')){
    const on=+button.dataset.v===speed&&!paused
    button.classList.toggle('selected',on)
    button.setAttribute('aria-pressed',on)
  }
  const p=$('[data-a=pause]'),name=paused?'Продолжить':'Пауза'
  p.title=name+' · Пробел';p.setAttribute('aria-label',name)
  p.querySelector('use').setAttribute('href',paused?'#play':'#pause')
  p.classList.toggle('selected',paused)
  $('.buy').disabled=g.cash<PRICE;$('.build').disabled=g.cash<COST
  $('#status').hidden=!placement
  document.body.classList.toggle('placing',placement)
}
function hide(){
  dlg.close();placement=false;view.invalidate();previous=performance.now()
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
const list=b=>lineup(b).map(r=>row('bot','Робот '+num(r.n),r.n,status(r)+' · '+Math.ceil(r.battery)+'%')).join('')
const bases=(a,skip)=>g.bases.filter(b=>b!==skip).map(b=>row(a,baseName(b),b,'Роботов на базе — '+lineup(b).length)).join('')
const hero='<img class="hero" alt="" src="./assets/rover.webp">'
function finish(){
  best=Math.max(best,g.done);persist()
  modal('Смена завершена',hero+'<p class="lead">'+LIMIT+' клиентов не дождались заказа</p>'+item('День',g.day)+item('Доставлено',g.done)+item('Рекорд',best)+primary('restart','Новая игра'),true)
}
function place(){
  if(g.cash<COST)return
  hide();placement=true;view.fit();$('#toast').hidden=true
}
function action(a,v){
  if(g.lost>=LIMIT&&a!=='restart')return
  if(placement&&!['cancel','slot'].includes(a))placement=false
  const n=Number(v)
  switch(a){
    case 'menu':
      modal('Меню',item('Лучший результат',Math.max(best,g.done))+row('fleet','Парк роботов')+row('help','Как играть')+row('ask','Начать заново')+primary('close','Вернуться к игре'));break
    case 'ask':
      modal('Новая игра','<p>Текущая смена закончится. Рекорд сохранится на этом устройстве.</p>'+row('close','Вернуться к игре')+primary('restart','Начать заново'));break
    case 'help':
      modal('Как играть','<p>Курьеры сами забирают еду и развозят её по адресам. Каждая доставка приносит '+money(PAY)+'. Продержитесь как можно дольше.</p>'+
        [['#ff761e','⚑','Ресторан готовит заказ.'],['#c98e00','⌂','Клиент ждёт. Кольцо замкнётся — заказ пропадёт. После '+LIMIT+' опозданий игра закончится.'],['#12a467','▣','Зелёный груз на роботе означает, что еда уже в пути.'],['#8047ec','ϟ','На базе курьеры заряжаются. Поставьте базу ближе к заказам и переведите туда роботов через «Парк».'],['#e91223','!','Нажмите на застрявшего робота или дождитесь помощи прохожего.']].map(([col,k,s])=>'<div class="item"><span class="key" style="background:'+col+'">'+k+'</span><span>'+s+'</span></div>').join('')+
        '<p>Колесо или щипок меняет масштаб. Пробел ставит игру на паузу. Клавиши 1, 2 и 4 меняют скорость.</p>'+primary('close','К игре'));break
    case 'close':case 'cancel':hide();break
    case 'restart':
      best=Math.max(best,g.done);g=create();paused=false;speed=1;effects=[];acc=0;hide();view.fit();break
    case 'pause':paused=!paused;break
    case 'speed':speed=n;paused=false;break
    case 'in':view.scale(1.3);break
    case 'out':view.scale(1/1.3);break
    case 'fit':view.fit();break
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
      modal('Парк роботов',g.bases.map(b=>'<h2>'+baseName(b)+'</h2>'+ (list(b)||row('base','Назначить робота',b))).join('')+(g.cash>=COST?row('build','Поставить базу · '+money(COST)):''))
      break
    case 'base':
      modal(baseName(n),list(n)+(g.bases.length>1?row('choose','Перевести сюда',n):'')+(g.cash>=PRICE?primary('new','Купить робота · '+money(PRICE),n):''));break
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
  if(dlg.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Escape')action(placement?'cancel':'menu')
  else if(placement)return
  else if(e.code==='Space'){e.preventDefault();action('pause')}
  else if(['1','2','4'].includes(e.key))action('speed',e.key)
  else if(e.key==='+'||e.key==='=')action('in')
  else if(e.key==='-')action('out')
  else if(e.key==='0')action('fit')
})
bind(canvas,view,action)
window.addEventListener('resize',()=>{view.resize();view.invalidate()})
document.fonts.ready.then(view.invalidate)
window.addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{previous=0;persist()})

function frame(now){
  const run=!document.hidden&&!paused&&!placement&&!dlg.open&&g.lost<LIMIT
  if(run&&previous)acc+=Math.min(.25,(now-previous)/1000)*speed
  previous=now
  while(run&&acc>=1/30){
    step(g,1/30);acc-=1/30
    if(g.lost>=LIMIT){finish();break}
  }
  if(now-lastSave>3000&&run){persist();lastSave=now}
  for(const e of g.events){
    if(e.kind==='paid'||e.kind==='opened'||e.kind==='late')effects.push({...e,t:now})
    if(e.kind!=='paid'&&!dlg.open)toast(e.text)
  }
  g.events.length=0
  const animate=effects.length>0
  if(animate)effects=effects.filter(e=>now-e.t<1500)
  const refresh=(run||animate)&&now-lastDraw>=1000/30-1
  if(refresh){lastDraw=now;update()}
  view.draw(g,placement,now,effects,refresh)
  requestAnimationFrame(frame)
}
connect();update()
if(g.lost>=LIMIT)finish()
requestAnimationFrame(frame)
