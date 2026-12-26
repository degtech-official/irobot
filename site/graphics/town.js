import {X,Y,bridges} from '../core/map.js'

export function box(c,x,y,w,h,r,fill,line,lw=1){
  c.beginPath();c.roundRect(x,y,w,h,r)
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
}
export function dot(c,x,y,r,fill,line,lw=1){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
}
const river=y=>1040+29*Math.sin(y*.009+1.6)+10*Math.sin(y*.016+1.8)
export function town(c){
  let seed=441
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rect=(...p)=>box(c,...p), circle=(...p)=>dot(c,...p)
  const line=(x,y,u,v,col,w)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  const tree=(x,y,r=5+rnd()*5)=>{
    const shade=rnd()
    circle(x+2,y+3,r+.4,'#405b6226')
    circle(x,y,r,shade<.35?'#88bc98':shade<.7?'#79b895':'#a0c891')
    circle(x-r*.16,y-r*.21,r*.79,shade<.35?'#a1cfac':shade<.7?'#94c9a8':'#b4d79f')
    if(r>8)circle(x-2,y-3,2,'#ffffff2e')
  }
  const house=(x,y,w,h)=>{
    const lift=1.6+rnd()*2.2, roof=rnd()
    rect(x+2,y+lift+1,w+1,h,4,'#6e80931a')
    rect(x,y+lift,w,h,4,'#c1cbd2')
    rect(x,y,w,h,4,'#f8f9fa','#c8d1d8',.8)
    rect(x+2,y+2,w-4,h-4,2.4,roof<.18?'#cdd5dc':roof<.6?'#d8dee3':'#e0e4e9')
    if(w>30&&h>23&&rnd()>.18){
      const u=x+6+rnd()*(w-23),v=y+6+rnd()*(h-18)
      rect(u+1,v+2,11,7,1.3,'#b9c3cc')
      rect(u,v,11,7,1.4,'#eef1f3')
      if(w>52&&rnd()<.6)for(let j=0;j<3;j++)rect(x+w-18+j*4,y+6,3,7,1,'#bdc9d2')
    }
    if(h>55&&w>35&&rnd()>.5)rect(x+5,y+h-11,w-10,6,1,'#c7cfd6')
  }
  function park(x,y,w,h,type){
    c.save();rect(x,y,w,h,10,'#c6e4c4');c.clip();c.translate(x,y)
    rect(5,5,w-10,h-10,9,null,'#d7eed1',1.5)
    if(type==='pond'){
      const pond=new Path2D('M26 56C19 17 70 15 96 31S157 36 201 20S280 29 268 57S215 78 174 68S111 63 77 76S30 76 26 56Z')
      c.save();c.scale(w/300,h/100)
      c.lineWidth=7;c.strokeStyle='#eef1df';c.stroke(pond)
      c.fillStyle='#9dd8e3';c.fill(pond)
      for(const x of [133,170,219])rect(x,47+(x%2)*5,11,1.8,1,'#dbf6f7')
      c.restore()
      for(const [u,v] of [[.06,.22],[.1,.14],[.42,.19],[.62,.17],[.12,.84],[.53,.81],[.84,.85],[.94,.76]])tree(u*w,v*h,7)
    }else if(type==='square'){
      for(const u of [.25,.5,.75])line(u*w,0,u*w,h,'#eef2dc',5)
      line(0,h/2,w,h/2,'#eff2db',5)
      for(const v of [.25,.75])for(const u of [.12,.375,.625,.88])tree(w*u,h*v,9)
    }else if(type==='court'){
      rect(15,13,w-30,h-26,5,'#88c6a9')
      rect(21,19,w-42,h-38,1,null,'#ecf8e9',1.6)
      line(w*.5,19,w*.5,h-19,'#ecf8e9',1.6)
      circle(w*.5,h*.5,9,null,'#ecf8e9',1.5)
      for(const i of [21,w-36])rect(i,h*.32,15,h*.36,0,null,'#ecf8e9',1.6)
      for(let j=1;j<6;j++)tree(j*w/6,h-6,5)
    }else{
      line(0,0,w,h,'#eff2db',6);line(w,0,0,h,'#eff2db',6)
      circle(w/2,h/2,Math.min(w,h)*.21,'#c1dfb8','#f4f3df',6)
      if(type==='park'){
        circle(w/2,h/2,14,'#8dcfdf','#f3f5ed',3)
        circle(w/2,h/2,4,'#f3f5ed')
      }
      for(let i=0;i<w*h/450;i++){
        const a=rnd(),b=rnd()
        if(Math.abs(a-b)<.11||Math.abs(1-a-b)<.11||Math.hypot((a-.5)*w,(b-.5)*h)<Math.min(w,h)*.25)continue
        tree(a*w,b*h,5+rnd()*8)
      }
    }
    c.restore()
  }
  function block(x,y,w,h,t){
    rect(x,y+1,w,h,11,'#d4dce1')
    rect(x,y,w,h-1,11,'#ebedef','#dce2e6',1)
    if(t){park(x+3,y+3,w-6,h-7,t);return}
    const a=9+rnd()*5,b=9+rnd()*4
    x+=a;y+=b;w-=2*a;h-=2*b
    const l=w*(.28+rnd()*.23),m=h*(.34+rnd()*.1)
    switch(Math.floor(rnd()*5)){
      case 0:
        house(x,y,w,m);house(x,y+m+11,l,h-m-11);house(x+l+12,y+m+11,w-l-12,h-m-11)
        break
      case 1:
        house(x,y,l,h);house(x+l+12,y,w-l-12,m)
        rect(x+l+11,y+m+11,w-l-10,h-m-10,6,'#d3e6cf')
        for(let j=0;j<5;j++)tree(x+l+17+rnd()*(w-l-24),y+m+16+rnd()*(h-m-22))
        break
      case 2:
        house(x,y,w*.31,h);house(x+w*.42,y,w*.58,h*.55)
        house(x+w*.42,y+h*.68,w*.58,h*.32)
        break
      case 3:
        house(x,y,w*.65,h*.68);house(x+w*.74,y,w*.26,h)
        for(let j=0;j<4;j++)tree(x+9+j*w*.16,y+h*.9,6)
        break
      default:
        house(x,y,l,m);house(x+l+11,y,w-l-11,m);house(x,y+m+11,w,h-m-11)
    }
    for(let i=0;i<5;i++){
      const side=rnd(),s=rnd()
      if(s<.45)tree(x+w*side,y-7,4+rnd()*3)
      else if(s<.7)tree(x-7,y+h*side,4+rnd()*3)
      else tree(x+w*side,y+h+6,4+rnd()*3)
    }
  }
  const xs=[-426,-256,-83,...X,1500,1664,1831],ys=[-446,-316,-187,-54,...Y,753,880,1010,1140]
  rect(-600,-600,2620,2000,0,'#fdfdfc')
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
    const a=i-3,b=j-4
    if(a===5)continue
    if(a===0&&b===2||a===3&&b===3||a===2&&b===3||a===4&&b===0)continue
    const vw=a===1&&b===3||a===3&&b===0, vh=a===0&&b===1||a===3&&b===2
    const special=vh?'park':vw?'pond':a===6&&b===2||a===1&&b===0?'court':a===2&&b===2?'square':a===6&&b===0||rnd()<.055?'walk':null
    block(xs[i]+16,ys[j]+16,xs[i+(vw?2:1)]-xs[i]-32,ys[j+(vh?2:1)]-ys[j]-32,special)
    if(rnd()<.48){
      const y=ys[j]+32
      for(let k=0;k<6;k++)rect(xs[i]-12+k*4.3,y,2.2,7,.6,'#e1e6e9')
    }else{
      for(let k=0;k<6;k++)rect(xs[i]+27,ys[j]-12+k*4.3,7,2.2,.6,'#e1e6e9')
    }
  }
  rect(938,-550,210,1750,0,'#d1e7cc')
  for(let y=-480;y<1190;y+=16){
    for(const x of [948,1138])if(rnd()>.2)tree(x+rnd()*5,y,5+rnd()*6)
  }
  for(const [w,col] of [[146,'#f7f7ec'],[124,'#e5e9e3'],[118,'#b4d4d7'],[112,'#8fcfdf'],[103,'#a1dce9']]){
    c.beginPath()
    for(let y=-540;y<1250;y+=6)c.lineTo(river(y),y)
    c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  for(let j=0;j<180;j++){
    const y=rnd()*1450-330,x=river(y)+rnd()*86-43
    rect(x,y,1.6,4+rnd()*23,1,'#e2f7fa83')
  }
  for(const y of [42,355,657]){
    c.save();c.translate(river(y)-16,y);c.rotate(Math.atan((river(y-2)-river(y+2))/4))
    rect(-7,-17,16,42,7,'#6cafcb')
    rect(-8,-20,16,41,[10,10,3,3],'#ffffff')
    rect(-6,-9,12,22,3,'#8db4c5');rect(-5,-6,10,13,2,'#e8edee')
    rect(-5,15,10,3,1,'#eb8b6a');c.restore()
  }
  for(const j of bridges){
    const y=Y[j]
    rect(938,y-16,210,40,4,'#56778840')
    rect(938,y-20,210,40,2,'#bcc9d0')
    rect(928,y-15,230,30,0,'#fff')
    for(let k=0;k<13;k++)for(const d of [-19,16])rect(940+k*16,y+d,10,3,1,'#e8edef')
  }
}
