import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalogs,languages,pick,useLanguage,lang,brand,t,scaleLabel,complaints,seconds,money,tally,robots} from '../site/i18n/text.js'
import {areaName,cityName,placeName,mapLabel} from '../site/i18n/places.js'
import {areas,district} from '../site/core/city.js'
import {missions,perks} from '../site/core/shifts.js'
import {load} from '../site/io/session.js'
import {create,step} from '../site/core/game.js'
import {parsePlace} from '../site/geo/places.js'
import {chooser,info,dayTitle,goal,degrees} from '../site/ui/panels.js'
import {scaleMetres} from '../site/graphics/projection.js'
import {findPlaces} from '../site/io/world.js'
import {label,streetName} from '../site/geo/land.js'

const raw=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const langs=['ru','en','zh','de','ja','fr','it','hi','ar','es']
const params=str=>(str.match(/\{\d+\}/g)??[]).sort()
test('Десять языков с одинаковыми ключами, подстановками, действиями и доступными названиями',()=>{
  assert.deepEqual(Object.keys(languages),langs)
  assert.deepEqual(Object.keys(catalogs),langs)
  assert.equal(pick(['xx','zh-Hans-CN','ja']),'zh')
  assert.equal(pick(['AR-eg']),'ar')
  assert.equal(pick(['invalid','__proto__','es_MX']),'es')
  assert.equal(pick([]),'en')
  const sources=['site/index.html','android/web/about.html','android/stage.mjs'].map(raw).join('\n')
  for(const [,key] of sources.matchAll(/data-(?:text|tip|label)="(\w+)/g))assert.equal(typeof catalogs.ru[key],'string',key)
  for(const [code,book] of Object.entries(catalogs)){
    assert.deepEqual(Object.keys(book),Object.keys(catalogs.ru))
    for(const [key,value] of Object.entries(book)){
      const strings=[value].flat(),original=[catalogs.ru[key]].flat()
      assert.equal(strings.length,original.length,code+' '+key)
      strings.forEach((v,i)=>{
        assert.ok(v.trim())
        assert.deepEqual(params(v),params(original[i]),code+' '+key)
        assert.doesNotMatch(v.replace(/<\/?b>/g,''),/[<>]/,code+' '+key)
        if(code!=='ru')assert.doesNotMatch(v,/[а-яё]/i,code+' '+key)
      })
    }
    assert.equal(book.titles.length,missions.length-1)
    for(const k in perks)assert.equal(book['perk_'+k].length,2)
  }
})
test('Имя игры и все системные сообщения доступны на каждом языке Android',()=>{
  const keys=xml=>[...xml.matchAll(/<string name="(\w+)">[^<]+<\/string>/g)].map(m=>m[1]).sort()
  const original=keys(raw('android/res/values/strings.xml'))
  for(const code of langs){
    useLanguage(code)
    const resource=raw('android/res/values'+(code==='en'?'':'-'+code)+'/strings.xml')
    assert.deepEqual(keys(resource),original)
    assert.equal(brand,code==='ru'?'Я.Робот':'iRobot')
    assert.ok(resource.includes('<string name="app_name">'+brand+'</string>'))
    assert.ok(t.pp10.includes(brand))
  }
  useLanguage('ru')
})
test('Язык не меняет партии и маршруты, все миссии, меню и состояния локализуются',()=>{
  const profile=load(),snapshots=[]
  for(let mode=0;mode<missions.length;mode++){
    const g=create(13,mode)
    for(let i=0;i<120;i++)step(g)
    const snapshot=JSON.stringify(g)
    snapshots.push(snapshot)
    for(const code of langs){
      useLanguage(code)
      const p=info(g,profile,'touch')
      const start=chooser({...profile,mode}).body
      if(mode)assert.ok(start.includes(goal(mode)))
      assert.ok(start.includes(mode?t.titles[mode-1]:t.endless))
      const ui=[start,dayTitle(g),p.orders(),p.fleet(),p.objective(),p.finance(),p.help(),p.shop(g.diners[0]),p.robot(1),p.reset(),p.end(false)]
      if(!mode||mode>2)ui.push(p.reserve(),p.pickTransfer(0))
      if(!mode||mode>3)ui.push(info({...g,cards:['motor','grip','bank']},profile).upgrade())
      const text=ui.flat().join(' ')
      assert.doesNotMatch(text,/undefined|NaN|\{\d+\}/,code)
      if(code!=='ru')assert.doesNotMatch(text,/[а-яё]/i,code)
      assert.equal(JSON.stringify(g),snapshot)
    }
  }
  useLanguage('ru')
  assert.equal(snapshots.length,6)
})
test('Адреса атласа, местные названия, суммы и числительные',()=>{
  assert.equal(label({'name:ru':'Город','name:fr':'Ville',name:'Town'},'fr'),'Ville')
  assert.equal(streetName({'name:ru':'улица Мира',name:'Main St'},'en'),'Main St')
  for(const code of langs){
    useLanguage(code)
    for(const [i,map] of areas.entries()){
      assert.equal(cityName(map),t.cities[i])
      assert.equal(areaName(district(i)),t.districts[i])
      if(lang!=='ru')for(const point of district(i).points){
        if(point.name)assert.doesNotMatch(placeName(point.name),/[а-яё]/i,code)
      }
    }
    assert.equal(areaName({id:125,name:'لندن'}),'لندن')
    assert.ok(seconds(22).includes('22'))
    assert.ok(money(318).includes('318'))
  }
  useLanguage('ar');assert.equal(complaints(2),'شكويان')
  useLanguage('en');assert.equal(robots(1),'1 robot');assert.equal(robots(2),'2 robots')
  useLanguage('ru');assert.deepEqual([1,2,5,11,101].map(tally),['1 заказ','2 заказа','5 заказов','11 заказов','101 заказ'])
})

test('Поиск района хранит результаты отдельно для каждого языка',async ctx=>{
  let time=10000
  const requested=[]
  ctx.mock.method(Date,'now',()=>time)
  ctx.mock.method(globalThis,'fetch',async url=>{
    const code=new URL(url).searchParams.get('lang')
    requested.push(code)
    return Response.json({features:[{geometry:{coordinates:[11.58,48.14]},properties:{
      name:code==='en'?'Munich':'München','name:ja':'ミュンヘン'
    }}]})
  })
  for(const [code,name] of [['de','München'],['en','Munich'],['ja','ミュンヘン'],['de','München']]){
    time+=1550
    const list=await findPlaces('München',undefined,code)
    assert.equal(list[0].name,name)
  }
  assert.deepEqual(requested,['de','en','default'])
})

test('Шкала переходит с метров на сантиметры при приближении к курьеру',()=>{
  for(const code of langs){
    useLanguage(code)
    for(const small of [true,false]){
      const edge=small?88:128
      for(const k of [.18,1,16,edge,edge+.01,190]){
        const m=scaleMetres(k,small),text=scaleLabel(m),width=Math.round(m*k)
        assert.ok(width>0&&width<=edge)
        assert.ok(text.endsWith(k>edge?t.cm:t.meter))
        if(k===edge+.01)assert.ok(text.startsWith('50'))
      }
    }
  }
  useLanguage('ru')
})

test('В арабской версии координаты, размеры карты и знак температуры сохраняют порядок',()=>{
  const name='56.32648, -44.00514'
  useLanguage('ar')
  const label=mapLabel(name)
  assert.equal(label,'\u206656.32648, -44.00514\u2069')
  assert.deepEqual(parsePlace(label),parsePlace(name))
  assert.equal(areaName({id:42,name}),label)
  assert.equal(mapLabel('القاهرة'),'القاهرة')
  assert.equal(degrees({temperature:17}),'\u2066+17 °C\u2069')
  assert.equal(degrees({temperature:-9}),'\u2066-9 °C\u2069')
  assert.ok(t.frameSize.includes('\u20661.44 × 0.78\u2069'))
  useLanguage('ru')
  assert.equal(mapLabel(name),name)
  assert.equal(degrees({temperature:0}),'0 °C')
})
