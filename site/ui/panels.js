import {calendar,slickRate} from '../core/seasons.js'
import {slot} from '../io/session.js'
import {robotNo as num,t,lang,languages,fmt,ltr,unit,money,decimal,seconds,meters,day,mission,tally,complaints,deliveries} from '../i18n/text.js'
import {shopName,areaName,cityName,placeName} from '../i18n/places.js'
import {city,areas,diners} from '../core/city.js'
import {plain,trace} from '../core/map.js'
import {HZ,missions,days,linesAllowed,fleetAllowed,forecast,perks,TIME_SCALE,secondsAt1x,rescueTime,PERIOD} from '../core/shifts.js'
import {turboCount,canAdd,lineup,eta,won,SLOTS,PRICE,PAY,lossLimit,fee,canKeep} from '../core/game.js'

export {money,shopName}
export const pad=n=>String(n).padStart(2,'0')
export const duration=s=>s<3600?Math.floor(s/60)+':'+pad(Math.floor(s%60)):Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60)+':'+pad(Math.floor(s%60))
export function savedTime(g,brief=false){
  const n=Math.floor(g.saved*TIME_SCALE)
  if(n<60)return seconds(n)
  const h=Math.floor(n/3600),m=Math.floor(n/60)%60
  if(brief)return h?unit(decimal(n/3600),t.hour):duration(n)
  return [h&&unit(h,t.hour),m&&unit(m,t.minute),n%60&&seconds(n%60)].filter(Boolean).join(' ')
}
export const icon=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>'
export const title=g=>g.mode?t.titles[g.mode-1]:t.endless
export const waveIndex=g=>Math.min(2,Math.floor(g.tick/(HZ*PERIOD)))
export const goal=n=>fmt(days(n)===1?t.goalOne:t.goalDays,missions[n].target,missions[n].total,days(n))
export const seasonIcon=cal=>cal.holiday?'fir':cal.snow?'winter':cal.rain&&cal.temperature!=null?'rain':
  cal.style==='coast'||cal.style==='dry'||cal.style==='tropical'||cal.style==='summer'||cal.season==='winter'?'summer':cal.season
export const degrees=cal=>cal?.temperature==null?'':ltr((cal.temperature>0?'+':'')+cal.temperature+' °C')
const months=new Map()
function monthName(cal,brief){
  if(lang==='ru')return brief&&cal.name.length>4?cal.name.slice(0,3):cal.name
  const key=lang+!!brief
  if(!months.has(key)){
    const dt=new Intl.DateTimeFormat(lang==='ar'?'ar-u-nu-latn':lang,{month:brief?'short':'long'})
    months.set(key,Array.from({length:12},(_,i)=>dt.format(new Date(2026,i,15))))
  }
  return months.get(key)[cal.m]
}
export const previewDay=cal=>monthName(cal)+(degrees(cal)?' · '+degrees(cal):'')
export function dayTitle(g,brief=false,local){
  const cal=calendar(g,local)
  if(!cal)return days(g.mode)===1?t.shift:g.mode?fmt(t.dayOf,g.day,days(g.mode)):day(g.day)
  const name=monthName(cal,brief)
  if(!brief&&!g.mode)return day(g.day)+' · '+name
  return name+' · '+g.day+(g.mode?'/'+days(g.mode):'')
}
export function seasonTip(cal,grip){
  if(cal.snow)return cal.holiday?t.snowHoliday:t.snowTip
  if(cal.works)return t.worksTip
  if(cal.rain&&cal.puddles)return t.downpour
  if(cal.rain)return grip?t.rainGrip:t.rainLoss
  if(cal.puddles)return cal.temperature==null?t.thawTip:t.puddleTip
  return cal.season==='summer'?t.summerTip:t.dryTip
}
function outlook(g,cal){
  if(!cal)return ''
  const {snow,puddles}=cal
  const warning=(alert,end)=>alert+' · '+fmt(t.hazardLeft,seconds(Math.ceil(secondsAt1x(end-g.tick))))
  const rate=Math.round((1-slickRate(g))*100)
  const detail=snow?fmt(t.iceDetail,rate,seconds(rescueTime(g)*TIME_SCALE)):
    puddles?fmt(t.wetDetail,rate)+(cal.rain&&!g.perks.grip?' '+t.rainLoss:''):seasonTip(cal,g.perks.grip)
  return row(seasonIcon(cal),previewDay(cal)+(cal.holiday?' · '+t.newYear:''),detail,cal.season)+
    (g.slickUntil?pair(warning(snow?t.ice:t.puddles,g.slickUntil),'−'+rate+'%'):'')+
    (g.driftUntil?pair(warning(t.drift,g.driftUntil),t.detour):'')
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
  return [cityName(a),areaName(a)].filter(Boolean).join(' · ')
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
  const spot=placeName(city(g).points[closest].name)
  const full=g.robots.length>=g.bases.length*SLOTS
  const advice=g.mode===1?0:g.mode===2?1:net.distance(closest,from)>g.range?2:
    g.lines<2?3:g.turbos<2?4:g.bases.length>1&&canAdd(g,closest)?5:!full?6:g.bases.length<8?7:8
  return shopName(from)+' · '+complaints(n)+'. '+fmt(t.tips[advice],spot)
}

