import {at,dot,box,seg,gradient,TAU} from './paint.js'
import {dog,leash} from './companions.js'
import {axis,slab} from './projection.js'
import {skeleton,bodyShadow,segment,limb,pair,mix} from './joints.js'
import {outfit,shoe,beanie,baseball,hood} from './wardrobe.js'

const hair=['#382722','#774326','#c97933','#452d24','#b87240','#251e21','#33231f','#ecbb73','#302521','#dad6ca','#42291f','#73472e']
export const skin=['#e6ab83','#e0a37a','#f0b892','#ba7650','#f4be99','#9d5a39','#e2a077','#e9b08c']

function head(c,p,a,id,tone,shop,fine,lens,wear){
  const {hat,festive}=wear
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
  if(wear.cap){
    dot(c,...v(-.073,-.015),.095,shade)
    return baseball(c,crown,a,fine,hat,lens)
  }
  if(wear.hood)return hood(c,crown,a,fine,hat)
  if(hat)return beanie(c,crown,a,fine,hat,festive,lens)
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
function umbrella(c,x,y,color,a,cos){
  at(c,x,y);c.scale(1,cos);c.rotate(a)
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

function backpack(c,a,bob,lens,center){
  const dir=axis(a,lens.slope)
  c.save()
  c.translate(center[0]+.187*Math.cos(a),center[1]+.187*Math.sin(a)*lens.cos+(1.254+bob)*lens.sin)
  c.scale(1,lens.cos);c.rotate(a)
  slab(c,dir,-.287,-.151,.189,.302,.062,1.038+bob,.406,'#293746','#435669','#1e3341',.009)
  slab(c,dir,-.318,-.117,.076,.234,.03,1.095+bob,.174,'#384a5c','#5e7181')
  c.restore()
}
export const heightScale=id=>1+(id%7-3)*.016
export const strideBob=(lift,f)=>lift*lift*.038*f

// Project the joints first so arms can move independently of the torso and reach a parcel.
export function person(c,x,y,a,id,phase,rain,k,lens,shop=false,reach=0,cal,bend=0,pet,carry){
  const u=Math.cos(a),v=Math.sin(a),{sin,cos}=lens
  const wear=outfit(cal,id,shop,rain)
  const {cold,fall,mild,coat,accent,hat,short,shorts,pants,boots,swim,one}=wear
  const tone=skin[id%skin.length],walk=phase!=null,open=rain&&!wear.hood&&!bend
  const pack=!shop&&!swim&&id%5===1
  const gait=walk?Math.sin(phase):0,lift=walk?Math.cos(phase):0
  const f=heightScale(id),bob=strideBob(lift,f)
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
    if(pet)dog(c,pet,k,lens,f,cal?.holiday)
    seg(c,...point(0,-.142,1.43),...point(0,.142,1.43),coat,.24)
    dot(c,...point(.025,0,1.69),.132,hat??hair[id%hair.length])
    c.restore();return
  }
  const fine=k>=44,width=.185+id%4*.009
  const body=skeleton(a,lens,width,gait,lift,bob,bend,reach,open,pet)
  bodyShadow(c,body,wear,pack,rain,lens,carry?a:null)
  const collar=pet&&dog(c,pet,k,lens,f,cal?.holiday)
  // Soles and laces are always behind the ankle, even on the backward swing.
  for(const {foot,shoeAngle} of body.legs){
    if(swim){
      at(c,...foot.p);c.scale(1,cos);c.rotate(shoeAngle)
      box(c,-.064,-.048,.232,.096,.041,tone)
      c.restore()
    }else shoe(c,foot.p,shoeAngle,id,fine,lens,boots)
  }
  for(const leg of body.legs){
    const {hip:{p:hip},knee:{p:knee},foot:{p:foot}}=leg
    const shaft=!swim&&(shorts||boots),cuff=shaft?mix(foot,knee,boots?.216:.16):foot
    if(shaft){
      limb(c,foot,cuff,boots?.053:.042,boots?.057:.045,boots?id%2?'#603f31':'#2e303c':'#fff9ef')
      if(fine&&shorts){
        const p=mix(foot,cuff,.32)
        seg(c,p[0]-.038*v,p[1]+.038*u*cos,p[0]+.038*v,p[1]-.038*u*cos,'#35577a8a',.009)
      }
    }
    const cloth=shorts?tone:pants
    pair(c,cuff,knee,hip,boots?.062:.047,.067,.088,cloth)
    if(shorts)limb(c,hip,mix(hip,knee,one?.13:swim?.48:.71),.093,.082,pants)
    if(fine)pair(c,cuff,knee,hip,.044,.063,.081,gradient(c,...cuff,...hip,'#18273c12','#ffffff0a'))
  }
  const waist=point(.006,0,(fall?.725:.92)+bob),chest=point(.04,0,1.402+bob)
  const arm=part=>{
    const {s,walking,shoulder:{p:shoulder},elbow:{p:elbow},wrist:{p:wrist},hand:{p:hand}}=part
    if(walking)leash(c,hand,collar,lens,pet.id,k)
    if(open&&s===1)seg(c,...hand,...body.canopy.p,'#374653',.016)
    const cloth=short?tone:coat,upper=cold?.094:.083,joint=cold?.074:.061,sleeve=cold?.054:.044
    limb(c,wrist,hand,.038,cold?.054:.045,cold?pants:tone)
    pair(c,wrist,elbow,shoulder,sleeve,joint,upper,cloth)
    if(short&&!swim)limb(c,shoulder,mix(shoulder,elbow,.57),.086,.072,coat)
    if(fine){
      const light=gradient(c,...shoulder,...wrist,'#ffffff12','#16233b17')
      pair(c,wrist,elbow,shoulder,sleeve,joint,upper,light)
    }
    if(mild||fall||cold){
      const cuff=mix(wrist,elbow,.13)
      limb(c,wrist,cuff,sleeve+.001,sleeve+.003,mild?'#29394385':'#26314040')
    }else if(fine&&short&&s<0&&id%2&&!swim){
      seg(c,wrist[0]-.038*v,wrist[1]+.038*u*cos,wrist[0]+.038*v,wrist[1]-.038*u*cos,'#343c47',.021)
      dot(c,...wrist,.024,'#252d36','#626f7b',.005)
    }
  }
  const close=u>0?1:0
  if(pack&&v>=0)backpack(c,a,bob,lens,body.bag.p)
  arm(body.arms[1-close])
  if(carry&&v<0)carry(c,f)
  const top=swim&&!one&&id%3!==0?tone:coat
  limb(c,waist,chest,cold||fall?.178:.146,cold?.19:.173,top)
  const left=point(.03-gait*.038,width-.077,1.397+bob)
  const right=point(.03+gait*.038,.077-width,1.397+bob)
  seg(c,...left,...right,swim?tone:coat,.254)
  if(swim){
    if(one){
      limb(c,waist,chest,.129,.117,coat)
      for(const s of [-1,1])seg(c,...point(-.04,.106*s,1.44+bob),...point(.111,.105*s,1.32+bob),coat,.059)
      for(const s of [-1,1])seg(c,...point(-.063,.092*s,1.402+bob),...point(.009,0,1.16+bob),'#fff8e4',.023)
    }else{
      seg(c,...point(0,-.116,.925+bob),...point(0,.116,.925+bob),pants,.12)
      seg(c,...point(0,-.124,.962+bob),...point(0,.124,.962+bob),'#fff9ef',.023)
    }
  }
  if(fine){
    const gloss=gradient(c,chest[0]-.153,chest[1]-.14,waist[0]+.127,waist[1]+.163,'#ffffff36','#132a432b')
    limb(c,chest,waist,.172,.145,gloss)
    c.save()
    c.beginPath()
    segment(c,waist,chest,cold||fall?.178:.146,cold?.19:.173)
    c.clip()
    if(fall&&sin>.09){
      const x=v>0?.148:-.095
      seg(c,...point(x,-.139,1.016+bob),...point(x,.139,1.016+bob),'#27213159',.034)
      if(v>0)for(let i=0;i<4;i++){
        const key=point(.166,.024,.876+i*.114+bob)
        dot(c,...key,.014,'#30313b')
        dot(c,key[0]-.003,key[1]-.004,.005,'#efddc1')
      }
    }
    if(cold&&sin>.09)for(let i=0;i<4;i++){
      const h=1.006+i*.104+bob
      const x=v>0?.179:-.134
      seg(c,...point(x,-.116,h),...point(x,.116,h),'#0c294d24',.014)
    }
    if(v>.18&&sin>.12){
      if(!short)seg(c,...point(.187,0,1.334+bob),...point(.161,0,1+bob),mild?'#f4fcff':'#27344752',.012)
      if(mild)for(const d of [-1,1])seg(c,...point(.156,.081*d,1.388+bob),...point(.196,.061*d,1.213+bob),'#f4fcff',.009)
      if(shop)seg(c,...point(.184,-.054,1.289+bob),...point(.184,-.112,1.289+bob),'#fff7e2',.036)
    }
    c.restore()
    if(pack)for(const d of [-1,1]){
      const strap=point(0,.141*d,1.467+bob)
      seg(c,...point(-.156,.116*d,1.34+bob),...strap,'#2a3644',.042)
      seg(c,...strap,...point(.131,.114*d,1.218+bob),'#354352',.037)
    }
  }
  if(fall||mild){
    const piping=mild?'#e7f3f5':'#253746'
    for(const d of [-1,1]){
      const side=point(-.04,d*.142,1.441+bob)
      const hem=point(.18,d*.012,1.292+bob)
      seg(c,...side,...hem,coat,.067)
      if(fine)seg(c,...side,...hem,piping,mild?.018:.009)
    }
    const p=point(-.11,0,1.41+bob)
    dot(c,...p,.143,coat)
    dot(c,...p,.128,'#30404c37')
    seg(c,...point(-.149,-.093,1.443+bob),...point(-.149,.093,1.443+bob),coat,.082)
    if(!shop&&mild)seg(c,...point(-.193,-.06,1.435+bob),...point(-.193,.06,1.435+bob),'#effaffbf',.023)
  }
  if(pack&&v<0)backpack(c,a,bob,lens,body.bag.p)
  if(carry&&v>=0)carry(c,f)
  arm(body.arms[close])
  dot(c,...point(.021,0,1.502+bob),.111,'#162a4236')
  if(cold){
    const scarf=accent
    seg(c,...point(.063,.093,1.48+bob),...point(.19,.109,1.17+bob),scarf,.082)
    seg(c,...point(.056,-.103,1.46+bob),...point(.056,.103,1.46+bob),scarf,.107)
  }
  head(c,body.head.p,a,id,tone,shop,fine,lens,wear)
  if(open)umbrella(c,...body.canopy.p,accent,a,cos)
  c.restore()
}
