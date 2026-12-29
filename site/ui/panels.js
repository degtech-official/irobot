import {calendar,slickRate} from '../core/seasons.js'
import {slot} from '../io/session.js'
import {city,areas,areaName,menus,diners} from '../core/city.js'
import {plain,trace} from '../core/map.js'
import {HZ,missions,days,linesAllowed,fleetAllowed,forecast,perks,TIME_SCALE,secondsAt1x,rescueTime,PERIOD} from '../core/shifts.js'
import {turboCount,canAdd,lineup,eta,num,won,SLOTS,PRICE,PAY,lossLimit,fee,canKeep} from '../core/game.js'

const nf=new Intl.NumberFormat('ru-RU')
export const money=n=>nf.format(n)+' ₽'
export const pad=n=>String(n).padStart(2,'0')
export const duration=s=>s<3600?Math.floor(s/60)+':'+pad(Math.floor(s%60)):Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60)+':'+pad(Math.floor(s%60))
export function savedTime(g,brief=false){
  const n=Math.floor(g.saved*TIME_SCALE)
  if(n<60)return n+' с'
  const h=Math.floor(n/3600),m=Math.floor(n/60)%60
  if(brief)return h?(n/3600).toFixed(1).replace('.',',')+' ч':duration(n)
  return [h&&h+' ч',m&&m+' мин',n%60&&n%60+' с'].filter(Boolean).join(' ')
}
export const icon=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>'
export const shopName=n=>menus[n-diners[0]]
export const title=g=>g.mode?missions[g.mode].title:'Бесконечный режим'
export const waveIndex=g=>Math.min(2,Math.floor(g.tick/(HZ*PERIOD)))
export const goal=n=>missions[n].target+' из '+missions[n].total+' за '+days(n)+(days(n)===1?' день':' дня')
export const plural=(n,a,b,c)=>n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c
export const tally=n=>n+' '+plural(n,'заказ','заказа','заказов')
export const modeNames={pickup:'За заказом',drop:'Везёт заказ',return:'На базу',idle:'Свободен',charge:'Зарядка'}
export const seasonIcon=cal=>cal.holiday?'fir':cal.snow?'winter':cal.rain&&cal.temperature!=null?'rain':
  cal.style==='coast'||cal.style==='dry'||cal.style==='tropical'||cal.style==='summer'||cal.season==='winter'?'summer':cal.season
export const degrees=cal=>cal?.temperature==null?'':(cal.temperature>0?'+':'')+cal.temperature+' °C'
export const previewDay=cal=>cal.name+(degrees(cal)?' · '+degrees(cal):'')
export function dayTitle(g,brief=false,local){
  const cal=calendar(g,local)
  if(!cal)return days(g.mode)===1?'Смена':'День '+g.day+(g.mode?' из '+days(g.mode):'')
  const name=brief&&cal.name.length>4?cal.name.slice(0,3):cal.name
  if(!brief&&!g.mode)return 'День '+g.day+' · '+name
  return name+' · '+g.day+(g.mode?'/'+days(g.mode):'')
}
export function seasonTip(cal,grip){
  if(cal.snow)return cal.holiday?'Лёд и сугробы. На доставку вдвое больше времени.':'На доставку вдвое больше времени. Прохожие помогают быстрее.'
  if(cal.works)return 'Ремонт тротуара. Роботы поедут в объезд.'
  if(cal.rain&&cal.puddles)return 'Сильный дождь. В лужах роботы теряют скорость.'
  if(cal.rain)return grip?'Дождь. Вездеход сохраняет скорость.':'Дождь. Вне линии скорость ниже на 15%.'
  if(cal.puddles)return cal.temperature==null?'Лужи замедляют роботов. К маю тротуары высыхают быстрее.':'Лужи замедляют роботов. Проверьте маршрут.'
  if(cal.season==='summer')return 'На базах зарядка на 25% быстрее.'
  return 'Сухие тротуары. Обычные сроки доставки.'
}
function outlook(g,cal){
  if(!cal)return ''
  const {snow,puddles}=cal
  const warning=(alert,end)=>alert+' · ещё '+Math.ceil(secondsAt1x(end-g.tick))+' с'
  const rate=Math.round((1-slickRate(g))*100)
  const detail=snow?'Лёд снижает скорость на '+rate+'%. Сугробы приходится объезжать. Прохожий поможет через '+rescueTime(g)*TIME_SCALE+' с.':
    puddles?'В лужах скорость ниже на '+rate+'%.'+(cal.rain&&!g.perks.grip?' Дождь замедляет движение вне линии на 15%.':''):seasonTip(cal,g.perks.grip)
  return row(seasonIcon(cal),previewDay(cal)+(cal.holiday?' · С Новым годом!':''),detail,cal.season)+
    (g.slickUntil?pair(warning(snow?'Гололёд':'Лужи',g.slickUntil),'−'+rate+'%'):'')+
    (g.driftUntil?pair(warning('Сугроб',g.driftUntil),'Объезд'):'')
}
const action=(a,text,n='',cls='')=>'<button data-a="'+a+'" data-v="'+n+'" class="'+cls+'">'+text+'</button>'
const call=(a,text,n='')=>action(a,text+icon('arrow'),n,'primary')
const pair=(a,b)=>'<div class="pair"><span>'+a+'</span><b>'+b+'</b></div>'
const sub=s=>'<div class="minor">'+s+'</div>'
const glyph=(i,cls='')=>'<span class="glyph '+cls+'">'+icon(i)+'</span>'
const text=(h,body)=>'<div class="rowtext"><b>'+h+'</b><small>'+body+'</small></div>'
const row=(i,h,body,cls='')=>'<div class="line">'+glyph(i,cls)+text(h,body)+'</div>'
const notice=(s)=>'<p class="note">'+s+'</p>'
const slider=(key,label,value)=>'<label>'+label+
  '<input type="range" min="0" max="100" step="1" value="'+value+'" data-volume="'+key+'" aria-label="'+label+'" aria-valuetext="'+value+'%">'+
  '<output>'+value+'%</output></label>'
