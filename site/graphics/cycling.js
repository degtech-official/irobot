import {at,dot,seg,box,TAU} from './paint.js'
import {outfit} from './wardrobe.js'
import {limb,pair,segment} from './joints.js'
import {skin} from './people.js'

const radius=.338
const enamel=['#227992','#e95028','#267859','#6a57a7','#e7a323','#305684']
const tire='#28333b'
export const wheelAngle=distance=>-distance/radius

function wheel(c,point,x,spin,k){
  if(k>=19){
    c.beginPath()
    for(let i=0;i<6;i++){
      const a=i*TAU/12+spin,u=.316*Math.cos(a),v=.316*Math.sin(a)
      c.moveTo(...point(x+u,0,radius+v));c.lineTo(...point(x-u,0,radius-v))
    }
    c.lineWidth=.008;c.strokeStyle='#60707b86';c.stroke()
  }
  c.beginPath()
  const n=k>=36?32:14
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    c.lineTo(...point(x+.315*Math.cos(a),0,radius+.315*Math.sin(a)))
  }
  c.closePath()
  c.strokeStyle=tire;c.lineWidth=.046;c.stroke()
  if(k>24){
    c.strokeStyle='#a5adb0';c.lineWidth=.009;c.stroke()
    dot(c,...point(x+.284*Math.cos(spin),0,radius+.284*Math.sin(spin)),.022,'#f3a324')
  }
  dot(c,...point(x,0,radius),.046,'#4a505b')
}

function helmet(c,p,a,id,coat,cal){
  at(c,...p,a)
  const color=id%2?'#fdfcf8':coat
  box(c,-.169,-.116,.332,.232,.111,'#202e3a')
  box(c,.089,-.087,.119,.174,.059,color)
  box(c,-.173,-.11,.316,.22,.102,color)
  for(const s of [-1,1]){
    seg(c,-.077,s*.055,.043,s*.046,'#202e3ac2',.025)
    seg(c,-.04,s*.09,.02,s*.085,'#19273261',.011)
  }
  seg(c,-.098,0,.066,0,'#1c344cbb',.031)
  if(cal?.holiday)seg(c,-.106,-.073,-.106,.073,'#ed1532',.039)
  c.restore()
}

// Equal crank angle for both feet plus half a turn. Solve the knee in the plane of the frame.
export function pedal(phase,side){
  const u=Math.cos(phase)*side,v=Math.sin(phase)*side
  const x=.164*u-.015,z=.333+.164*v
  const dx=x+.14,dz=z+.062-.977,d=Math.hypot(dx,dz)
  const bend=Math.sqrt(Math.max(0,.438**2-d*d*.25))/d
  return {x,z,kx:-.14+dx*.5-dz*bend,kz:.977+dz*.5+dx*bend}
}

