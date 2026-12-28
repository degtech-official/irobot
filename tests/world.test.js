import {stitch} from '../site/geo/stitch.js'
import {summary} from '../site/io/atlas.js'
import {valid,save,load,slot} from '../site/io/session.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {decode,metres,project,tiles,unproject} from '../site/geo/tiles.js'
import {coordinate,parsePlace} from '../site/geo/places.js'
import {compile} from '../site/geo/district.js'
import {mount,along} from '../site/core/city.js'
import {network,routes} from '../site/core/map.js'
import {create,line,step,live} from '../site/core/game.js'

function uint(n){
  const out=[]
  while(n>127){out.push(128|(n&127));n>>>=7}
  return [...out,n]
}
const field=(key,data)=>[key,...uint(data.length),...data]
const str=(key,v)=>field(key,[...new TextEncoder().encode(v)])
function layer(name,tags,kind,paths){
  const body=str(10,name),pairs=[]
  let key=0
  for(const [k,v] of Object.entries(tags)){
    body.push(...str(26,k),...field(34,str(10,v)))
    pairs.push(key,key++)
  }
  for(const path of paths){
    const ops=[9]
    let x=0,y=0
    const zig=n=>n<0?-2*n-1:2*n
    for(let i=0;i<path.length;i++){
      if(i===1)ops.push(...uint(2+8*(path.length-1)))
      const [u,v]=path[i]
      ops.push(...uint(zig(u-x)),...uint(zig(v-y)))
      x=u;y=v
    }
    if(kind===3)ops.push(15)
    body.push(...field(18,[...field(18,pairs),24,kind,...field(34,ops)]))
  }
  return field(26,[...body,40,...uint(4096),120,2])
}
const [lat,lon]=unproject(8192.5/16384,8191.5/16384)
function example(auto=false){
  const ways=[],houses=[],tiles=[]
  for(let x=950;x<3200;x+=110){
    ways.push([[x,1430],[x,2680]])
    for(let y=1490;y<2590;y+=115)houses.push([[x+25,y],[x+65,y],[x+65,y+35],[x+25,y+35]])
  }
  for(let y=1460;y<2660;y+=115)ways.push([[950,y],[3200,y]])
  const water=[[2120,1950],[2330,1950],[2330,2150],[2120,2150]]
  const path=auto?{class:'minor'}:{class:'path',subclass:'footway'}
  const buf=Uint8Array.from([...layer('building',{},3,houses),...layer('water',{},3,[water]),...layer('transportation',path,2,ways)])
  tiles.push({z:14,x:8192,y:8191,buf})
  return tiles
}

test('Ссылки, координаты и номера тайлов по обе стороны 180°',()=>{
  const a=coordinate(-22.971,43.21)
  assert.deepEqual(parsePlace(' -22.971, 43.21 '),a)
  assert.deepEqual(parsePlace('-22,971; 43,21'),a)
  assert.deepEqual(parsePlace('geo:-22.971,43.21?z=16'),a)
  assert.deepEqual(parsePlace('https://www.openstreetmap.org/?lat=-22.971&lon=43.21'),a)
  assert(!parsePlace('https://osm.org/?mlat=&mlon='))
  assert.deepEqual(parsePlace('https://www.openstreetmap.org/#map=14/-22.971/43.21'),a)
  assert.deepEqual(parsePlace('https://osm.org/?mlat=-22.971&mlon=43.21'),a)
  assert(!parsePlace('https://other.invalid/?mlat=34&mlon=12'))
  assert(!coordinate(87,0));assert(!coordinate(0,185))
  const [x,y]=project(0,179.998)
  const list=tiles(x,y,2300/metres(0),1524/metres(0),14)
  assert(list.some(t=>t.key.startsWith('14/0/')))
  assert(list.some(t=>t.key.startsWith('14/16383/')))
})
test('Базы, рестораны и доставки остаются вне пляжей, площадок и кладбищ',()=>{
  const tiles=example()
  for(const kind of ['cemetery','pitch','playground','beach']){
    const tile=tiles[0]
    const zone=layer(kind==='beach'?'landcover':'landuse',kind==='beach'?{class:'sand',subclass:kind}:{class:kind},3,[[[1850,1750],[2200,1750],[2200,2370],[1850,2370]]])
    const source=compile({lat,lon},[{...tile,buf:Uint8Array.from([...tile.buf,...zone])}])
    const a=mount(source)
    const [ox,oy]=project(lat,lon),m=metres(lat)/16384
    for(const p of a.points.slice(0,14+a.addresses.length)){
      const x=((p.x-720)/m+ox*16384-8192)*4096,y=((p.y-392)/m+oy*16384-8191)*4096
      assert(x<1851||x>2199||y<1751||y>2369)
    }
  }
})
test('Повреждённая геометрия и пустой участок не превращаются в вымышленную карту',()=>{
  assert.throws(()=>decode(new Uint8Array([26,200,7]),new Set(),()=>{}),/MVT/)
  assert.throws(()=>compile({lat,lon},[]),/sparse/)
})
for(const auto of [false,true])test(auto?'Моделирование тротуаров вдоль улиц':'Граф из пешеходных путей MVT',()=>{
  const source=compile({lat,lon,name:'<b>Район</b>'},example(auto))
  const a=mount(source)
  assert(!a.name.includes('<'))
  assert.equal(!!a.model,auto)
  assert.equal(a.bases.length,8)
  assert.equal(a.districts.length,6)
  assert(a.districts.every(row=>row.length>=4))
  for(const closed of [-1,...a.works]){
    const net=network(a.id,closed)
    for(const i of a.points.keys())assert(isFinite(net.distance(i,0)))
  }
  const [ox,oy]=project(lat,lon),m=metres(lat)/16384
  for(const e of a.edges){
    assert(e.length>0&&e.length<100)
    for(let s=0;s<e.length;s+=.9){
      const p=along(e.line,s),x=((p.x-720)/m+ox*16384-8192)*4096,y=((p.y-392)/m+oy*16384-8191)*4096
      assert(x<2120||x>2330||y<1950||y>2150)
    }
  }
  const g=create(11,0,a.id)
  assert(line(g,0,8))
  for(let i=0;i<2700&&live(g);i++)step(g)
  assert(g.done>=6)
})

