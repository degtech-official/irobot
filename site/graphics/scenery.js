import {month} from '../core/seasons.js'
import {at,dot,seg,poly,rng,TAU,surface,gradient} from './paint.js'

const base={
  ground:'#e3e7df',school:'#eae6dc',grass:'#d3e1ce',park:'#c7ddc9',wood:'#bcd6c1',
  water:['#97d1d6','#78b8cf'],parking:'#d1d6d6',stone:'#edebe5',walk:'#edece6',
  crowns:['#9cbea2','#a6c59e','#91baa4','#a9c8a9','#a3c098'],
  road:['#d2d8d6','#b7c1c6','#a5b1bc'],close:['#c7cdce','#afb9c0','#a2aeb9']
}
const winter={...base,snow:true,
  ground:'#dbe6ef',school:'#d5deed',grass:'#cfdee9',park:'#c6dae7',wood:'#b7d1df',
  water:['#b8e3ee','#8ec4de'],parking:'#bdcdda',stone:'#e6edf2',walk:'#e0e8ee',
  road:['#c1d0dd','#9eafc0','#8c9fb4'],close:['#bccbd7','#9aaec0','#8a9cae'],
  roofs:['#f7fafb','#f2f7fc','#fcfdff','#ebf2f9']
}
const palettes={
  city:base,winter,holiday:{...winter,holiday:true},
  dry:{...base,palms:true,ground:'#eee3cd',school:'#e6d9bf',grass:'#dbdfa9',park:'#c6d8a1',wood:'#b1cc96',
    stone:'#f4ecdf',walk:'#f7f1e5',water:['#75d9df','#31a5c4'],crowns:['#89b796','#94b976','#78aa8a','#a6bb71','#7ead83']},
  tropical:{...base,palms:true,ground:'#e5e9d7',grass:'#bedead',park:'#a8d7a1',wood:'#97cc94',
    crowns:['#79b98c','#74b789','#67ad89','#97bf79','#79b672'],water:['#71d4cc','#4eb4c7']},
  summer:{...base,ground:'#e6ebdb',grass:'#d6e8be',park:'#c7e1ad',wood:'#b0d49e',
    crowns:['#88b78a','#98c885','#7cb692','#acc989','#88bd76'],water:['#89d4cf','#62b8c6']},
  autumn:{...base,fall:true,ground:'#e8e2d7',school:'#ede3d9',grass:'#e4d7b6',park:'#dbc89d',wood:'#d8ba91',
    stone:'#eee6db',walk:'#eae4dd',water:['#9ac7ce','#79acbb'],crowns:['#dea14e','#edc55b','#cf7756','#d78840','#a3ac70']},
  spring:{...base,bloom:true,ground:'#e2eae1',grass:'#cfe8cb',park:'#b8dfc7',wood:'#abd7c3',
    crowns:['#92bf91','#e8a7b9','#aed38e','#f2c5bd','#85c5a5'],water:['#acdae5','#82bbd7']}
}
palettes.coast={...palettes.summer,palms:true}
for(const key of ['coast','dry','tropical','summer','city','autumn','spring'])palettes[key+'-lights']={...palettes[key],holiday:true}
export function scenery(mode,day,area){
  const m=month(mode,day,area)
  const key=m?.style??m?.season??'city'
  return m?.holiday?(key==='winter'?'holiday':key+'-lights'):key
}
export const palette=key=>palettes[key]??base