export function cyclist(c,a,id,distance,k,lens,cal){
  const u=Math.cos(a),v=Math.sin(a),{sin,cos}=lens
  const {cold,short,shorts,pants,coat}=outfit(cal,id,false,false)
  const tone=skin[id%skin.length],frame=enamel[(id+3)%enamel.length]
  const p=(s,d,z)=>[s*u-v*d,(s*v+u*d)*cos-z*sin]
  const spin=wheelAngle(distance),phase=spin/2.42
  const near=u>0?1:-1
  c.save();c.scale(k,k)
  if(k<12){
    seg(c,...p(-.84,0,.25),...p(.84,0,.25),tire,.086)
    seg(c,...p(.19,-.172,1.296),...p(.19,.172,1.296),coat,.269)
    dot(c,...p(.308,0,1.51),.144,id%2?'#fffbf5':tire)
    c.restore();return
  }
  const shade=(s,d,z)=>[s*u-d*v+.235*z,(s*v+d*u+.32*z)*cos]
  const feet=[pedal(phase,-1),pedal(phase,1)]
  c.beginPath()
  if(k>22){
    for(const s of [-1,1]){
      const axle=.524*s
      let prev=shade(axle,0,0)
      for(let j=1;j<=16;j++){
        const a=j*TAU/16
        const b=shade(axle+radius*Math.sin(a),0,radius-radius*Math.cos(a))
        segment(c,prev,b,.021);prev=b
      }
      segment(c,shade(axle,0,radius),shade(s<0?-.156:.473,0,.976),.03)
      const q=feet[s<0?0:1],knee=shade(q.kx,.123*s,q.kz)
      segment(c,shade(q.x,s*.121,q.z),knee,.054,.06)
      segment(c,knee,shade(-.14,s*.084,.977),.061,.082)
      segment(c,shade(.147,.172*s,1.342),shade(.476,.217*s,.999),.073,.046)
    }
    segment(c,shade(-.524,0,radius),shade(.524,0,radius),.026)
    segment(c,shade(-.14,0,.977),shade(.476,0,.999),.034)
  }else segment(c,shade(-.8,0,.32),shade(.8,0,.32),.072)
  segment(c,shade(-.16,0,.94),shade(.153,0,1.34),.141,.186)
  segment(c,shade(.153,0,1.34),shade(.283,0,1.521),.136,.129)
  c.fillStyle='#23333c36';c.fill()
  const leg=s=>{
    const {x,z,kx,kz}=feet[s<0?0:1]
    const hip=p(-.14,s*.084,.977),knee=p(kx,s*.123,kz)
    const ankle=p(x,s*.121,z+.062),foot=p(x,s*.121,z)
    seg(c,...p(0,0,.333),...foot,'#384a52',.034)
    seg(c,...foot,...p(x,s*.161,z),'#27313e',.047)
    seg(c,...p(x-.075,s*.122,z+.046),...p(x+.123,s*.122,z+.033),'#202b39',.104)
    seg(c,...p(x+.01,s*.122,z+.067),...p(x+.119,s*.122,z+.054),'#f4f3e8',.065)
    pair(c,ankle,knee,hip,.048,.065,.09,shorts?tone:pants)
    if(shorts)limb(c,hip,hip.map((u,i)=>u*.31+knee[i]*.69),.096,.076,pants)
  }
  const arm=s=>{
    const shoulder=p(.147,.172*s,1.342),elbow=p(.259,.24*s,1.146),hand=p(.476,.217*s,.999)
    pair(c,hand,elbow,shoulder,.044,.067,.088,short?tone:coat)
    if(short)limb(c,shoulder,elbow,.087,.067,coat)
    dot(c,...hand,.056,cold?tire:tone)
  }
  leg(-near)
  wheel(c,p,-.524,spin,k)
  wheel(c,p,.524,spin,k)
  const rear=p(-.524,0,radius),front=p(.524,0,radius),hub=p(0,0,.333)
  const stem=p(.396,0,.858),seat=p(-.118,0,.818)
  seg(c,...rear,...seat,frame,.046)
  seg(c,...rear,...hub,tire,.065)
  seg(c,...rear,...hub,frame,.032)
  seg(c,...front,...stem,tire,.053)
  seg(c,...stem,...hub,frame,.074)
  seg(c,...hub,...p(-.156,0,.942),frame,.058)
  seg(c,...seat,...stem,frame,.049)
  seg(c,...stem,...p(.473,0,1.003),tire,.044)
  seg(c,...p(.476,.268,1.003),...p(.476,-.268,1.003),tire,.037)
  dot(c,...hub,.087,'#677079','#2d3542',.023)
  seg(c,...p(-.27,0,.928),...p(-.036,0,.928),tire,.114)
  dot(c,...p(-.28,0,.856),.041,'#ea1e3d')
  dot(c,...p(.476,0,.968),.048,'#fff5b9')
  leg(near)
  arm(-near)
  const bob=.021*Math.sin(phase)
  const hip=p(-.139,bob,1.012),chest=p(.142,bob,1.354)
  limb(c,hip,chest,cold?.176:.141,.183,coat)
  seg(c,...p(.132,-.13,1.356),...p(.132,.13,1.356),coat,.21)
  if(v<.35){
    const bag=p(-.096,bob,1.268)
    at(c,...bag,a)
    box(c,-.174,-.135,.338,.27,.078,'#293943')
    box(c,-.156,-.113,.237,.226,.069,'#425166')
    seg(c,-.066,-.095,-.066,.095,'#fbeb79',.036)
    c.restore()
  }
  arm(near)
  dot(c,...p(.299,bob,1.49),.115,tone)
  if(v>.28){
    seg(c,...p(.411,bob-.082,1.509),...p(.411,bob+.082,1.509),'#2d3641',.047)
    dot(c,...p(.427,bob,1.46),.024,tone)
  }
  helmet(c,p(.274,bob,1.584),a,id,frame,cal)
  c.restore()
}