test('Половины здания на границе тайлов имеют общую крышу и номер',()=>{
  const walls=[[3,1,'7',[0,0,40,0,40,80,0,80]],[3,1,'',[40,0,90,0,90,80,40,80]]]
  const houses=stitch(walls,3,[new Set([40]),new Set()])
  assert.equal(houses.length,1)
  assert.equal(houses[0][2],'7')
  assert.equal(houses[0][3].length,12)
})
test('Возврат к открытому району сохраняет его слои, новый экземпляр обновляет маршруты',()=>{
  const source=compile({lat,lon},example())
  const a=mount(source)
  const g=create(31,0,a.id),old=routes(g)
  assert.equal(mount(source),a)
  assert.equal(routes(g),old)
  const b=mount(structuredClone(source))
  assert.notEqual(a,b)
  assert.equal(a.id,b.id)
  assert.equal(routes(g).edges,b.edges)
  assert.notEqual(routes(g),old)
})
test('Рекорды, смены и выбор мест раздельны, восстановление проверяет граф',()=>{
  const source=compile({lat,lon,name:'Самара'},example())
  const a=mount(source)
  let storage
  globalThis.localStorage={getItem:()=>storage,setItem:(key,v)=>{storage=v}}
  try{
    const p=load()
    p.mode=0;p.area=a.id;p.places.push(summary(a))
    const key=slot(0,a.id),game=create(30,0,a.id)
    line(game,0,8)
    for(let i=0;i<60;i++)step(game)
    p.runs[key]={game,speed:2,paused:true}
    p.records[a.id]=18;p.records[1]=7
    assert(save(p))
    const v=load()
    assert.equal(v.area,a.id)
    assert.equal(v.records[a.id],18)
    assert.equal(v.records[1],7)
    assert.equal(v.places[0].name,'Самара')
    assert(valid(v.runs[key],key))
    assert(!valid(v.runs[key],5))
    v.runs[key].game.lane[0]=1e6
    assert(!valid(v.runs[key],key))
  }finally{delete globalThis.localStorage}
})

test('Песок без метки пляжа не подходит для отдыха, велодорожки хранятся отдельно',()=>{
  const [tile]=example()
  const poly=[[[1440,2190],[1730,2190],[1730,2350],[1440,2350]]]
  const lane=[[[1410,2240],[1710,2240]]]
  const buf=Uint8Array.from([...tile.buf,
    ...layer('landcover',{class:'sand',subclass:'sand'},3,poly),
    ...layer('landcover',{class:'sand',subclass:'beach'},3,poly),
    ...layer('transportation',{class:'path',subclass:'cycleway',foot:'no'},2,lane),
    ...layer('transportation',{class:'path',subclass:'cycleway',access:'private'},2,lane)])
  const source=compile({lat,lon},[{...tile,buf}])
  assert.equal(source.raw.beach.length,1)
  assert.equal(source.raw.cycles.length,1)
  assert.equal(source.raw.paths.length,compile({lat,lon},[tile]).raw.paths.length)
})