export function chooser(profile){
  const n=profile.mode,a=profile.area
  const local=profile.places?.find(p=>p.id===a)||profile.places?.[0]
  const run=profile.runs[slot(n,a)]?.game
  let body=''
  if(n){
    body='<div class="tracks">'+t.titles.map((title,i)=>{
      const j=i+1,done=profile.won[j],played=profile.runs[j]
      return '<button data-a="stage" data-v="'+j+'" aria-pressed="'+(j===n)+'" class="'+(done?'complete':played?'ongoing':'')+'" aria-label="'+mission(j)+' · '+title+(done?' · '+t.won:played?' · '+t.ongoing:'')+'">'+j+(done?icon('check'):'')+'</button>'
    }).join('')+'</div><h1>'+t.titles[n-1]+'</h1><div class="place">'+icon(n===5?'winter':'pin')+place(missions[n])+'</div>'
  }else{
    body='<div class="record">'+icon('cup')+t.highScore+' · '+profile.records[a]+'</div><h1>'+t.endless+'</h1><div class="areas">'+
      areas.map((d,i)=>'<button data-a="area" data-v="'+i+'" aria-pressed="'+(a===i)+'">'+cityName(d)+'</button>').join('')+'</div>'+
      (local?'<button class="last-place" data-a="area" data-v="'+local.id+'" aria-pressed="'+(a===local.id)+'">'+icon('pin')+'<span>'+[areaName(local),local.city].filter(Boolean).join(' · ')+'</span>'+icon('check')+'</button>':'')
  }
  const status=run?dayTitle(run,false,local)+' · '+t.delivered+' '+run.done+' · '+money(run.cash):
    n?goal(n)+(profile.won[n]?' <span class="score" aria-label="'+t.score+' '+profile.won[n]+'">'+'★'.repeat(medals(n,profile.won[n]))+'</span>':''):(a>=areas.length?t.untilEight:areaName(areas[a])+' · '+t.untilEight)
  return {body:body+'<p class="goal">'+status+'</p>',run}
}
export function info(g,profile,controls='keyboard'){
  const here=()=>city(g)
  const lines=linesAllowed(g||profile),fleet=fleetAllowed(g||profile)
  const name=i=>placeName(here().points[i].name)
  const where=r=>r.wait?fmt(t.rescue,seconds(Math.ceil(secondsAt1x(r.wait)))):
    t[r.mode]+(r.order?' · '+name(r.goal):'')+(g.slick?.includes(r.edge)?' · '+(calendar(g)?.snow?t.ice:t.puddles):'')
  const listing=r=>action(r.wait?'rescue':'robot',glyph(r.wait?'hand':'bot',r.wait?'red':r.boost?'green':'dark')+
    text(num(r.n)+(r.wait?' · '+t.aid+'!':''),where(r))+'<strong>'+Math.round(r.battery)+'%</strong>'+icon('next'),r.n,'row')
  const bill=o=>{
    const time=eta(g,o),danger=time>o.left/HZ
    const ready=turboCount(g)&&!o.boost
    return '<div class="ticket">'+glyph(o.boost?'turbo':o.star?'star':'house',o.boost?'green':'gold')+
      text(name(o.to),shopName(o.from)+' · '+(o.bot?fmt(t.eta,num(o.bot),seconds(Math.ceil(time*TIME_SCALE))):t.waiting))+
      '<strong class="'+(danger?'warn':'')+'">'+seconds(Math.ceil(secondsAt1x(o.left)))+'</strong>'+
      (ready?'<button class="quick" aria-label="'+fmt(t.boostTo,name(o.to))+'" data-a="boost" data-v="'+o.id+'">'+icon('turbo')+'</button>':'')+'</div>'
  }
  const report=()=>{
    const mission=missions[g.mode],total=mission?.total
    return '<div class="total"'+(g.mode?' dir="ltr"':'')+'><b>'+g.done+'</b><span>'+(g.mode?' / '+total:' '+t.deliveries)+'</span></div>'+
      (g.mode?pair(t.target,mission.target):pair(t.days,g.day))+pair(t.playTime,duration(secondsAt1x(g.time)))+pair(t.bestStreak,g.longest)+(lines?pair(t.saved,savedTime(g)):'')+
      pair(t.yourHelp,g.rescues)+(g.strangers?pair(t.theirHelp,g.strangers):'')+pair(t.boosts,g.turbos)+
      pair(t.urgent,g.stars)+pair(t.missed,ltr(g.late+' / '+g.refused))
  }
  return {
    help(){
      const keyboard=controls==='keyboard',android=controls==='android'
      const today=g??{mode:profile.mode,area:profile.area,day:1,perks:{}},cal=calendar(today)
      const keyHelp=[t.keyGuide,lines&&t.lineKey,fleet&&t.fleetKey,t.zoomKeys].filter(Boolean).join(' ')
      return [t.how,
        (lines?row('route',t.drawTitle,t.drawGuide,'red'):'')+
        row('turbo',t.boostTitle,fmt(t.boostGuide,g?.perks.cell?3:4),'gold')+
        row('hand',t.rescueTitle,fmt(t.rescueGuide,seconds(rescueTime(today)*TIME_SCALE)))+
        (fleet?row('flash',t.growTitle,t.growGuide,'purple'):'')+
        (!today.mode?row('summer',t.months,t.yearGuide,'summer'):'')+
        (cal?.snow?row('winter',t.winterTitle,t.winterGuide,'winter'):'')+notice(t.rules)+
        '<details><summary>'+(keyboard?t.keys:t.gestures)+'</summary><p>'+
        [keyboard?keyHelp:t.touchGuide,t.trackGuide,android?t.androidBack:keyboard?t.returnKey:t.returnTouch,t.timing].join(' ')+
        '</p><p>'+t.worldGuide+' '+(android?t.saveAndroid:t.saveWeb)+'</p>'+
        '<p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>. '+t.fiction+
        ' <a href="https://github.com/degtech-official/irobot/tree/main/site/atlas" target="_blank" rel="noopener">'+t.mapData+', ODbL 1.0</a></p>'+
        '<p>'+t.climate+' <a href="https://cds.climate.copernicus.eu/" target="_blank" rel="noopener">ECMWF / Copernicus ERA5</a> · '+
        '<a href="https://registry.opendata.aws/wbg-cckp/" target="_blank" rel="noopener">World Bank CCKP</a> · '+
        '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p></details>'+
        call('close',g?t.backGame:t.gotIt)]
    },
    menu(){
      return [t.paused,sub(place(g))+pair(title(g),dayTitle(g))+
        '<div class="menu">'+action('objective',icon('flag')+t.plan)+action('orders',icon('parcel')+t.orders)+
        action('help',icon('question')+t.how)+action('sound',icon(profile.sound?'sound':'quiet')+(profile.sound?t.audioOn:t.audioOff))+
        action('screen',icon(document.fullscreenElement?'shrink':'screen')+(document.fullscreenElement?t.window:t.screen))+action('reset',icon('retry')+t.restart)+
        '<button type="button" data-languages aria-haspopup="menu" aria-expanded="false">'+icon('globe')+t.language+'<span>'+languages[lang]+'</span></button>'+
        '</div><div class="mixer">'+slider('music',t.music,profile.music)+slider('effects',t.effects,profile.effects)+'</div>'+call('close',t.backGame)+action('home',t.home,'','plain')]
    },
    reset(){
      return [t.restartAsk,'<p>'+t.restartNote+'</p>'+call('restart',t.restart)+action('close',t.cancel,'','plain')]
    },
    objective(){
      const cal=calendar(g)
      const plan=g.mode?t['lesson'+g.mode]+' '+fmt(t.lossLeft,complaints(lossLimit(g)-g.lost)):t.endlessGuide+(cal.snow?' '+t.double:'')
      const current=waveIndex(g)
      return [title(g),sub(place(g))+pair(g.mode?t.target+' · '+goal(g.mode):t.delivered,g.done)+
        pair(t.complaints,ltr(g.lost+' / '+lossLimit(g)))+notice(plan)+
        sub(t.busiest)+g.waves.map(({from,n,peak},i)=>'<div class="period '+(i===current?'now':'')+'"><span>'+t.periods[i]+'</span><b>'+shopName(from)+'</b><span>'+fmt(t.outOf,peak,n)+'</span></div>').join('')+
        outlook(g,cal)+
        (!cal&&g.rain?row('rain',t.rain,g.perks.grip?t.rainGrip:t.rainLoss):'')+
        (!cal&&g.closed>=0?row('cone',t.roadwork,t.workDetour,'gold'):'')+
        (g.day>1?sub(t.upgrades)+Object.entries(g.perks).filter(([,n])=>n).map(([k,n])=>pair(t['perk_'+k][0],'×'+n)).join(''):'')+
        call('close',t.backGame)]
    },
    reserve(){
      const price=fee(g)
      const description=g.reserve?fmt(t.blueTime,seconds(Math.ceil(secondsAt1x(g.reserve.until-g.time)))):
        fmt(t.blueGuide,seconds(PERIOD*TIME_SCALE))
      const button=g.reserve?call('close',t.backGame):!g.lane.length?call('line',t.firstRoute):
        canKeep(g)?call('keep',t.chooseRoute):notice(fmt(t.shortCash,money(price-g.cash)))+call('close',t.backGame)
      return [t.second,row('parallel',t.allSlots,description,'purple')+
        (!g.reserve?pair(t.perOrder,money(price))+notice(t.noCharge):'')+
        button]
    },
    finance(){
      const next=5-g.combo%5
      return [t.cash,sub(t.account)+'<div class="total"><b>'+money(g.cash)+'</b></div>'+
        pair(t.earned,money(g.earned))+pair(t.fastBonus,money(g.hot*60))+
        pair(t.starBonus,money(g.stars*PAY))+pair(t.bestStreak,g.longest)+(g.rent?pair(t.rent,money(g.rent)):'')+
        notice(t.income)+
        row('chain',t.streak+' · '+g.combo,fmt(t.untilBonus,deliveries(next)),'red')+call('close',t.backGame)]
    },
    orders(){
      const ready=turboCount(g),w=waveIndex(g),next=g.waves[w+1]
      return [t.orders,pair(t.active,g.orders.length)+pair(t.charges,ltr(ready+' / 2'))+
        notice(next?fmt(t.waveSoon,seconds(Math.ceil(secondsAt1x(next.begin*HZ-g.tick))),shopName(next.from)):fmt(t.evening,tally(g.jobs.length-g.spawned+g.orders.length)))+
        g.orders.slice().sort((a,b)=>a.left-b.left).map(bill).join('')+
        (g.orders.length?'':'<p>'+t.clear+'</p>')+
        (ready&&g.orders.length?'<p>'+t.arrows+'</p>':'')+call('close',t.backGame)]
    },
    shop(i){
      const net=plain(g)
      const home=g.bases.reduce((a,b)=>net.distance(a,i)<=net.distance(b,i)?a:b)
      const plan=lines&&trace(g,home,i)
      const orders=g.orders.filter(o=>o.from===i)
      return [shopName(i),sub(t.nearest)+pair(name(home),meters(Math.round(net.path(home,i).reduce((s,id)=>s+net.edges[id].length,0))))+
        pair(t.here,orders.length)+orders.map(bill).join('')+
        (lines?notice(fmt(plan.truncated?t.laneToward:t.laneTo,name(home),meters(Math.round(plan.length)))):'')+
        (fleet?call('connect',t.draw,home*100+i)+action('close',t.back,'','plain'):call('close',t.backGame))]
    },
    fleet(i){
      const bases=g.bases.includes(i)?[i]:g.bases
      const head=g.bases.includes(i)?t.base+' · '+name(i):t.fleetLong
      if(!fleet)return [head,sub(t.shift+' · '+name(g.bases[0]))+g.robots.map(listing).join('')+call('close',t.backGame)]
      return [head,sub(t.occupied+' · '+fmt(t.outOf,g.robots.length,g.bases.length*SLOTS)+' · '+money(g.cash))+bases.map(b=>{
        const team=lineup(g,b),available=Math.min(SLOTS-team.length,Math.floor(g.cash/PRICE))
        return '<h3>'+name(b)+' <span>'+ltr(team.length+' / '+SLOTS)+'</span></h3>'+
          team.map(listing).join('')+(!team.length?'<p>'+t.empty+'</p>':'')+
          (available?action('purchase',icon('plus')+fmt(t.buyOne,money(PRICE)),b,'plain'):'')+
          (available>=2?action('fill',icon('bot')+fmt(t.buyMany,available,money(PRICE*available)),b,'plain'):'')+
          (canAdd(g,b)&&g.bases.length>1?action('pickTransfer',icon('repeat')+t.transferHere,b,'plain'):'')
      }).join('')+call('close',t.backGame)]
    },
    pickTransfer(i){
      return [t.transfer,sub(name(i))+'<p>'+t.loaded+'</p>'+
        g.robots.filter(r=>r.home!==i).sort((a,b)=>a.order-b.order).map(r=>action('rehome',glyph('bot','dark')+text(num(r.n)+' · '+name(r.home),where(r))+icon('arrow'),r.n*10+i,'row')).join('')+action('close',t.cancel,'','plain')]
    },
    robot(n){
      const r=g.robots[n-1]
      const order=g.orders.find(o=>o.id===r.order)
      return [t.robot+' '+num(n),sub(where(r))+pair(t.base,name(r.home))+pair(t.battery,Math.round(r.battery)+'%')+pair(t.deliveries,r.done)+
        (order?bill(order):'')+(r.wait?call('rescue',t.aid,n):call('watch',t.watch,n))+
        (g.bases.some(b=>b!==r.home&&canAdd(g,b))?action('transfer',icon('repeat')+t.switchBase,n,'plain'):'')+action('close',t.close,'','plain')]
    },
    upgrade(){
      const f=forecast(g.mode,g.day+1,g.area)
      const plus=f.kitchens>g.diners.length
      const weather=f.cal?seasonTip(f.cal,g.perks.grip):[f.rain?t.rain:'',f.closed!==-1?t.roadwork:''].filter(Boolean).join(' · ')
      return [fmt(t.dayWon,g.day),sub(place(g))+
        '<div class="summary">'+text(ltr(g.done-g.last.done+' / '+g.jobs.length),t.delivered)+
        text('+'+money(g.earned-g.last.earned),t.shiftPay)+text(g.lost-g.last.lost,t.complaints)+'</div>'+
        notice('<b>'+(f.cal?previewDay(f.cal):t.tomorrow)+' · '+tally(f.count)+'</b><br>'+weather+(plus?' '+fmt(t.opens,t.restaurants[f.kitchens-1]):''))+
        '<h3>'+t.choosePerk+'</h3><div class="picks">'+g.cards.map(k=>{
          const i=perks[k],[h,body]=t['perk_'+k]
          return action('perk',glyph(i,['motor','cell'].includes(k)?'gold':['charge','range'].includes(k)?'purple':'green')+text(h,body)+icon('next'),k,'pick')
        }).join('')+'</div>'+action('home',t.home,'','plain'),'wide-card']
    },
    end(newBest){
      const win=won(g),m=missions[g.mode],value=win?medals(g.mode,g.done):0
      const next=win&&g.mode<missions.length-1
      const why=win?value===3?t.perfect:value===2?t.threeStars:t.met:
        g.mode?fmt(t.possible,m.total-g.lost,m.target):t.eight
      const advice=value===3?'':' '+tips(g)
      return [win?(next?t.victory:t.finale):g.mode?t.failed:newBest?t.record:t.results,
        sub((m?mission(g.mode):t.endless)+' · '+place(g))+
        (win?'<div class="badges">'+[1,2,3].map(i=>'<span class="'+(i<=value?'lit':'')+'">'+icon('star')+'</span>').join('')+'</div>':'')+
        report()+(m?'':pair(t.districtBest,profile.records[g.area]))+
        notice(why+advice)+(next?call('advance',t.next+' · '+t.titles[g.mode],g.mode+1):call('restart',t.newGame))+
        '<div class="duo">'+action('home',t.home,'','plain')+action('repeat',icon('retry')+t.repeat,'','plain')+'</div>']
    }
  }
}
