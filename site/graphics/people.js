import {at,dot,box,seg,gradient,TAU} from './paint.js'
import {axis,slab} from './projection.js'

const clothes=['#507d74','#79a654','#b74e40','#8895a4','#4074bb','#dfa342','#237d96','#bb4468','#77695d','#414959','#724e87','#328562']
const hair=['#382722','#774326','#c97933','#452d24','#b87240','#251e21','#33231f','#ecbb73','#302521','#dad6ca','#42291f','#73472e']
const skin=['#e6ab83','#e0a37a','#f0b892','#ba7650','#f4be99','#9d5a39','#e2a077','#e9b08c']
const denim=['#465c70','#303444','#63514d','#284864','#373938']

// A tapered, round-ended limb. All contours wind alike so a single fill casts the shadow.
function stroke(c,a,b,r,t){
  const u=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2
  c.moveTo(a[0]+Math.cos(u)*r,a[1]+Math.sin(u)*r)
  c.arc(...a,r,u,u+Math.PI)
  c.arc(...b,t,u+Math.PI,u+TAU)
  c.closePath()
}
function limb(c,a,b,r,t,color){
  c.beginPath();stroke(c,a,b,r,t)
  c.fillStyle=color;c.fill()
}
function shoe(c,foot,a,id,fine,cos){
  at(c,...foot)
  c.scale(1,cos);c.rotate(a)
  const color=id%4===0?'#ab4b3b':id%4===1?'#ece7d9':'#303740'
  box(c,-.065,-.054,.253,.108,.053,color,fine?'#f1efe6':null,.012)
  if(fine){
    box(c,.084,-.044,.084,.088,.034,'#ffffff25')
    for(let i=0;i<3;i++)seg(c,.06+i*.018,-.028,.06+i*.018,.028,'#fff9',.008)
  }
  c.restore()
}
function head(c,p,a,id,tone,shop,fine,lens){
  const cut=id%6,shade=hair[id%hair.length]
  const {sin,cos}=lens,d=Math.sin(a)
  const v=(u,z)=>[p[0]+u*Math.cos(a),p[1]+u*d*cos-z*sin]
  const height=d*sin
  const face=v(.038,-.012)
  const crown=v(-.012,.071)
  if(!shop&&(cut===0||cut===3||cut===5)){
    const q=v(-.084,-.081),tail=v(cut===3?-.187:-.156,cut===3?-.204:-.1)
    seg(c,...crown,...q,shade,.198)
    seg(c,...q,...tail,shade,cut===0?.178:cut===3?.061:.105)
    if(cut===5)dot(c,...tail,.076,shade)
  }
  at(c,...face)
  c.scale(1,cos);c.rotate(a)
  for(const s of [-1,1])dot(c,0,.097*s,.026,tone)
  c.restore()
  dot(c,...face,.104,tone)
  if(fine){
    dot(c,...v(.14,-.024),.023,tone)
    if(height>.17){
      for(const s of [-1,1]){
        const eye=v(.106,-.011)
        dot(c,eye[0]-d*.042*s,eye[1]+Math.cos(a)*cos*.042*s,.008,'#422a25')
      }
    }
  }
  const cap=shop?'#fffaf1':shade
  at(c,...crown,a)
  if(shop)box(c,.027,-.085,.119,.17,.051,'#fa672c')
  c.scale(1.09-height*.14,1)
  dot(c,-.013,0,.111,cap)
  if(!shop&&cut===1)for(let j=0;j<12;j++){
    const a=TAU*j/12
    dot(c,Math.cos(a)*.098-.018,Math.sin(a)*.088,.038,cap)
  }
  if(fine){
    const glow=c.createRadialGradient(-.04,-.026,0,-.015,0,.12)
    glow.addColorStop(0,'#ffffff29');glow.addColorStop(1,'#2914110a')
    dot(c,-.013,0,.11,glow)
    if(shop){
      seg(c,.096,0,-.091,0,'#705a3f19',.004)
      seg(c,-.067,-.076,-.073,.076,'#705a3f19',.004)
      dot(c,-.016,0,.016,'#da512a')
    }
    else if(cut!==1)seg(c,.044,-.049,-.018,-.062,'#ffffff13',.012)
  }
  c.restore()
}
function umbrella(c,x,y,id,a,cos){
  at(c,x,y);c.scale(1,cos);c.rotate(a)
  const color=clothes[(id+3)%clothes.length]
  dot(c,0,0,.505,color,'#233a4a4b',.012)
  for(let i=0;i<8;i++){
    const u=i*TAU/8,v=u+TAU/8
    c.beginPath();c.moveTo(0,0);c.arc(0,0,.505,u,v);c.closePath()
    c.fillStyle=i%2?'#ffffff30':'#2029580f';c.fill()
    seg(c,0,0,Math.cos(u)*.504,Math.sin(u)*.504,'#2028381f',.009)
  }
  dot(c,0,0,.023,'#293943')
  c.restore()
}

