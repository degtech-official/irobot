import {TAU} from './paint.js'

// A positive winding for every part lets adjacent shapes share a single translucent fill.
export function segment(c,a,b,r,t=r){
  const x=b[0]-a[0],y=b[1]-a[1],delta=r-t
  const d=Math.hypot(x,y)
  if(d<=Math.abs(delta)+1e-6){
    const p=r>=t?a:b,size=Math.max(r,t)
    c.moveTo(p[0]+size,p[1]);c.arc(...p,size,0,TAU)
  }else{
    const u=Math.atan2(y,x),h=Math.acos(delta/d)
    c.moveTo(a[0]+Math.cos(u+h)*r,a[1]+Math.sin(u+h)*r)
    c.arc(...a,r,u+h,u+TAU-h)
    c.arc(...b,t,u-h,u+h)
  }
  c.closePath()
}
export function limb(c,a,b,r,t,color){
  c.beginPath();segment(c,a,b,r,t)
  c.fillStyle=color;c.fill()
}
export function pair(c,a,b,d,r,s,t,color){
  c.beginPath()
  segment(c,a,b,r,s);segment(c,b,d,s,t)
  c.fillStyle=color;c.fill()
}
export const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]

// Keep one articulated pose for the visible joints and their projection onto the ground.
export function skeleton(a,lens,width,gait,lift,bob,bend,reach,open,pet){
  const u=Math.cos(a),v=Math.sin(a),{sin,cos}=lens
  const joint=(s,d,z,lower=0)=>{
    if(bend){
      s+=bend*Math.max(0,z-.9)*.39
      z-=(Math.min(1,z)*.3+lower)*bend
    }
    const x=s*u-v*d,y=s*v+u*d
    return {p:[x,y*cos-z*sin],shadow:[x+.235*z,(y+.32*z)*cos],depth:y*sin+z*cos}
  }
  const arms=[],legs=[]
  for(const s of [-1,1]){
    const beat=s*gait,step=Math.max(0,lift*s)
    const hip=joint(.018*beat,.087*s,.89+bob)
    const knee=joint(.175*beat+.09*step+.19*bend,.088*s,.46+.09*step+bob)
    const stride=.32*beat-.05*step,z=.129*step,shoeAngle=a+s*.065
    const foot=joint(stride,.096*s,.074+z)
    const heel=joint(stride-.023,.096*s,z)
    const toe=joint(stride+.139,s*.104,z)
    legs.push({hip,knee,foot,heel,toe,shoeAngle})
    const walking=pet&&s===(open?-1:1)
    const hold=open&&s===1?1:walking?.58:reach,d=-beat*(1-hold)
    const shoulder=joint(.031+d*.038,s*(width-.018),1.394+bob)
    const elbow=joint(-.025+d*.14+hold*.167,s*(width+.055),1.146+hold*.054+bob)
    const wrist=joint(.065+.235*d+.233*hold,s*(width+.067-hold*.04),.962+Math.abs(d)*.064+.204*hold+bob,.092)
    const hand=joint(.122+.274*d+.245*hold,s*(width+.052-hold*.054),.855+Math.abs(d)*.094+.278*hold+bob,.22)
    arms.push({s,walking,shoulder,elbow,wrist,hand})
  }
  legs.sort((a,b)=>a.foot.depth-b.foot.depth)
  const waist=joint(.006,0,.92+bob),chest=joint(.04,0,1.402+bob)
  const head=joint(.047,0,1.591+bob),bag=joint(-.171+.018*bend,0,1.254+bob)
  const canopy=open?joint(.094,.051,1.91+bob):null
  return {arms,legs,waist,chest,head,bag,canopy}
}

export function bodyShadow(c,body,wear,pack,rain,lens,parcelAngle){
  const {arms,legs,waist,chest,head,bag,canopy}=body
  const thick=wear.cold||wear.fall
  c.beginPath()
  segment(c,waist.shadow,chest.shadow,thick?.173:.145,.186)
  segment(c,chest.shadow,head.shadow,.088,wear.hat?.133:.113)
  if(pack)segment(c,waist.shadow,bag.shadow,.111,.169)
  if(parcelAngle!=null){
    const [x,y]=mix(arms[0].hand.shadow,arms[1].hand.shadow,.5)
    c.save();c.translate(x,y);c.scale(1,lens.cos);c.rotate(parcelAngle)
    c.roundRect(-.17,-.21,.34,.42,.04)
    c.restore()
  }
  if(canopy){
    const [x,y]=canopy.shadow
    c.moveTo(x+.505,y);c.ellipse(x,y,.505,.505*lens.cos,0,0,TAU)
    segment(c,arms[1].hand.shadow,canopy.shadow,.014)
  }
  for(const {heel,toe,foot,knee,hip} of legs){
    segment(c,heel.shadow,toe.shadow,wear.boots?.064:.051)
    segment(c,foot.shadow,knee.shadow,.05,.067)
    segment(c,knee.shadow,hip.shadow,.067,.088)
  }
  for(const {hand,wrist,elbow,shoulder} of arms){
    segment(c,hand.shadow,wrist.shadow,.046,.039)
    segment(c,wrist.shadow,elbow.shadow,.045,thick?.071:.06)
    segment(c,elbow.shadow,shoulder.shadow,thick?.071:.06,thick?.086:.078)
    segment(c,shoulder.shadow,chest.shadow,.078,.094)
  }
  c.fillStyle=rain?'#23353e21':'#23353e38';c.fill()
}
