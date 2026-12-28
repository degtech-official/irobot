import {box,at,dot,seg,poly,gradient} from './paint.js'
import {axis,slab,level} from './projection.js'

const seal='#202c38',rim='#e5e9e9',glass='#364c60'
function wheel(c,a,x,y,r){
  const u=Math.abs(a.y)
  if(u<.045)return
  at(c,x+r*a.x,y+r*a.y)
  c.transform(1,0,-a.x,-a.y,0,0)
  dot(c,0,0,r*1.058,'#1c2430')
  dot(c,0,0,r*.64,'#94a0a9','#333940',r*.099)
  dot(c,0,0,r*.44,'#4e5964')
  dot(c,0,0,r*.21,'#c7cfd5')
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
      wheel(c,a,-1.412,h*d,.315);wheel(c,a,1.407,h*d,.315)
    }
    if(Math.abs(a.x)>.05){
      const front=a.front>0
      c.save();c.transform(0,1,a.x,a.y,front?2.216:-2.216,0)
      box(c,-.68,.28,1.36,.51,.054,'#121d3220')
      if(front)box(c,-.49,.31,.98,.249,.077,seal)
      box(c,-.238,.41,.476,.108,.015,rim)
      for(const s of [-1,1])box(c,s*.561-.155,.72,.31,.17,.037,front?'#fff8df':night||car.v<5?'#ff4449':'#b83841')
      c.restore()
    }
  }
  level(c,a,z)
  box(c,-2.197,-.873,4.394,1.746,.28,gradient(c,-.52,-.88,.41,.91,'#ffffff3d','#151b330b'))
  seg(c,2.127,-.452,2.127,.452,'#15283d9e',.05)
  for(const d of [-1,1]){
    seg(c,1.31,d*.672,2.017,d*.454,d<0?'#ffffff69':'#14263726',.027)
    box(c,2.025,d*.562-.162,.167,.324,[.106,.037,.039,.061],night?'#fff7b4':'#fffef2','#43586747',.018)
    box(c,-2.198,d*.553-.165,.148,.33,.047,night||car.v<5?'#ff4449':'#b83841')
    box(c,.792,d*.944-.108,.203,.216,.062,seal)
    box(c,.832,d*.957-.091,.17,.182,.062,color)
  }
  box(c,-1.721,-.807,3.067,1.614,.216,seal)
  const dx=a.x*(roof-z),dy=a.y*(roof-z)
  const back=rear+dx,front=.569+dx,edge=.649,top=dy-edge,bottom=dy+edge
  const reflection=gradient(c,.76,-.697,1.22,.72,'#527087','#263646')
  reflection.addColorStop(.4,'#385169')
  for(const d of [-1,1]){
    const v=dy+d*edge,h=d*.797
    poly(c,[back,v,front,v,1.28,h,-1.656,h],glass,color,.059)
    seg(c,-.221+dx,v,-.24,h,seal,.066)
    seg(c,rear+.167+dx,v,-1.213,h,seal,.041)
    seg(c,-1.031,h,1.093,h,'#ffffff4d',.02)
  }
  poly(c,[-1.661,-.729,back,top,back,bottom,-1.661,.729],glass,color,.056)
  if(detail)for(let i=-1.52;i<rear-.046;i+=.117)seg(c,i,-.569,i,.569,'#e1bd992d',.017)
  poly(c,[front,top,1.283,-.741,1.319,-.45,1.319,.45,1.283,.741,front,bottom],reflection,color,.053)
  if(detail){
    poly(c,[front,-.47+dy,1.302,-.23,1.303,.092,front,-.213+dy],'#ebf9ff24')
    seg(c,1.231,-.638,1.245,.637,seal,.052)
  }
  c.translate(dx,dy)
  box(c,rear,-edge,.569-rear,edge*2,.124,color,'#ffffff48',.027)
  box(c,rear+.01,-.67,.549-rear,1.34,.116,gradient(c,rear,-.67,.56,.67,'#ffffff35','#20273e16'))
  if(detail){
    for(const s of [-1,1])seg(c,rear+.148,.571*s,.43,.571*s,s<0?'#ffffff76':'#12263230',.027)
    if(car.wagon)box(c,-.477,-.472,.766,.944,.112,glass,seal,.036)
  }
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
    wheel(c,a,-3.228,y,.5);wheel(c,a,3.407,y,.5)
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
export function vehicle(c,car,night,dir,k,lens){
  const angle=car.angle+(dir<0?Math.PI:0)
  at(c,car.x,car.y,angle)
  const w=car.bus?5.8:2.22,h=car.bus?1.27:.897
  if(k<1.7){
    box(c,-w,-h,2*w,2*h,h*.4,night?'#ffebc5':car.bus?'#5e939e':'#f9faf7c2')
  }else if(k<7){
    box(c,.29-w,.421-h,2*w,2*h,.358,'#13283d48')
    box(c,-w,-h,2*w,2*h,.316,car.color)
    box(c,.63-w,.11-h,2*w-1.52,h*2-.22,.257,seal)
    box(c,1.142-w,.22-h,2*w-2.67,h*2-.44,.17,car.bus?'#f4f4ec':car.color)
    if(car.bus)for(const x of [-3,0,3])box(c,x-.65,-.587,1.3,1.15,.137,'#adb9bd')
  }else{
    const a=axis(angle+lens.turn,lens.slope),s=car.bus?1.08:.52
    box(c,-w-.02,-h,2*w+.07,h*2+.06,.31,'#13283d38')
    box(c,-w+s*(.7*a.side+a.front),-h+s*(a.side-.7*a.front),2*w,2*h,.34,'#13283d33')
    if(car.bus)bus(c,car,a,night,k>16)
    else sedan(c,car,a,night,k>16)
  }
  c.restore()
}
export function headlights(c,cars,k,brightness){
  c.save()
  for(const car of cars){
    const w=car.bus?5.8:2.29,h=car.bus?.96:.65
    c.globalAlpha=car.alpha*brightness
    at(c,car.x,car.y,car.angle+(car.dir<0?Math.PI:0))
    if(k<1.7)seg(c,w,-.52,w,.52,'#fff8e0',1.72)
    else{
      const beam=gradient(c,w,0,w+13,0,'#ffebae83','#ffedb000')
      for(const d of [-1,1]){
        const v=d*h
        poly(c,[w-.21,v-.2,w+13,v-1.6,w+13,v+1.6,w-.21,v+.2],beam)
        seg(c,w-.19,v-.13,w-.19,v+.13,'#fffad1',.24)
        seg(c,.15-w,v-.11,.15-w,v+.11,car.v<5?'#ff3335':'#ff6551',.16)
      }
    }
    c.restore()
  }
  c.restore()
}