function backpack(c,a,bob,lens){
  const dir=axis(a,lens.slope)
  c.save()
  c.scale(1,lens.cos);c.rotate(a)
  slab(c,dir,-.287,-.151,.189,.302,.062,1.038+bob,.406,'#293746','#435669','#1e3341',.009)
  slab(c,dir,-.318,-.117,.076,.234,.03,1.095+bob,.174,'#384a5c','#5e7181')
  c.restore()
}
// Project the joints first so arms can move independently of the torso and reach a parcel.
export function person(c,x,y,a,id,phase,rain,k,lens,shop=false,reach=0){
  const u=Math.cos(a),v=Math.sin(a),{sin,cos}=lens
  const tone=skin[id%skin.length],coat=shop?'#ee6224':clothes[id%clothes.length]
  const pants=denim[id%denim.length],walk=phase!=null
  const gait=walk?Math.sin(phase):0,lift=walk?Math.cos(phase):0
  const f=1+(id%7-3)*.016,bob=lift*lift*.038*f
  const point=(s,d,z)=>[s*u-v*d,(s*v+u*d)*cos-z*sin]
  at(c,x,y)
  c.scale(k*f,k*f)
  if(k<11){
    seg(c,...point(0,-.142,1.43),...point(0,.142,1.43),coat,.24)
    dot(c,...point(.025,0,1.69),.132,hair[id%hair.length])
    c.restore();return
  }
  const fine=k>=44,legs=[],width=.185+id%4*.009
  const short=!rain&&!shop&&id%3===0,pack=!shop&&id%5===1
  const shade=(s,d,z)=>[s*u-v*d+.235*z,(s*v+u*d+.32*z)*cos]
  const length=.32,hipShadow=shade(0,0,.9),shoulderShadow=shade(.04,0,1.41)
  c.beginPath()
  stroke(c,hipShadow,shoulderShadow,.144,.186)
  stroke(c,shoulderShadow,shade(.061,0,1.67),.097,.12)
  if(rain){
    const p=shade(.085,.027,1.91)
    c.moveTo(p[0]+.505,p[1]);c.ellipse(...p,.505,.505*cos,0,0,TAU)
  }
  for(const s of [-1,1]){
    const d=s*gait,bend=Math.max(0,lift*s)
    const hip=point(.018*d,.087*s,.89+bob)
    const knee=point(.175*d+.09*bend,.088*s,.46+.09*bend+bob)
    const foot=point(length*d-.05*bend,.096*s,.066+.129*bend)
    legs.push({hip,knee,foot,s})
    const q=shade(.112-.264*d*(1-reach)+.227*reach,s*.23,.865+reach*.264)
    stroke(c,shade(length*d-.05*bend,.096*s,.066+.129*bend),hipShadow,.046,.078)
    stroke(c,shade(.04,width*s,1.39),q,.077,.045)
  }
  c.fillStyle=rain?'#23353e21':'#23353e38';c.fill()
  for(const {foot,s} of legs)shoe(c,foot,a+s*.065,id,fine,cos)
  legs.sort((a,b)=>a.foot[1]-b.foot[1])
  for(const {hip,knee,foot} of legs){
    limb(c,foot,knee,.046,.066,pants)
    limb(c,hip,knee,.091,.068,pants)
    if(fine)limb(c,knee,hip,.064,.09,'#ffffff0d')
  }
  const waist=point(.006,0,.92+bob),chest=point(.04,0,1.402+bob)
  const arm=s=>{
    const hold=rain&&s===1?1:reach,d=-s*gait*(1-hold)
    const shoulder=point(.031+d*.038,s*(width-.018),1.394+bob)
    const elbow=point(-.025+d*.14+hold*.167,s*(width+.055),1.146+hold*.054+bob)
    const wrist=point(.065+.235*d+.233*hold,s*(width+.067-hold*.04),.962+Math.abs(d)*.064+.204*hold+bob)
    const hand=point(.122+.274*d+.245*hold,s*(width+.052-hold*.054),.855+Math.abs(d)*.094+.278*hold+bob)
    limb(c,wrist,hand,.038,.045,tone)
    const cloth=short?tone:coat
    limb(c,shoulder,elbow,.083,.059,cloth)
    limb(c,elbow,wrist,.06,.044,cloth)
    if(short){
      const cuff=shoulder.map((v,i)=>v*.43+elbow[i]*.57)
      limb(c,shoulder,cuff,.087,.07,coat)
    }
    if(fine){
      limb(c,elbow,wrist,.06,.044,'#16233b16')
      limb(c,shoulder,elbow,.074,.059,'#ffffff0d')
      if(!short)dot(c,...wrist,.045,'#13242f21')
      else if(s<0&&id%2){
        seg(c,wrist[0]-.038*v,wrist[1]+.038*u*cos,wrist[0]+.038*v,wrist[1]-.038*u*cos,'#343c47',.021)
        dot(c,...wrist,.024,'#252d36','#626f7b',.005)
      }
    }
  }
  const close=u>0?1:-1
  if(pack&&v>=0)backpack(c,a,bob,lens)
  arm(-close)
  limb(c,waist,chest,.146,.173,coat)
  const left=point(.03-gait*.038,width-.077,1.397+bob)
  const right=point(.03+gait*.038,.077-width,1.397+bob)
  seg(c,...left,...right,coat,.254)
  if(fine){
    const gloss=gradient(c,chest[0]-.153,chest[1]-.14,waist[0]+.127,waist[1]+.163,'#ffffff36','#132a432b')
    limb(c,chest,waist,.172,.145,gloss)
    if(v>.18&&sin>.12){
      if(!short)seg(c,...point(.187,0,1.334+bob),...point(.161,0,1+bob),'#27344752',.012)
      if(shop)seg(c,...point(.184,-.054,1.289+bob),...point(.184,-.112,1.289+bob),'#fff7e2',.036)
    }
    if(pack)for(const d of [-1,1]){
      const strap=point(0,.141*d,1.467+bob)
      seg(c,...point(-.156,.116*d,1.34+bob),...strap,'#2a3644',.042)
      seg(c,...strap,...point(.131,.114*d,1.218+bob),'#354352',.037)
    }
  }
  if(pack&&v<0)backpack(c,a,bob,lens)
  arm(close)
  dot(c,...point(.021,0,1.502+bob),.111,'#162a4236')
  head(c,point(.047,0,1.591+bob),a,id,tone,shop,fine,lens)
  if(rain)umbrella(c,...point(.085,.027,1.91+bob),id,a,cos)
  c.restore()
}