const pine=[]
function bough(n){
  if(pine[n])return pine[n]
  const p=new Path2D(),rand=rng(43908+n),count=13+n%4
  for(let i=0;i<count;i++){
    const a=TAU*(i/count+n*.035),u=Math.cos(a),v=Math.sin(a),s=.84+rand()*.16
    p.lineTo(.66*u+.13*v,.66*v-.13*u)
    p.quadraticCurveTo(s*u+.04*v,s*v-.04*u,s*u,s*v)
    p.quadraticCurveTo(s*u-.028*v,s*v+.028*u,.69*u-.14*v,.69*v+.14*u)
  }
  p.closePath()
  return pine[n]=p
}
export function star(c,x,y,r){
  const path=[]
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.48:r
    path.push(x+Math.cos(a)*d,y+Math.sin(a)*d)
  }
  poly(c,path,'#ffd44b','#fff7cc',r*.12)
}
const lamps=['#fff5b4','#ed364e','#ffca49','#68dcde','#fcfff0']
export function garland(c,x,y,length,step,scale=1){
  const count=Math.max(2,Math.round(length/step))
  c.beginPath()
  const wave=j=>y-.18*scale*Math.sin(Math.PI*(j%8)/8)
  for(let j=0;j<=count;j++)c.lineTo(x+length*j/count,wave(j))
  c.strokeStyle='#285050';c.lineWidth=.035*scale;c.stroke()
  for(let j=0;j<=count;j++){
    const u=x+length*j/count,v=wave(j),col=lamps[j%5]
    dot(c,u,v,.17*scale,col+'34');dot(c,u,v,.081*scale,col,'#50373755',.01*scale)
  }
}

function bare(c,x,y,r,i,detail,lens){
  if(!detail){
    dot(c,x,y,r*.89,'#a4bfce')
    dot(c,x-r*.07,y-r*.18,r*.8,'#eaf6ff')
    return
  }
  const drift=detail>2?lens.slope:0
  at(c,x,y,-lens.turn)
  c.scale(r,r)
  seg(c,0,0,.03,-drift*.85,'#776e68',.094)
  for(let j=0;j<7;j++){
    const a=TAU*j/7+i*2,u=Math.cos(a),v=Math.sin(a),y0=-drift*(.49+j*.064)
    const b=u*.53,d=v*.53+y0-.31*drift
    seg(c,0,y0,b,d,'#706864',.052)
    seg(c,-.01,y0-.012,b-.01,d-.012,'#f5fcff',.03)
    for(const s of [-1,1]){
      const ax=.84*u-s*.19*v,ay=.84*v+s*.19*u+y0-.44*drift
      seg(c,b,d,ax,ay,'#737778',.029)
      seg(c,b,d-.01,ax,ay-.021,'#f6fcff',.021)
      if(detail>1)dot(c,ax,ay-.02,.055,'#fff')
    }
  }
  c.restore()
}
export function evergreen(c,x,y,r,i,detail,lens,holiday){
  if(i%4===0||i%4===3&&i%3){bare(c,x,y,r,i,detail,lens);return}
  const lit=holiday&&i%4===1
  const side=detail>2?lens.slope:0
  at(c,x,y,-(lens?.turn||0));c.scale(r,r)
  if(side)seg(c,0,0,0,-.8*side,'#6a5441',.135)
  const steps=detail?5:2
  for(let j=0;j<steps;j++){
    const t=j/steps,size=.88*(1-t*.9),lift=(.39+t*1.77)*side
    at(c,0,-lift)
    c.scale(size,size)
    const p=bough((i+2*j)%30)
    c.fillStyle=detail>1?gradient(c,-.31,-.85,.13,.86,'#327566','#194951'):j%2?'#4a837f':'#487674';c.fill(p)
    c.save()
    c.translate(-.052,-.066);c.scale(.925,.88)
    c.fillStyle=lit?(detail>1?gradient(c,-.58,-.8,.26,.81,'#e1f3eb','#448476'):'#75ac99'):
      (detail>1?gradient(c,-.52,-.72,.58,.68,'#ffffff','#b0d1e1'):j<2?'#c5dce7':'#eff8fe')
    c.fill(p)
    c.restore()
    if(lit){
      const n=detail?8:4
      if(detail>1){
        c.beginPath();c.arc(0,0,.72,0,TAU)
        c.strokeStyle='#ffdc8aab';c.lineWidth=.016;c.stroke()
      }
      for(let b=0;b<n;b++){
        const a=TAU*(b+.37*j)/n
        const u=.72*Math.cos(a),v=.72*Math.sin(a)
        const color=lamps[(i+b+j)%5]
        const radius=detail>1?.045/size:detail?.104:.19
        if(detail>1)dot(c,u,v,radius*1.8,color+'38')
        dot(c,u,v,radius,color)
        if(detail>1)dot(c,u-radius*.29,v-radius*.27,radius*.37,'#fff')
      }
    }
    c.restore()
  }
  const h=-side*1.94
  if(lit){
    if(detail>1){c.translate(0,h);c.scale(1,1/lens.cos);star(c,0,0,.148)}
    else star(c,0,h,detail?.17:.33)
  }else dot(c,-.035,h-.03,.103,'#f4fcff')
  c.restore()
}