const place=g=>{
  const a=areas[g.area]||city(g)
  return [a.city,areaName(a)].filter(Boolean).join(' · ')
}
const medals=(mode,done)=>{
  const left=missions[mode].total-done
  return 1+Number(left<=(mode===1?1:2))+Number(left===0)
}
function tips(g){
  const n=Math.max(...g.misses)
  if(!n)return ''
  const i=g.misses.indexOf(n),from=diners[i],net=plain(g)
  const closest=g.bases.reduce((a,b)=>net.distance(a,from)<net.distance(b,from)?a:b)
  const spot=city(g).points[closest].name
  const full=g.robots.length>=g.bases.length*SLOTS
  const advice=g.mode===1?'Сразу помогайте каждому застрявшему роботу и приберегайте турбо для домов со звездой.':
    g.mode===2?'В начале каждой волны переносите линию от базы к отмеченной кухне. Для срочных заказов добавьте турбо.':
    net.distance(closest,from)>g.range?'Откройте базу ближе к этой точке.':
    g.lines<2?'При смене спроса перенесите сюда линию от базы «'+spot+'».':
    g.turbos<2?'Берегите турбо для срочных заказов отсюда.':
    g.bases.length>1&&canAdd(g,closest)?'Переведите ещё одного курьера на базу «'+spot+'».':
    !full?'Купите ещё одного курьера до часа пик.':
    g.bases.length<8?'Усильте сеть дополнительной базой поблизости.':'На пике прокладывайте линию вдоль очереди адресов.'
  return shopName(from)+' · '+n+' '+plural(n,'жалоба','жалобы','жалоб')+'. '+advice
}

