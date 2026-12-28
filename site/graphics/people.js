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
function beanie(c,p,a,fine,color,holiday,lens){
  at(c,p[0],p[1]-.015*lens.sin)
  c.scale(1,1-lens.sin*.18)
  c.rotate(a)
  const rim=holiday?'#fffaf6':color
  dot(c,-.012,0,.135,rim,'#132b4829',.01)
  if(fine){
    for(let i=0;i<30;i++){
      const b=TAU*i/30,u=Math.cos(b),v=Math.sin(b)
      seg(c,-.012+u*.098,v*.098,-.012+u*.127,v*.127,'#2835461a',.007)
    }
  }
  dot(c,-.026,0,.111,gradient(c,-.075,-.115,.04,.16,color,'#233c55'),'#1a375217',.015)
  dot(c,-.037,0,.098,color)
  if(fine){
    for(let i=-1;i<2;i+=2){
      seg(c,-.106,i*.033,.013,i*.064,'#ffffff2e',.009)
      seg(c,-.07,i*.043,.047,i*.029,'#ffffff22',.007)
    }
  }
  const x=holiday?-.118:-.063
  dot(c,x+.01,.015,.057,'#30334632')
  dot(c,x,0,.054,holiday?'#fff':rim)
  dot(c,x-.01,-.013,.028,'#ffffff47')
  c.restore()
}
function head(c,p,a,id,tone,shop,fine,lens,hat,holiday){
  const cut=id%6,shade=hair[id%hair.length]
  const {sin,cos}=lens,d=Math.sin(a)
  const v=(u,z)=>[p[0]+u*Math.cos(a),p[1]+u*d*cos-z*sin]
  const height=d*sin
  const face=v(.038,-.012)
  const crown=v(-.012,.071)
  if(!shop&&(!hat||cut===3)&&(cut===0||cut===3||cut===5)){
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
  if(hat)return beanie(c,crown,a,fine,hat,holiday,lens)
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
export function person(c,x,y,a,id,phase,rain,k,lens,shop=false,reach=0,cal,bend=0){
  const u=Math.cos(a),v=Math.sin(a),{sin,cos}=lens
  const tone=skin[id%skin.length],coat=shop?'#ee6224':clothes[id%clothes.length]
  const cold=cal?.season==='winter',festive=cal?.holiday&&(shop||id%3!==0)
  const hat=cold?(festive?'#da2539':clothes[(id+7)%clothes.length]):null
  const pants=denim[id%denim.length],walk=phase!=null
  const gait=walk?Math.sin(phase):0,lift=walk?Math.cos(phase):0
  const f=1+(id%7-3)*.016,bob=lift*lift*.038*f
  const point=(s,d,z)=>{
    if(bend){
      s+=bend*Math.max(0,z-.9)*.39
      z-=Math.min(1,z)*bend*.3
    }
    return [s*u-v*d,(s*v+u*d)*cos-z*sin]
  }
  at(c,x,y)
  c.scale(k*f,k*f)
  if(k<11){
    seg(c,...point(0,-.142,1.43),...point(0,.142,1.43),coat,.24)
    dot(c,...point(.025,0,1.69),.132,hat??hair[id%hair.length])
    c.restore();return
  }
  const fine=k>=44,legs=[],width=.185+id%4*.009
  const short=!cold&&!rain&&!shop&&id%3===0,pack=!shop&&id%5===1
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
    const d=s*gait,step=Math.max(0,lift*s)
    const hip=point(.018*d,.087*s,.89+bob)
    const knee=point(.175*d+.09*step+.19*bend,.088*s,.46+.09*step+bob)
    const foot=point(length*d-.05*step,.096*s,.066+.129*step)
    legs.push({hip,knee,foot,s})
    const q=shade(.112-.264*d*(1-reach)+.227*reach,s*.23,.865+reach*.264)
    stroke(c,shade(length*d-.05*step,.096*s,.066+.129*step),hipShadow,.046,.078)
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
    if(bend){wrist[1]+=.092*sin*bend;hand[1]+=.162*sin*bend}
    limb(c,wrist,hand,.038,cold?.054:.045,cold?pants:tone)
    const cloth=short?tone:coat
    limb(c,shoulder,elbow,cold?.094:.083,cold?.074:.059,cloth)
    limb(c,elbow,wrist,cold?.075:.06,cold?.054:.044,cloth)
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
  limb(c,waist,chest,cold?.178:.146,cold?.19:.173,coat)
  const left=point(.03-gait*.038,width-.077,1.397+bob)
  const right=point(.03+gait*.038,.077-width,1.397+bob)
  seg(c,...left,...right,coat,.254)
  if(fine){
    const gloss=gradient(c,chest[0]-.153,chest[1]-.14,waist[0]+.127,waist[1]+.163,'#ffffff36','#132a432b')
    limb(c,chest,waist,.172,.145,gloss)
    if(cold&&sin>.09)for(let i=0;i<4;i++){
      const h=1.006+i*.104+bob
      const x=v>0?.179:-.134
      seg(c,...point(x,-.116,h),...point(x,.116,h),'#0c294d24',.014)
    }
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
  if(cold){
    const scarf=festive?id%2?'#fdf7e4':'#18856c':clothes[(id+3)%clothes.length]
    seg(c,...point(.063,.093,1.48+bob),...point(.19,.109,1.17+bob),scarf,.082)
    seg(c,...point(.056,-.103,1.46+bob),...point(.056,.103,1.46+bob),scarf,.107)
  }
  head(c,point(.047,0,1.591+bob),a,id,tone,shop,fine,lens,hat,festive)
  if(rain)umbrella(c,...point(.085,.027,1.91+bob),id,a,cos)
  c.restore()
}
