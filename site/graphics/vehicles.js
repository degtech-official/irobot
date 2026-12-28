import {box,at,dot,seg,poly,gradient,surface,clamp,TAU} from './paint.js'
import {axis,slab,level,sweep} from './projection.js'

const seal='#202c38',rim='#e5e9e9',glass='#364c60'
export const rotation=(car,y,r)=>((car.travel??0)-y*(car.yaw??0))/r
function wheel(c,car,a,x,y,r){
  const u=Math.abs(a.y)
  if(u<.045)return
  at(c,x+r*a.x,y+r*a.y)
  c.transform(1,0,-a.x,-a.y,0,0)
  dot(c,0,0,r,'#1c2430')
  dot(c,0,0,r*.64,'#94a0a9','#333940',r*.099)
  dot(c,0,0,r*.48,'#4e5964')
  const angle=rotation(car,y,r),roll=(car.roll??0)/r
  const gap=TAU/(car.bus?8:5)
  if(roll<gap*.5){
    c.save()
    c.globalAlpha*=clamp(2-4*roll/gap,0,1)
    c.rotate(angle)
    c.beginPath()
    for(let i=0;i<TAU-.001;i+=gap){
      c.moveTo(0,0);c.lineTo(r*.53*Math.cos(i),r*.53*Math.sin(i))
    }
    c.strokeStyle='#cbd4da';c.lineWidth=r*.11;c.stroke()
    c.restore()
  }
  const arc=clamp(roll*.44,.2,Math.PI)
  c.beginPath();c.arc(0,0,r*.555,angle-arc/2,angle+arc/2)
  c.lineWidth=r*.077;c.strokeStyle='#eef4f7'
  c.save();c.globalAlpha*=Math.min(1,.26/arc);c.stroke();c.restore()
  dot(c,0,0,r*.21,'#c7cfd5')
  c.restore()
}
function lamp(c,a,side,rear,lit){
  const u=rear?-1:1,x=u*2.18,y=.55*side
  const body=rear?lit?'#fb3542':'#b6373a':lit?'#fff5a9':'#f6f7ed'
  const face=rear?lit?'#ff5362':'#e34045':'#fffdea'
  at(c,x,y)
  c.scale(u,side)
  if(u*a.front>.025){
    const dx=-u*a.x*.176,dy=-side*a.y*.176
    poly(c,[-.06,-.154,.025,-.154,.025+dx,-.154+dy,dx,.113+dy,-.02,.148,-.08,.145],body)
  }
  box(c,-.149,-.155,.162,.302,[.046,.026,.076,.057],body)
  seg(c,-.031,-.108,-.05,.113,face,.041)
  c.restore()
}
function sedan(c,car,a,night,detail){
  const {color}=car
  const rear=car.wagon?-1.4:-1.04,roof=car.wagon?1.58:1.45
  const z=.89,h=.894
  slab(c,a,-2.16,-.86,4.32,1.72,.24,.14,.16,'#222933','#36424f')
  slab(c,a,-2.22,-h,4.44,2*h,.33,.24,z-.24,color,color,'#23344140',.031)
  if(detail){
    const d=Math.sign(a.side)
    if(Math.abs(a.y)>.054){
      c.save()
      c.transform(1,0,a.x,a.y,0,h*d)
      box(c,-1.95,.26,3.9,.63,.03,gradient(c,0,.24,.03,z,'#0e203755','#34435608'))
      seg(c,-1.05,.34,1.08,.34,seal,.046)
      for(const x of [-1.22,-.19,.97])seg(c,x,.42,x,z,'#0a1e3426',.018)
      for(const x of [-1.05,.03])seg(c,x,.786,x+.12,.786,'#384657aa',.032)
      c.restore()
      wheel(c,car,a,-1.412,h*d,.315);wheel(c,car,a,1.407,h*d,.315)
    }
    if(Math.abs(a.x)>.05){
      const front=a.front>0
      c.save();c.transform(0,1,a.x,a.y,front?2.216:-2.216,0)
      box(c,-.68,.28,1.36,.51,.054,'#121d3220')
      if(front)box(c,-.49,.31,.98,.249,.077,seal)
      box(c,-.238,.41,.476,.108,.015,rim)
      c.restore()
    }
  }
  level(c,a,z)
  box(c,-2.197,-.873,4.394,1.746,.28,gradient(c,-.52,-.88,.41,.91,'#ffffff3d','#151b330b'))
  seg(c,2.127,-.452,2.127,.452,'#15283d9e',.05)
  for(const d of [-1,1]){
    seg(c,1.31,d*.672,2.017,d*.454,d<0?'#ffffff69':'#14263726',.027)
    lamp(c,a,d,false,night)
    lamp(c,a,d,true,night||car.v<5)
    box(c,.792,d*.944-.108,.203,.216,.062,seal)
    box(c,.832,d*.957-.091,.17,.182,.062,color)
  }
  box(c,-1.721,-.807,3.067,1.614,.216,seal)
  const dx=a.x*(roof-z),dy=a.y*(roof-z)
  const back=rear+dx,front=.569+dx,edge=.649,top=dy-edge,bottom=dy+edge
  const reflection=gradient(c,.76,-.697,1.22,.72,'#527087','#263646')
  reflection.addColorStop(.4,'#385169')
  for(const d of [-1,1]){
    if(d*dy>.125)continue
    const v=dy+d*edge,h=d*.797
    poly(c,[back,v,front,v,1.28,h,-1.656,h],glass,color,.059)
    seg(c,-.221+dx,v,-.24,h,seal,.066)
    if(car.wagon)seg(c,rear+.336+dx,v,-1.113,h,seal,.041)
    seg(c,-1.031,h,1.093,h,'#ffffff4d',.02)
  }
  poly(c,[-1.661,-.729,back,top,back,bottom,-1.661,.729],glass,color,.056)
  if(detail)for(let i=-1.52;i<rear-.046;i+=.117)seg(c,i,-.569,i,.569,'#e1bd992d',.017)
  poly(c,[front,top,1.283,-.741,1.319,-.45,1.319,.45,1.283,.741,front,bottom],reflection,color,.053)
  if(detail){
    poly(c,[front,-.47+dy,1.302,-.23,1.303,.092,front,-.213+dy],'#ebf9ff24')
    seg(c,1.231,-.638,1.245,.637,seal,.052)
  }
  if(car.snow){
    box(c,1.37,-.69,.67,1.38,.16,'#eff7ffce')
    seg(c,1.235,-.59,1.235,.58,'#fcffff',.127)
  }
  c.translate(dx,dy)
  box(c,rear,-edge,.569-rear,edge*2,.124,color,'#ffffff48',.027)
  box(c,rear+.01,-.67,.549-rear,1.34,.116,gradient(c,rear,-.67,.56,.67,'#ffffff35','#20273e16'))
  if(detail){
    for(const s of [-1,1])seg(c,rear+.148,.571*s,.43,.571*s,s<0?'#ffffff76':'#12263230',.027)
    if(car.wagon)box(c,-.477,-.472,.766,.944,.112,glass,seal,.036)
  }
  if(car.snow)box(c,rear+.047,-.64,.467-rear,1.27,.164,gradient(c,0,-.66,.25,.58,'#fff','#e1eef6'))
  c.restore()
}
function bus(c,car,a,night,detail){
  const z=3.08
  slab(c,a,-5.78,-1.26,11.56,2.52,.23,.245,2.835,car.color,car.color)
  if(Math.abs(a.y)>.03){
    const d=Math.sign(a.side),y=1.255*d
    c.save();c.transform(1,0,a.x,a.y,0,y)
    box(c,-5.58,.96,11.16,1.836,.08,seal)
    for(let i=0;i<8;i++){
      const x=-5.49+i*1.377
      box(c,x,1.04,1.286,1.619,.068,night?'#9c8b73':glass)
      seg(c,x+.08,1.88,x+.52,2.544,'#e1f4ff20',.202)
      seg(c,x,2.342,x+1.24,2.342,seal,.054)
      if((i===0||i===4||i===7)&&d===1){
        box(c,x,.322,1.29,2.38,.04,seal)
        for(let j=0;j<2;j++)box(c,x+.062+.624*j,.53,.537,2.036,.022,glass)
      }
    }
    seg(c,-5.46,.33,5.334,.33,'#1939466a',.074)
    c.restore()
    wheel(c,car,a,-3.228,y,.5);wheel(c,car,a,3.407,y,.5)
  }
  if(Math.abs(a.x)>.04){
    const front=a.front>0
    c.save();c.transform(0,1,a.x,a.y,front?5.768:-5.768,0)
    box(c,-1.071,.91,2.142,1.861,.139,seal)
    box(c,-.985,1.045,1.97,1.345,.059,glass)
    box(c,-.58,2.5,1.16,.114,.048,'#fecd7a')
    box(c,-.32,.42,.64,.174,.017,rim)
    for(const s of [-1,1])box(c,s*.91-.148,.574,.296,.147,.037,front?'#fffbd9':'#ca4247')
    c.restore()
  }
  level(c,a,z)
  box(c,-5.626,-1.175,11.252,2.35,.166,'#e8eded')
  for(const x of [-4.25,3.63]){
    box(c,x-.5,-.572,1.075,1.241,.097,'#a4b3b8')
    box(c,x-.555,-.637,1.082,1.206,.102,'#cbd7dc','#eff6f5',.044)
  }
  box(c,-1.858,-.727,3.975,1.578,.159,'#92a2a8')
  box(c,-1.964,-.83,3.975,1.578,.154,'#f9f8ed','#ccd5d5',.047)
  if(detail){
    for(let j=0;j<9;j++)seg(c,j*.104-1.742,-.534,j*.104-1.742,.47,'#afbec1',.064)
    for(const x of [-.226,.587,1.416]){
      dot(c,x,0,.346,'#bdc9cb')
      dot(c,x,0,.178,'#ecf0ec')
    }
  }
  c.restore()
}
function chassis(c,car,a,w,h){
  const z=car.bus?3.08:.89
  c.beginPath()
  sweep(c,-w,-h,2*w,2*h,car.bus?.24:.33,z*a.sx,z*a.sy)
  if(!car.bus){
    const dx=car.wagon?.69:.56
    sweep(c,-1.62+z*a.sx,-.74+z*a.sy,2.85,1.48,.21,dx*a.sx,dx*a.sy)
  }
  c.fillStyle='#192e4344';c.fill()
  if(!a.x&&!a.y)return
  const rear=car.bus?-3.228:-1.412,front=car.bus?3.407:1.407
  const r=car.bus?.5:.315,b=car.bus?.31:.198
  const t=Math.atan(a.x),mid=r*Math.hypot(1,a.x)
  c.fillStyle='#1c2430'
  for(const x of [rear,front])for(const y of [-h,h-b]){
    if(Math.abs(a.y)<.001){
      c.fillRect(x+r*a.x-mid,y,mid*2,b)
      continue
    }
    c.beginPath()
    for(let i=0;i<2;i++){
      const v=y+(i===(a.y>0?0:1)?b:0)
      c.save()
      c.transform(1,0,a.x,a.y,x+r*a.x,v+r*a.y)
      c.arc(0,0,r,t+i*Math.PI,t+(i+1)*Math.PI)
      c.restore()
    }
    c.closePath();c.fill()
  }
}
export function vehicle(c,car,night,dir,k,lens){
  const angle=car.angle+(dir<0?Math.PI:0)
  at(c,car.x,car.y,angle)
  const w=car.bus?5.8:2.22,h=car.bus?1.27:.897
  if(k<1.7){
    box(c,-w,-h,2*w,2*h,h*.4,night?'#ffebc5':car.bus?'#5e939e':'#f9faf7c2')
    c.restore();return
  }
  const a=axis(angle+lens.turn,lens.slope),s=car.bus?1.08:.52
  if(k<15){
    box(c,-w+s*(.7*a.side+a.front),-h+s*(a.side-.7*a.front),2*w,2*h,.34,'#13283d33')
    box(c,-w,-h,2*w,2*h,.316,car.color)
    if(car.bus){
      box(c,-5.62,-1.15,11.24,2.3,.17,'#e8eded')
      for(const x of [-4.25,3.63])box(c,x-.55,-.61,1.1,1.22,.11,'#adb9bd')
      box(c,-1.94,-.81,3.96,1.57,.14,'#fdfbef')
    }else{
      const rear=car.wagon?-1.4:-1.04
      box(c,-1.7,-.806,3.03,1.612,.22,seal)
      box(c,rear,-.65,.57-rear,1.3,.16,car.snow?'#f5faff':car.color)
      if(k>5){
        poly(c,[.57,-.63,1.28,-.73,1.28,.73,.57,.63],'#40566a')
        poly(c,[-1.655,-.727,rear,-.63,rear,.63,-1.655,.727],glass)
        box(c,rear+.047,-.64,.44-rear,.084,.032,'#ffffff58')
        box(c,.941,-.71,.067,1.42,.03,'#ffffff27')
        for(const y of [-.54,.54]){
          box(c,2.035,y-.171,.135,.342,.04,night?'#fff5b4':'#fafafa')
          box(c,-2.163,y-.171,.135,.342,.04,night||car.v<5?'#ff3e36':'#ac3633')
        }
        if(car.wagon)box(c,-1.119,-.485,.697,.97,.094,glass)
      }
    }
  }else{
    chassis(c,car,a,w,h)
    if(car.bus)bus(c,car,a,night,k>16)
    else sedan(c,car,a,night,k>16)
  }
  c.restore()
}
let cone
function lightCone(){
  const pic=surface(360,144),c=pic.getContext('2d')
  for(let i=0;i<360;i++){
    const t=i/360,r=8+t*64
    const light=c.createLinearGradient(0,72-r,0,72+r)
    light.addColorStop(0,'#ffecb200')
    light.addColorStop(.31,'#ffecb248')
    light.addColorStop(.5,'#fff4c4a8')
    light.addColorStop(.69,'#ffecb248')
    light.addColorStop(1,'#ffecb200')
    c.fillStyle=light;c.globalAlpha=(1-t)**1.56
    c.fillRect(i,0,1,144)
  }
  return pic
}
function glint(c,x,y,red,wet,a){
  at(c,x,y,-Math.atan2(a.front,a.side))
  const glow=c.createRadialGradient(0,0,0,0,0,.49)
  const hue=red?'#ff3e37':'#fffad1'
  glow.addColorStop(0,hue+'b4')
  glow.addColorStop(.35,hue+'46')
  glow.addColorStop(1,hue+'00')
  dot(c,0,0,.49,glow)
  if(wet){
    c.translate(0,.79)
    c.scale(.72,2.4)
    c.globalAlpha*=.47
    dot(c,0,0,.49,glow)
  }
  c.restore()
}
export function headlights(c,cars,k,brightness,lens,rain){
  c.save()
  for(const car of cars){
    const w=car.bus?5.77:2.135,h=car.bus?.91:.55,z=car.bus?.65:.89
    const angle=car.angle+(car.dir<0?Math.PI:0)
    const a=axis(angle+lens.turn,lens.slope)
    c.globalAlpha=car.alpha*brightness
    at(c,car.x,car.y,angle)
    if(k<1.7)seg(c,w,-.52,w,.52,'#fff8e0',1.72)
    else{
      cone??=lightCone()
      for(const d of [-1,1]){
        const v=d*h
        const x=w+a.x*z,y=v+a.y*z
        const reach=car.bus&&a.front<0?w+a.x*3.1:x
        c.drawImage(cone,reach,y-2.36,13,4.72)
        if(k>6){
          if(!car.bus||a.front>0)glint(c,x,y,false,rain&&a.front>.21,a)
          if(!car.bus||a.front<0)glint(c,x-2*w,y,true,rain&&a.front<-.21,a)
        }
        if(!car.bus||a.front>0)seg(c,x,y-.111,x,y+.111,'#fffad1',.106)
        if(!car.bus||a.front<0)seg(c,x-2*w,y-.111,x-2*w,y+.111,car.v<5?'#ff3335':'#ff6551',.103)
      }
    }
    c.restore()
  }
  c.restore()
}