export function chooser(profile){
  const n=profile.mode,a=profile.area
  const local=profile.places?.find(p=>p.id===a)||profile.places?.[0]
  const run=profile.runs[slot(n,a)]?.game
  let body=''
  if(n){
    body='<div class="tracks">'+missions.slice(1).map(({title},i)=>{
      const j=i+1,done=profile.won[j],played=profile.runs[j]
      return '<button data-a="stage" data-v="'+j+'" aria-pressed="'+(j===n)+'" class="'+(done?'complete':played?'ongoing':'')+'" aria-label="Миссия '+j+' · '+title+(done?' · Пройдена':played?' · В процессе':'')+'">'+j+(done?icon('check'):'')+'</button>'
    }).join('')+'</div><h1>'+missions[n].title+'</h1><div class="place">'+icon(n===5?'winter':'pin')+place(missions[n])+'</div>'
  }else{
    body='<div class="record">'+icon('cup')+'Рекорд по доставкам · '+profile.records[a]+'</div><h1>Бесконечный режим</h1><div class="areas">'+
      areas.map((d,i)=>'<button data-a="area" data-v="'+i+'" aria-pressed="'+(a===i)+'">'+d.city+'</button>').join('')+'</div>'+
      (local?'<button class="last-place" data-a="area" data-v="'+local.id+'" aria-pressed="'+(a===local.id)+'">'+icon('pin')+'<span>'+[local.name,local.city].filter(Boolean).join(' · ')+'</span>'+icon('check')+'</button>':'')
  }
  const status=run?dayTitle(run,false,local)+' · Доставлено '+run.done+' · '+money(run.cash):
    n?'Доставить '+goal(n)+(profile.won[n]?' <span class="score" aria-label="Результат '+profile.won[n]+'">'+'★'.repeat(medals(n,profile.won[n]))+'</span>':''):(a>=areas.length?'До 8-й жалобы':areaName(areas[a])+' · до 8-й жалобы')
  return {body:body+'<p class="goal">'+status+'</p>',run}
}
export function info(g,profile,controls='keyboard'){
  const here=()=>city(g)
  const lines=linesAllowed(g||profile),fleet=fleetAllowed(g||profile)
  const name=i=>here().points[i].name
  const where=r=>r.wait?'Прохожий поможет через '+Math.ceil(secondsAt1x(r.wait))+' с':
    modeNames[r.mode]+(r.order?' · '+name(r.goal):'')+(g.slick?.includes(r.edge)?(calendar(g)?.snow?' · Гололёд':' · Лужи'):'')
  const listing=r=>action(r.wait?'rescue':'robot',glyph(r.wait?'hand':'bot',r.wait?'red':r.boost?'green':'dark')+
    text(num(r.n)+(r.wait?' · Помочь!':''),where(r))+'<strong>'+Math.round(r.battery)+'%</strong>'+icon('next'),r.n,'row')
  const bill=o=>{
    const time=eta(g,o),danger=time>o.left/HZ
    const ready=turboCount(g)&&!o.boost
    return '<div class="ticket">'+glyph(o.boost?'turbo':o.star?'star':'house',o.boost?'green':'gold')+
      text(name(o.to),shopName(o.from)+' · '+(o.bot?num(o.bot)+' за '+Math.ceil(time*TIME_SCALE)+' с':'Ждёт робота'))+
      '<strong class="'+(danger?'warn':'')+'">'+Math.ceil(secondsAt1x(o.left))+' с</strong>'+
      (ready?'<button class="quick" aria-label="Турбо до '+name(o.to)+'" data-a="boost" data-v="'+o.id+'">'+icon('turbo')+'</button>':'')+'</div>'
  }
  const report=()=>{
    const mission=missions[g.mode],total=mission?.total
    return '<div class="total"><b>'+g.done+'</b><span>'+(g.mode?' из '+total:' '+plural(g.done,'доставка','доставки','доставок'))+'</span></div>'+
      (g.mode?pair('План',mission.target):pair('Дней',g.day))+pair('Время в игре',duration(secondsAt1x(g.time)))+pair('Лучшая серия',g.longest)+(lines?pair('На линии сэкономлено',savedTime(g)):'')+
      pair('Ваша помощь',g.rescues)+(g.strangers?pair('Помощь прохожих',g.strangers):'')+pair('Ускорения турбо',g.turbos)+
      pair('Срочные заказы',g.stars)+pair('Опоздания / отказы',g.late+' / '+g.refused)
  }
  return {
    help(){
      const keyboard=controls==='keyboard',android=controls==='android'
      const today=g??{mode:profile.mode,area:profile.area,day:1,perks:{}},cal=calendar(today)
      return ['Как играть',
        (lines?row('route','Проложите линию','Потяните от базы к ресторану или выберите «Линия» и две точки. На красном участке все едут в 2,6 раза быстрее. Переносите его бесплатно.','red'):'')+
        row('turbo','Ускорьте доставку','Коснитесь жёлтого дома, чтобы дать роботу турбо до вручения. У заказов со звездой короче срок и двойная оплата. Новый заряд за '+(g?.perks.cell?3:4)+' доставки.','gold')+
        row('hand','Выручите робота','Застрял у бордюра? Нажмите на него сразу. Прохожий поможет через '+rescueTime(today)*TIME_SCALE+' с.')+
        (fleet?row('flash','Расширяйте сеть','После рейса робот возвращается на зарядку. На одной базе четыре места. В парке можно переводить роботов между базами.','purple'):'')+
        (!today.mode?row('summer','Один день — один месяц','Начинаем с местного лета. Каждые три дня меняется сезон. Летом зарядка быстрее. В своём районе одежда, снег и дожди зависят от климата.','summer'):'')+
        (cal?.snow?row('winter','Снежные улицы','Сроки удвоены. Голубые участки скользкие, а красный знак закрывает путь. Робот сам найдёт объезд.','winter'):'')+
        notice('За смену идут три волны заказов. В миссиях выполните план, в режиме ∞ играйте до восьмой жалобы. Опоздание или отказ стоит одной жалобы.')+
        '<details><summary>'+(keyboard?'Клавиши и карта':'Жесты и карта')+'</summary><p>'+
        (keyboard?'Пробел — пауза. 1, 2, 4 — скорость. S — помощь, W — турбо, M — звук. '+(lines?'Q — линия. ':'')+
          (fleet?'R — робот, B — база. ':'')+'Esc — отмена. Колесо и щипок меняют масштаб. ':
          'Проведите пальцем, чтобы сдвинуть карту. Разведите два пальца, чтобы приблизить её, или сведите, чтобы отдалить. ')+
        'Нажмите на робота, чтобы сопровождать его в замедленном режиме. Ещё одно нажатие откроет карточку. '+
        (android?'Кнопка «Назад» закрывает окно, отменяет действие или возвращает к району. На карте она открывает меню смены. ':
          'Вернуться к району можно крестиком'+(keyboard?' или клавишей F':'')+'. ')+
        'Время на карточках указано для скорости 1×.</p><p>Выберите «Свой район» на главном экране и укажите точку на карте. '+
        'Для нового участка нужен интернет. Карта, смена и рекорд сохраняются '+(android?'на этом устройстве':'в этом браузере')+'.</p>'+
        '<p>По данным <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>. Часть дворовых тротуаров смоделирована. Рестораны, заказы и ремонты вымышлены. <a href="https://github.com/degtech-official/irobot/tree/main/site/atlas" target="_blank" rel="noopener">Данные карт, ODbL 1.0</a></p><p>Климат своего района — средние значения за 1991–2020 годы. <a href="https://cds.climate.copernicus.eu/" target="_blank" rel="noopener">ECMWF / Copernicus ERA5</a> через <a href="https://registry.opendata.aws/wbg-cckp/" target="_blank" rel="noopener">World Bank CCKP</a>. Данные округлены для игры, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p></details>'+
        call('close',g?'К игре':'Понятно')]
    },
    menu(){
      return ['Пауза',sub(place(g))+pair(title(g),dayTitle(g))+
        '<div class="menu">'+action('objective',icon('flag')+'План смены')+action('orders',icon('parcel')+'Заказы')+
        action('help',icon('question')+'Как играть')+action('sound',icon(profile.sound?'sound':'quiet')+(profile.sound?'Звук включён':'Звук выключен'))+
        action('screen',icon(document.fullscreenElement?'shrink':'screen')+(document.fullscreenElement?'В окне':'На весь экран'))+action('reset',icon('retry')+'Начать заново')+
        '</div><div class="mixer">'+slider('music','Музыка',profile.music)+slider('effects','Эффекты',profile.effects)+'</div>'+call('close','Вернуться')+action('home','На главный экран','','plain')]
    },
    reset(){
      return ['Начать заново?','<p>Текущая партия в этом режиме заменится новой. Рекорды и другие партии сохранятся.</p>'+call('restart','Начать заново')+action('close','Отмена','','plain')]
    },
    objective(){
      const cal=calendar(g)
      const plan=g.mode?missions[g.mode].tip+' До срыва плана осталось '+(lossLimit(g)-g.lost)+' '+plural(lossLimit(g)-g.lost,'жалоба','жалобы','жалоб')+'.':'Одна смена — один месяц. Каждый сезон длится три дня. Собирайте парк заранее, спрос растёт весь год.'+(cal.snow?' Сегодня из-за снега сроки удвоены.':'')
      const current=waveIndex(g)
      return [title(g),sub(place(g))+pair(g.mode?'План · '+goal(g.mode):'Доставлено',g.done)+
        pair('Жалобы',g.lost+' / '+lossLimit(g))+notice(plan)+
        sub('Заказы из самой загруженной кухни')+g.waves.map(({from,n,peak},i)=>'<div class="period '+(i===current?'now':'')+'"><span>'+['Утро','День','Вечер'][i]+'</span><b>'+shopName(from)+'</b><span>'+peak+' из '+n+'</span></div>').join('')+
        outlook(g,cal)+
        (!cal&&g.rain?row('rain','Дождь',g.perks.grip?'Новые колёса держат скорость.':'Вне линии скорость ниже на 15%.'):'')+
        (!cal&&g.closed>=0?row('cone','Ремонт тротуара','Роботы объедут перекрытие.','gold'):'')+
        (g.day>1?sub('Улучшения')+Object.entries(g.perks).filter(([,n])=>n).map(([k,n])=>pair(perks[k][1],'×'+n)).join(''):'')+
        call('close','К игре')]
    },
    reserve(){
      const price=fee(g)
      const description=g.reserve?'Синяя линия работает ещё '+Math.ceil(secondsAt1x(g.reserve.until-g.time))+' с. Красную можно переносить бесплатно.':
        'Перенесите красную линию. Старый маршрут останется быстрым ещё '+PERIOD*TIME_SCALE+' с или до конца смены. На общих участках скорость не складывается.'
      const button=g.reserve?call('close','К игре'):!g.lane.length?call('line','Провести первую линию'):
        canKeep(g)?call('keep','Выбрать новый маршрут'):notice('В кассе не хватает '+money(price-g.cash))+call('close','К игре')
      return ['Вторая линия',row('parallel','Парк укомплектован',description,'purple')+
        (!g.reserve?pair('Цена · 100 ₽ за заказ в плане',money(price))+notice('Списание только после выбора нового маршрута. Отменить выбор можно бесплатно.'):'')+
        button]
    },
    finance(){
      const next=5-g.combo%5
      return ['Касса',sub('Баланс')+'<div class="total"><b>'+money(g.cash)+'</b></div>'+
        pair('За все доставки',money(g.earned))+pair('Из них за скорость',money(g.hot*60))+
        pair('Из них за срочность',money(g.stars*PAY))+pair('Лучшая серия',g.longest)+(g.rent?pair('Потрачено на вторую линию',money(g.rent)):'')+
        notice('За каждый заказ платят 135 ₽, со звездой — 270 ₽. За доставку в первую половину срока ещё 60 ₽. Пять подряд без жалоб дают 100 ₽.')+
        row('chain','Серия · '+g.combo,'До бонуса ещё '+next+' '+plural(next,'доставка','доставки','доставок')+'.','red')+call('close','К игре')]
    },
    orders(){
      const ready=turboCount(g),w=waveIndex(g),next=g.waves[w+1]
      return ['Заказы',pair('В работе',g.orders.length)+pair('Заряды турбо',ready+' / 2')+
        notice(next?'Через '+Math.ceil(secondsAt1x(next.begin*HZ-g.tick))+' с центр спроса — «'+shopName(next.from)+'».':'Вечер. До конца смены ещё '+tally(g.jobs.length-g.spawned+g.orders.length)+'.')+
        g.orders.slice().sort((a,b)=>a.left-b.left).map(bill).join('')+
        (g.orders.length?'':'<p>Сейчас все заказы доставлены.</p>')+
        (ready&&g.orders.length?'<p>Нажмите на жёлтые стрелки, чтобы ускорить заказ.</p>':'')+call('close','К игре')]
    },
    shop(i){
      const net=plain(g)
      const home=g.bases.reduce((a,b)=>net.distance(a,i)<=net.distance(b,i)?a:b)
      const plan=lines&&trace(g,home,i)
      const orders=g.orders.filter(o=>o.from===i)
      return [shopName(i),sub('Ближайшая база')+pair(name(home),Math.round(net.path(home,i).reduce((s,id)=>s+net.edges[id].length,0))+' м')+
        pair('Заказы отсюда',orders.length)+orders.map(bill).join('')+
        (lines?notice('Линия от базы «'+name(home)+'» пройдёт '+Math.round(plan.length)+' м '+(plan.truncated?'в сторону ресторана.':'до ресторана.')):'')+
        (fleet?call('connect','Провести линию',home*100+i)+action('close','Назад','','plain'):call('close','К игре'))]
    },
    fleet(i){
      const bases=g.bases.includes(i)?[i]:g.bases
      const head=g.bases.includes(i)?'База · '+name(i):'Парк роботов'
      if(!fleet)return [head,sub('Смена · '+name(g.bases[0]))+g.robots.map(listing).join('')+call('close','К игре')]
      return [head,sub(g.robots.length+' из '+(g.bases.length*SLOTS)+' мест занято · '+money(g.cash))+bases.map(b=>{
        const team=lineup(g,b),available=Math.min(SLOTS-team.length,Math.floor(g.cash/PRICE))
        return '<h3>'+name(b)+' <span>'+team.length+' / '+SLOTS+'</span></h3>'+
          team.map(listing).join('')+(!team.length?'<p>База пуста. Переведите сюда робота или купите нового.</p>':'')+
          (available?action('purchase',icon('plus')+'Робот за '+money(PRICE),b,'plain'):'')+
          (available>=2?action('fill',icon('bot')+'Купить '+available+' роботов за '+money(PRICE*available),b,'plain'):'')+
          (canAdd(g,b)&&g.bases.length>1?action('pickTransfer',icon('repeat')+'Перевести сюда',b,'plain'):'')
      }).join('')+call('close','К игре')]
    },
    pickTransfer(i){
      return ['Перевод на базу',sub(name(i))+'<p>Курьер с грузом сначала закончит доставку.</p>'+
        g.robots.filter(r=>r.home!==i).sort((a,b)=>a.order-b.order).map(r=>action('rehome',glyph('bot','dark')+text(num(r.n)+' · '+name(r.home),where(r))+icon('arrow'),r.n*10+i,'row')).join('')+action('close','Отмена','','plain')]
    },
    robot(n){
      const r=g.robots[n-1]
      const order=g.orders.find(o=>o.id===r.order)
      return ['Робот '+num(n),sub(where(r))+pair('База',name(r.home))+pair('Заряд',Math.round(r.battery)+'%')+pair('Доставки',r.done)+
        (order?bill(order):'')+(r.wait?call('rescue','Помочь',n):call('watch','Следить за роботом',n))+
        (g.bases.some(b=>b!==r.home&&canAdd(g,b))?action('transfer',icon('repeat')+'Сменить базу',n,'plain'):'')+action('close','Закрыть','','plain')]
    },
    upgrade(){
      const f=forecast(g.mode,g.day+1,g.area)
      const plus=f.kitchens>g.diners.length
      const weather=f.cal?seasonTip(f.cal,g.perks.grip):[f.rain?'Дождь.':'',f.closed!==-1?'Ремонт тротуара.':''].filter(Boolean).join(' ')
      return ['День '+g.day+' завершён',sub(place(g))+
        '<div class="summary">'+text(g.done-g.last.done+' / '+g.jobs.length,'доставлено')+
        text('+'+money(g.earned-g.last.earned),'за смену')+text(g.lost-g.last.lost,'жалоб')+'</div>'+
        notice('<b>'+(f.cal?previewDay(f.cal):'Завтра')+' · '+tally(f.count)+'</b><br>'+weather+(plus?' Откроется «'+menus[f.kitchens-1]+'».':''))+
        '<h3>Выберите улучшение</h3><div class="picks">'+g.cards.map(k=>{
          const [i,h,body]=perks[k]
          return action('perk',glyph(i,['motor','cell'].includes(k)?'gold':['charge','range'].includes(k)?'purple':'green')+text(h,body)+icon('next'),k,'pick')
        }).join('')+'</div>'+action('home','На главный экран','','plain'),'wide-card']
    },
    end(newBest){
      const win=won(g),mission=missions[g.mode],value=win?medals(g.mode,g.done):0
      const next=win&&g.mode<missions.length-1
      const why=win?value===3?'Все заказы доставлены вовремя.':value===2?'Для трёх звёзд пройдите миссию без жалоб.':'План выполнен.':
        g.mode?'Даже без новых опозданий получится только '+(mission.total-g.lost)+' из '+mission.target+' нужных доставок.':'Восемь жалоб. Смена завершена.'
      const advice=value===3?'':' '+tips(g)
      return [win?(next?'Миссия пройдена':'Город ваш!'):g.mode?'План не выполнен':newBest?'Новый рекорд!':'Итоги смены',
        sub((mission?'Миссия '+g.mode:'Бесконечный режим')+' · '+place(g))+
        (win?'<div class="badges">'+[1,2,3].map(i=>'<span class="'+(i<=value?'lit':'')+'">'+icon('star')+'</span>').join('')+'</div>':'')+
        report()+(mission?'':pair('Рекорд района',profile.records[g.area]))+
        notice(why+advice)+(next?call('advance','Дальше · '+missions[g.mode+1].title,g.mode+1):call('restart','Новая партия'))+
        '<div class="duo">'+action('home','Главный экран','','plain')+action('repeat',icon('retry')+'Те же заказы','','plain')+'</div>']
    }
  }
}