const surfaceMarks=new Map()
export function scatter(c,scene,style){
  let print=surfaceMarks.get(style)
  if(!print){
    const pic=surface(576,576),q=pic.getContext('2d'),rand=rng(2188)
    for(let i=0;i<(style.snow?67:26);i++){
      const x=rand()*576,y=rand()*576,a=rand()*TAU
      at(q,x,y,a)
      if(style.snow){
        dot(q,0,0,rand()*3+1,i%3?'#ffffffb0':'#6f92ac3c')
        if(i%7===0)seg(q,-1,1,7,0,'#ffffff8e',2)
      }else{
        const col=style.fall?['#c07535','#ecd25e','#b45736'][i%3]:['#fff2e7','#f7a4b9','#fff'][i%3]
        q.globalAlpha=.58
        q.beginPath();q.ellipse(0,0,style.fall?7:4,3,0,0,TAU);q.fillStyle=col;q.fill()
        if(style.fall)seg(q,-9,0,3,-.4,'#814c36',.85)
      }
      q.restore()
    }
    print=c.createPattern(pic,'repeat')
    print.setTransform(new DOMMatrix().scale(.008))
    surfaceMarks.set(style,print)
  }
  const {x,y,w,h}=scene.rect
  c.fillStyle=print;c.fillRect(x-1,y-1,w+2,h+2)
}

const palms=[]
function fronds(i){
  const pic=surface(224,224),b=pic.getContext('2d')
  b.translate(112,112);b.scale(107,107)
  const rand=rng(3891+i),n=11+i%4
  b.lineCap='round'
  for(let j=0;j<n;j++){
    const color=['#458765','#629c5f','#3c8767','#89b963'][j%4]
    const len=(.82+rand()*.16)*(j>=8?.68:1)
    b.rotate(2.4+rand()*.21)
    for(const side of [-1,1])for(let f=0;f<=16;f++){
      const u=f/16,v=.158*Math.sin(Math.PI*(u*.89+.04))*(.8+rand()*.27)
      seg(b,(.07+u*.88)*len,.008,(u*.87+.08+v*.54)*len,side*v*len,side>0?color:'#317e5b',.033)
    }
    seg(b,0,0,len,0,'#bed27b',.014)
  }
  dot(b,0,0,.066,'#77aa54')
  return pic
}
export function palm(c,x,y,r,i,detail,lens){
  if(detail<2){
    at(c,x,y,i)
    for(let n=0;n<6;n++){
      c.rotate(2.39)
      seg(c,0,0,r*.86,0,n%2?'#70a875':'#619c74',r*.32)
    }
    c.restore()
    return
  }
  at(c,x,y,-lens.turn)
  const rise=(r*1.14+1.6)*lens.slope,d=r*(i%2?.13:-.09)
  if(rise>.04){
    const u=d/rise
    seg(c,0,0,d,-rise,'#86634b',.29)
    seg(c,-.058,0,d-.058,-rise,'#ac865d',.118)
    for(let j=.1;j<rise;j+=.18)seg(c,j*u-.127,-j,j*u+.118,-j-.044,'#47342f75',.026)
  }
  c.translate(d,-rise)
  c.rotate(i)
  const pic=palms[i%5]??=fronds(i%5)
  c.drawImage(pic,-r,-r,r*2,r*2)
  c.restore()
}
