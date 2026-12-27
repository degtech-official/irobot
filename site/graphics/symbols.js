import {box,dot,poly,seg,gradient,TAU,label,at} from './paint.js'

export const ink='#161921',red='#f21432',gold='#ffd333',white='#fff',green='#008960',violet='#7641ed'
const bolt=new Path2D('M2 -15L-11 0Q-13 3 -9 3H-2L-5 13Q-5 16 -2 14L11 -2Q13 -5 9 -5H2L5 -14Q5 -17 2 -15')
const door=new Path2D('M-11 -1L0 -11 11 -1 9 1 9 9 3 9 3 2 -3 2 -3 9 -9 9 -9 1Z')
const loaf=new Path2D('M-14 3C-14 -4 -9 -6 -5 -4Q0 -8 5 -4C9 -6 14 -4 14 3L13 8Q0 11 -13 8Z')
const bowl=new Path2D('M-14 -2H14Q12 11 0 11Q-12 11 -14 -2Z')
const slice=new Path2D('M-13 -6Q0 -15 13 -6L1 12Q0 14 -1 12Z')
const bun=new Path2D('M-13 -3C-13 -15 13 -15 13 -3Z')
const star=new Path2D('M0 -9 2.8 -3 9 -2.7 4 2 5.3 8 0 5 -5.3 8 -4 2 -9 -2.7 -2.8 -3Z')
const croissant=new Path2D('M-14 8Q-15 -1 -11 -3L-6 2Q-8 8 -14 8ZM-11 -5Q-10 -9 -5 -9L-3 1 -5 2ZM-3 -10Q0 -12 3 -10L1.8 1H-1.8ZM5 -9Q10 -9 11 -5L5 2 3 1ZM6 2 11 -3Q15 -1 14 8Q8 8 6 2Z')
const shade='#30354b46'
function store(c,j){
  c.fillStyle=white
  switch(j){
    case 0:c.fill(croissant);break
    case 1:
      c.fill(slice)
      for(const [x,y] of [[-5,-3],[4,-4],[0,3]])dot(c,x,y,2,'#ee5911')
      c.beginPath();c.arc(0,12,25,-2.14,-1);c.lineWidth=3.1;c.strokeStyle=white;c.stroke()
      break
    case 2:
      dot(c,-6,-2,5,null,white,2.4);dot(c,-2,-2,5,null,white,2.4)
      seg(c,1,-1,8,-12,white,2.4);seg(c,5,-1,13,-8,white,2.4)
      c.fillStyle=white;c.fill(bowl);seg(c,-4,11,4,11,white,2.5)
      break
    case 3:
      dot(c,8,1,5,null,white,3)
      box(c,-11,-4,18,13,[1,1,6,6],white)
      seg(c,-10,11,8,11,white,2)
      for(let x=-6;x<=3;x+=5)seg(c,x,-8,x+1,-12,white,2.6)
      break
    case 4:
      c.fill(loaf);dot(c,1,-8,3.8,white);seg(c,2,-11,5,-14,white,1.8)
      seg(c,-12,3,12,3,'#ec5615',2.4)
      break
    case 5:
      c.fill(bun)
      box(c,-13,4,26,6,[1,1,6,6],white)
      seg(c,-13,.5,13,.5,white,3)
      for(const x of [-5,0,5])dot(c,x,x===0?-8:-6,1.1,'#ed5c11')
  }
}
function foot(c,col,r){
  dot(c,0,31,7,shade);dot(c,0,30,4,col,white,1.8)
  poly(c,[-11,r-5,0,31,11,r-5],white,white,3)
  poly(c,[-9,r-5,0,29,9,r-5],col)
}
function counter(c,n,base){
  dot(c,20,-18,11.8,base?ink:red,white,2.4);label(c,n,20,-18,white,14,850)
}
export function station(c,type,index,count,ready){
  const base=type==='base',r=base?24:21,col=base?'#4c1dbf':'#c44108',a=base?'#ac81ff':'#ffaf31',b=base?'#622de2':'#fb5107'
  box(c,-r-3,-r+1,r*2+7,r*2+7,17,shade)
  foot(c,col,r)
  box(c,-r,-r,r*2,r*2+1,14,col,white,3.6)
  box(c,1-r,-r+1,r*2-2,r*2-3,13,gradient(c,0,-r,0,r-1,a,b))
  box(c,3-r,2-r,r*2-6,r-4,[12,12,6,6],'#ffffff13')
  if(base){
    at(c,0,-3);c.fillStyle='#5424cb';c.fill(bolt)
    c.translate(0,-2);c.fillStyle=white;c.fill(bolt);c.restore()
    for(let i=0;i<4;i++)dot(c,(i-1.5)*7,14,2.5,i<ready?'#79ffdf':i<count?white:'#4323a1')
  }else store(c,index)
  if(count||base)counter(c,count,base)
}
export function home(c,fraction,starred,boost,alert,sec,queue){
  const col=boost?'#15e3aa':gold,edge=boost?'#008561':'#e79c05'
  dot(c,1,3,23,shade)
  foot(c,edge,20)
  dot(c,0,0,22,white)
  dot(c,0,0,18,gradient(c,0,-15,3,17,boost?'#a1ffe6':'#fff79a',col),'#e3e5e9',3.6)
  c.beginPath();c.arc(0,0,18.3,-Math.PI/2,TAU*fraction-Math.PI/2)
  c.strokeStyle=alert?red:boost?green:ink;c.lineWidth=3.5;c.stroke()
  c.fillStyle=ink
  if(boost){c.save();c.scale(.7,.7);c.fill(bolt);c.restore()}
  else c.fill(door)
  if(starred||queue){
    at(c,16,-16)
    dot(c,0,0,11.3,starred?ink:'#fc6312',white,2)
    if(starred){c.fillStyle=gold;c.fill(star)}
    else for(const i of [-5,0,5])dot(c,i,0,1.65,white)
    c.restore()
  }
  if(alert){
    box(c,-16,10,32,18,8,red,white,1.55)
    label(c,sec+'с',0,19,white,12,850)
  }
}
export function plus(c,hot){
  dot(c,0,3,22,shade)
  dot(c,0,0,21,hot?violet:white,white,4)
  dot(c,0,0,20,null,violet,2.5)
  seg(c,-8,0,8,0,hot?white:violet,4)
  seg(c,0,-8,0,8,hot?white:violet,4)
}
export function rover(c,r,angle,t,fast){
  const flag=Math.sin(t*21+r.n)*(fast?2:1),loaded=r.mode==='drop'
  dot(c,1.5,4,16.3,'#16172e4f')
  at(c,0,0,angle)
  if(fast&&!r.wait){
    for(let i=-1;i<=1;i++){
      const d=(t*86+20*i+99)%24
      seg(c,-12-d*.7,i*8,-23-d*.7,i*8,r.boost?'#00ffbb':white,2)
    }
  }
  if(r.wait)c.rotate(Math.sin(t*16)*.16)
  for(const x of [-11,0,11])for(const y of [-12,12]){
    box(c,x-4.9,y-3.5,9.8,7,2.6,ink,'#080c12',.8)
    seg(c,x-3,y,x+2,y,'#555863',1.2)
  }
  box(c,-17,-12.1,35,24.2,8,gradient(c,0,-13,0,14,white,'#bdc1cc'),ink,1.8)
  box(c,-16,-11,27,19,6,white)
  box(c,-13,-11.4,5.6,22.8,1.6,red)
  box(c,6,-11.4,11,22.8,[3,7,7,3],ink)
  for(const y of [-4,4])box(c,10,y-2.1,3.6,4.2,1.65,r.wait?'#ff5368':r.boost?'#00ffc1':white)
  seg(c,8,-8,8,7,'#6f74814f',1)
  if(loaded){
    box(c,-10,-9,16,19,2.5,'#006c51',ink,.85)
    box(c,-10,-9,16,16,2.5,gradient(c,0,-10,0,9,'#35ea9c','#00aa74'))
    box(c,-4,-9,4,18,.4,'#b4ffd8')
  }else{
    box(c,-6.5,-8,10,16,3,null,'#c7c9d0',1)
    seg(c,-4,0,-1,0,'#e0e1e6',2)
  }
  c.restore()
  const x=-12*Math.cos(angle)+5*Math.sin(angle),y=-12*Math.sin(angle)-5*Math.cos(angle)
  seg(c,x,y,x-1,y-12,ink,1.5)
  poly(c,[x-1,y-20,x-15,y-16+flag,x-1,y-12],red,white,1)
  poly(c,[x-1,y-20,x-15,y-16+flag,x-1,y-12],red)
}
export function warning(c,t){
  const y=-36+Math.sin(t*8)*3
  poly(c,[-6,y+11,0,y+20,6,y+11],white,white,1.7)
  dot(c,0,y,15,red,white,2.6)
  label(c,'!',0,y+1,white,21,900)
}
export function tag(c,x,y,str,col=ink,bg=white,size=12){
  c.font='770 '+size+'px Golos, sans-serif'
  const w=Math.ceil(c.measureText(str).width/2)+size*.72,h=size*.89
  box(c,x-w-1,y-h+1,2*w+2,2*h+3,h,shade)
  box(c,x-w,y-h,2*w,2*h,h,bg)
  label(c,str,x,y,col,size,770)
}
