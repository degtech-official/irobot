import test from 'node:test'
import assert from 'node:assert/strict'
import {areas,city,sites,diners,len} from '../site/core/city.js'
import {create,build,buy,step,live,line,eta,preview,sample,pace,help} from '../site/core/game.js'
import {routes,plain,FAST} from '../site/core/map.js'
import {calendar,chargeRate,month,slickRate} from '../site/core/seasons.js'
import {forecast,schedule,days,HZ,secondsAt1x,rescueTime} from '../site/core/shifts.js'
import {detour} from '../site/core/weather.js'
import {valid,slot} from '../site/io/session.js'

test('С июня по май, первый день каждой зимы праздничный, обычные миссии вне календаря',()=>{
  const keys=['summer','autumn','winter','spring']
  for(let d=1;d<=36;d++){
    const c=month(0,d),first=((d-1)%12)
    assert.equal(c.season,keys[Math.floor(first/3)])
    assert.equal(c.holiday,first===6)
    assert.equal(c.index,first%3)
    const f=forecast(0,d)
    assert.equal(f.rain,[3,5].includes(first))
    assert.equal(f.closed>=0,first===4)
    assert.equal(f.regular,c.season==='winter'?47.5:23.75)
    for(let i=1;i<=4;i++)assert.equal(month(i,d),undefined)
  }
  assert.equal(month(0,7).name,'Декабрь')
  assert.equal(month(0,12).name,'Май')
  assert.equal(month(0,13).name,'Июнь')
  const g=create(777)
  assert.equal(chargeRate(g),15)
  g.day=5;assert.equal(chargeRate(g),12)
})

test('Новосибирск, три месяца, на зимнюю доставку 190 с и на срочную 120 с при 1×',()=>{
  const g=create(19,5)
  assert.equal(city(g).city,'Новосибирск')
  assert.equal(days(5),3)
  let cold=0,normal=0
  for(let i=1;i<=3;i++){
    assert.equal(month(5,i),month(0,6+i))
    for(const mode of [0,5]){
      const day=mode?i:6+i
      const {jobs}=schedule(15,mode,day)
      for(const o of jobs)assert.equal(secondsAt1x(o.ttl*HZ),o.star?120:190)
    }
    for(let seed=1;seed<=25;seed++){
      const chance=(m,d)=>{const a=schedule(seed,m,d).jobs.filter(o=>!o.star);return a.filter(o=>o.snag).length/a.length}
      cold+=chance(5,i);normal+=chance(4,i)
    }
  }
  assert(cold>normal*2.5)
  assert.equal(rescueTime(g)*HZ,120)
  const bot=g.robots[0]
  bot.snag=1;step(g)
  const start={...bot}
  assert.equal(bot.wait,rescueTime(g)*HZ)
  for(let i=0;i<rescueTime(g)*HZ;i++)step(g)
  assert.equal(bot.wait,0);assert.equal(len(start,bot),0)
  assert(g.events.some(e=>e.kind==='stranger'&&e.n===bot.n))
  assert.equal(g.strangers,1);assert.equal(g.rescues,0)
  step(g);assert(len(start,bot)>0)
  bot.wait=4;assert(help(g,bot.n))
  assert.equal(g.rescues,1);assert.equal(g.strangers,1)
})

test('Лёд и лужи меняют фактическую скорость, ETA и стоимость участка для маршрутизатора',()=>{
  for(const d of [7,10]){
    const g=create(944)
    g.day=d
    const bot=g.robots[0],job=g.orders[0],base=plain(g)
    const path=base.path(0,job.from)
    const id=path.find(i=>base.edges[i].kind==='walk'&&base.edges[i].length>5)
    assert(id!=null)
    while(bot.edge!==id&&live(g))step(g)
    assert.equal(bot.edge,id)
    const eta0=eta(g,job)
    g.slick=[id]
    assert.equal(routes(g).rates[id],slickRate(g))
    assert(eta(g,job)>eta0)
    const metre=bot.metres
    const predicted=sample(g,bot,1)
    step(g)
    assert(Math.abs(bot.metres-metre-pace(g)*slickRate(g)/HZ)<1e-8)
    assert(Math.abs(bot.metres-predicted.metres)<1e-8)
    const e=base.edges[id]
    assert(preview(g,e.a,e.b))
    g.lane=[id]
    assert.equal(routes(g).rates[id],FAST*slickRate(g))
    g.perks.grip=1
    assert.equal(routes(g).rates[id],FAST*slickRate(g))
    g.slick=[]
    assert.equal(routes(g).rates[id],FAST)
  }
})

test('Перекрывается свободный участок, маршрут меняется без прыжка, снег и лёд исчезают',()=>{
  for(const area of areas.keys()){
    const g=create(11+area,0,area)
    g.day=7;g.cash=1e5
    for(const site of sites){if(site)build(g,site);while(buy(g,site)){}}
    line(g,0,8)
    let ice=0,drift=0,clear=0,off=0,clone
    for(let i=0;i<HZ*31&&live(g);i++){
      const expected=g.robots.map(r=>sample(g,r,1))
      g.events=[];step(g)
      for(const r of g.robots){
        assert(len(r,expected[r.n-1])<1e-6)
        assert(g.closed<0||r.edge!==g.closed)
      }
      for(const e of g.events){
        if(e.kind==='ice')ice++
        if(e.kind==='dry')off++
        if(e.kind==='clear')clear++
        if(e.kind!=='drift')continue
        drift++
        const net=routes(g),id=g.closed,closed=net.edges[id]
        assert.equal(closed.kind,'walk')
        assert(detour(area,closed)<Infinity)
        for(const target of [...sites,...diners,...city(g).addresses]){
          for(const shop of diners)assert(!net.path(shop,target).includes(id))
        }
        assert(g.slick.length)
        assert(valid({game:g,speed:1},slot(0,area)))
        clone=JSON.parse(JSON.stringify(g))
        const corrupt=structuredClone(g)
        corrupt.closed=-1
        assert(!valid({game:corrupt,speed:1},slot(0,area)))
        const invalid=structuredClone(g)
        invalid.slick.push(id)
        assert(!valid({game:invalid,speed:1},slot(0,area)))
      }
      if(clone&&clone.tick<g.tick){
        clone.events=[];step(clone)
        if(i%30===0)assert.deepEqual(clone,g)
      }
    }
    assert.deepEqual([ice,drift,off,clear],[1,1,1,1])
    assert.deepEqual(g.slick,[]);assert.equal(g.closed,-1)
  }
})

test('Весной лужи подсыхают, снежных завалов нет',()=>{
  const g=create(587)
  g.day=10
  const types=new Set()
  for(let i=0;i<29*HZ;i++){
    step(g)
    for(const e of g.events)types.add(e.kind)
    g.events.length=0
  }
  assert(types.has('puddle'));assert(types.has('dry'))
  assert(!types.has('ice')&&!types.has('drift'))
})
