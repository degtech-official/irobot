import {box,dot,poly,seg,gradient,at,clamp} from './paint.js'
import {ink,red,white} from './symbols.js'

function marker(c,r,angle,L,fast,active){
  const u=L/12
  if(active)dot(c,0,0,L*.96,'#ffffff8c',ink,1)
  at(c,0,0,angle);c.scale(u,u)
  if(fast&&!r.wait){
    for(const y of [-1.9,1.9])seg(c,-6,y,-10,y,r.boost?'#03ce91':white,1.55)
  }
  box(c,-6.7,-4.75,13.8,11.3,4.6,'#1b243d55')
  box(c,-6.6,-5.7,13.32,11.4,[3.5,5.5,5.5,3.5],white)
  box(c,-5.62,-4.87,11.52,9.74,[2.8,4.5,4.5,2.8],'#111621')
  box(c,-5,-2.62,7.32,5.24,[1.34,.83,.83,1.34],r.mode==='drop'?'#23ec9f':white)
  poly(c,[-4.7,-2.74,-2.55,-2.74,-1.96,2.74,-4.1,2.74],red)
  seg(c,3.94,-1.09,3.94,1.09,r.boost?'#1affc8':white,1.4)
  c.restore()
}
function tyre(c,x,y,spin,detail,side){
  at(c,x,y)
  box(c,-13.6,-7.2,27.2,14.4,4.1,'#0e1119')
  box(c,-12.1,-6.3,24.2,12.6,3.5,gradient(c,-13,0,13,0,'#262d36','#101116'))
  if(detail){
    c.save()
    c.beginPath();c.roundRect(-12.4,-6.25,24.8,12.5,3.4);c.clip()
    for(let i=-16+spin;i<15;i+=5){
      poly(c,[i,-7,i+2.3,-7,i+4,0,i+2.3,7,i,7,i+1.6,0],'#40454c')
    }
    c.restore()
    at(c,0,side*5.8);c.scale(1,.34)
    dot(c,0,0,10,'#16171c','#070a0e',1)
    dot(c,0,0,7,'#2c303a',red,1.4)
    dot(c,Math.cos(spin)*3,Math.sin(spin)*3,1.3,'#656875')
    c.restore()
  }
  c.restore()
}
function visor(c,r,blink,detail,happy){
  const a=r.wait?'#ff3e59':r.boost||happy?'#49ffd0':'#f8fcff'
  box(c,15,-26.6,34.4,53.2,[8,17,17,8],'#6b717b')
  box(c,15,-26,34,52,[8,17,17,8],gradient(c,10,-18,42,18,'#2d323d','#0b0c12'))
  if(detail){
    box(c,16,-24,31.5,48,[6,15,15,6],null,'#464853',.72)
    poly(c,[19,-23,34,-23,22,10,17,14,17,-16],'#ffffff0d')
    seg(c,19,-18,20,-7,'#f3f5ff64',1.18)
    seg(c,43,9,44,4,'#e1e8fa39',.92)
  }
  for(const d of [-1,1]){
    at(c,33,d*10,-.23)
    if(happy){
      seg(c,1,-5,-5,0,a,4.7);seg(c,-5,0,1,5,a,4.7)
      c.restore();continue
    }
    const w=blink?2.5:15
    if(detail){
      box(c,-w/2-2,-5.7,w+4,11.4,5,a+'14')
      box(c,-w/2-1,-4.5,w+2,9,4.5,a+'35')
    }
    box(c,-w/2,-3.55,w,7.1,3.55,a)
    c.restore()
  }
}
export function parcel(c,detail,lift){
  at(c,-5,0)
  box(c,-17, -19,35,42,5,'#0b433e65')
  c.translate(0,-lift)
  box(c,-18,-21,34,42,4,'#00755a','#074b3d',1.2)
  box(c,-18,-21,34,38,4,gradient(c,-18,-21,15,14,'#53f5bf','#03b681'))
  box(c,-5,-21,7.6,41,.65,'#baffdf')
  if(detail){
    box(c,-17,-20,32,36,3.5,null,'#effff89c',.75)
    box(c,4,-15,8.5,12,1,white)
    for(const y of [-13,-11,-8,-7])seg(c,5.6,y,10.7,y,'#267160',.64)
  }
  c.restore()
}
function pennant(c,r,a,t,fast){
  const u=Math.cos(a),v=Math.sin(a)
  const x=-34*u+21*v,y=-34*v-21*u-9
  const dx=-u*12+v*15,dy=-23-9*v-15*u+Math.sin(t*7+r.n)*.75
  const wave=Math.sin(t*(fast?16:10)+r.n)*(fast?3:1.55)
  dot(c,x,y,3.4,ink)
  seg(c,x,y,x+dx,y+dy,white,3)
  seg(c,x,y,x+dx,y+dy,ink,1.82)
  at(c,x+dx,y+dy)
  c.scale(clamp(-(x+dx)/16,-1,1)||.01,1)
  poly(c,[0,0,-12,-1+wave*.35,-26,5+wave,-11,11+wave*.34,1,13],red,'#fff',1.64)
  poly(c,[0,0,-12,-1+wave*.35,-26,5+wave,-11,11+wave*.34,1,13],gradient(c,-20,-1,0,11,'#ff3348','#d30324'))
  seg(c,-2,2,-10,1+wave*.3,'#ffffff65',1.08)
  c.restore()
}
function lamps(c,night,r,fast,t){
  if(night&&!r.wait&&r.mode!=='charge'&&r.mode!=='idle'){
    for(const d of [-1,1]){
      const beam=gradient(c,43,d*15,204,d*37,'#fff8cd9e','#fff8cd00')
      poly(c,[42,d*9,205,d*-12,205,d*72,42,d*19],beam)
    }
  }
  if(fast&&!r.wait)for(const d of [-1,1]){
    const x=-53-(t*60%18)
    seg(c,x,d*26,x-23,d*26,r.boost?'#05efb7':'#ffffffd6',2.45)
    seg(c,x-12,d*19,x-20,d*19,white,1.35)
  }
}
export function rover(c,r,p,angle,t,L,fast,active,night){
  if(L<17){marker(c,r,angle,L,fast,active);return}
  const detail=L>=41,spin=(p.travel*100)%5,blink=t>0&&(t+r.n*.68)%3.4<.094
  c.save();c.scale(L/100,L/100)
  if(r.wait)c.rotate(Math.sin(t*9)*.055)
  at(c,6,9,angle)
  box(c,-52,-36,108,76,21,'#26334625')
  box(c,-49,-34,102,72,21,'#18242840')
  c.restore()
  at(c,0,0,angle)
  lamps(c,night,r,fast,t)
  box(c,-48,-30,98,61,17,'#171922')
  for(const x of [-30,0,30])for(const d of [-1,1])tyre(c,x,32*d,spin,detail,d)
  c.restore()
  const bob=r.mode==='idle'||r.mode==='charge'?0:Math.sin(p.travel*9)*.6
  at(c,0,-3+bob,angle)
  box(c,-49,-29,99,58,14,'#262b34','#101219',1.7)
  c.restore()
  at(c,0,-8+bob,angle)
  box(c,-49,-29,99,58,14,'#c7cbd4',ink,1.68)
  box(c,-48,-28,97,54,13,gradient(c,-38,-30,43,32,white,'#e3e6ee'))
  if(detail)box(c,-46.5,-26.5,93.5,51,12,null,'#fff',1.2)
  poly(c,[-37,-27,-25,-28,-18,27,-30,28],gradient(c,-37,-21,-22,27,'#f71031','#cb001a'))
  box(c,-42,-23,58,46,8,null,'#14192850',1)
  if(detail)seg(c,-38,-21,6,-21,'#ffffffca',1.44)
  if(r.mode==='drop'&&!p.loading)parcel(c,detail,1.3+bob)
  else{
    if(detail){
      at(c,-4,0,-angle)
      c.font='850 13px Golos, sans-serif';c.fillStyle='#777f8d';c.textAlign='center';c.textBaseline='middle'
      c.fillText(String(r.n).padStart(3,'0'),0,0)
      c.restore()
    }
    if(r.mode==='charge'){
      box(c,-19,-17,4,34,2,'#90a097')
      box(c,-19,17-34*r.battery/100,4,34*r.battery/100,2,'#04c98a')
    }
  }
  visor(c,r,blink,detail,p.happy)
  for(const d of [-1,1])box(c,-49,d*15-4,2.8,8,1.1,r.wait||night?'#ff3a52':'#a8001e')
  c.restore()
  pennant(c,r,angle,t,fast)
  c.restore()
}
