import {pair,segment} from './joints.js'
import {along} from '../core/city.js'
import {at,dot,poly,seg,TAU} from './paint.js'

// Sample a little farther along the same walk, so a leash stays short at a bend.
export function trot(distance,line,length,s,actor,t){
  const id=(actor/7)|0
  const headway=1.09+.154*Math.sin(t*1.22+id)
  const q=along(line,(s+headway)%length)
  const side=.26+.125*Math.sin(t*1.52+id)
  q.x-=Math.sin(q.angle)*side
  q.y+=Math.cos(q.angle)*side
  q.id=id
  q.phase=(distance+headway)*TAU/(id%4===1?.92:.72)
  return q
}
export function follow(p,q,lens){
  let x=q.x-p.x,y=q.y-p.y
  let d=Math.hypot(x,y)
  if(d<.82){
    const a=p.angle+.32
    const u=d>.05?Math.atan2(y,x):a
    const b=a+Math.atan2(Math.sin(u-a),Math.cos(u-a))*d/.82
    x=.82*Math.cos(b);y=.82*Math.sin(b)
  }else if(d>1.49){
    x*=1.49/d;y*=1.49/d
  }
  q.x=lens.rot?-y:x;q.y=lens.rot?x:y;q.a=q.angle+lens.turn
}
const breeds=[
  ['#cf7832','#fff2d6','#884321',.32,.95],
  ['#d7a254','#f6d79d','#ac702f',.53,1.22],
  ['#39313a','#f7eee3','#211d21',.47,1.14],
  ['#733c21','#b96736','#442519',.225,.86]
]
export function dog(c,pet,k,lens,scale,holiday){
  const {id,phase,a}=pet,{cos,sin}=lens
  const [coat,bib,ear,height,size]=breeds[id%4]
  const x=pet.x/scale,y=pet.y*cos/scale
  const u=Math.cos(a),v=Math.sin(a)
  const point=(s,d,z)=>[x+(s*u-d*v)*size,y+(s*v+d*u)*cos*size-z*sin]
  const gait=Math.sin(phase),lift=Math.cos(phase),rise=.024*lift*lift
  const z=height+rise
  const chest=point(.168,0,z),back=point(-.164,0,z-.01)
  const collar=point(.18,0,z+.102)
  const cape=id%20===0
  if(k<14){
    seg(c,...back,...chest,cape?'#ee3040':coat,.216*size)
    dot(c,...point(.292,0,z+.12),.113*size,ear)
    return collar
  }
  const short=id%4===3,corgi=id%4===0
  const shadow=(s,d,h)=>[x+(s*u-d*v)*size+.235*h,y+((s*v+d*u)*size+.32*h)*cos]
  const paws=[]
  const wag=pet.joy?Math.sin(pet.joy*54)*.146:0
  const tail=Math.sin(phase*.84+id)*.195+wag
  const tailX=corgi?-.387:-.557,tailZ=z+(short?.063:.136)+lift*.04
  const end=point(tailX,tail,tailZ)
  const half=point(-.348,tail*.31,z+.029)
  const nod=.029*gait+Math.abs(wag)*.58,h=z+.129+nod
  c.beginPath()
  segment(c,shadow(-.164,0,z),shadow(.171,0,z),.104*size)
  segment(c,shadow(.171,0,z),shadow(.276,0,h),.097*size,.117*size)
  segment(c,shadow(.276,0,h),shadow(.445,0,h-.031),.067*size,.042*size)
  segment(c,shadow(-.164,0,z),shadow(-.348,tail*.31,z+.029),short?.017:.038)
  segment(c,shadow(-.348,tail*.31,z+.029),shadow(tailX,tail,tailZ),short?.016:.034)
  for(const d of [-1,1])for(const f of [-1,1]){
    const beat=d*f,step=gait*beat,up=Math.max(0,beat*lift)
    const hip=[.157*f,.067*d,z]
    const knee=[.165*f+step*.059-f*.035,.079*d,height*.57+.043*up]
    const foot=[.176*f+step*(short?.094:.139)+.028,.078*d,.031+.066*up]
    segment(c,shadow(...hip),shadow(...knee),.039*size)
    segment(c,shadow(...knee),shadow(...foot),.028*size,.036*size)
    paws.push([point(...hip),point(...knee),point(...foot)])
  }
  c.fillStyle='#1c344036';c.fill()
  pair(c,back,half,end,short?.018:.039,short?.016:.035,short?.011:.031,coat)
  if(!short)dot(c,...end,.032*size,bib)
  for(const [hip,knee,foot] of paws){
    dot(c,...foot,.036*size,bib)
    pair(c,foot,knee,hip,.024*size,.029*size,.048*size,coat)
  }
  seg(c,...back,...chest,coat,.208*size)
  seg(c,...point(-.149,-.04,z+.039),...point(.114,-.04,z+.039),'#fff3c42b',.081*size)
  seg(c,...chest,...point(.251,0,z+.077),bib,.191*size)
  if(cape){
    const waving=.024*Math.sin(phase)
    poly(c,[...point(.174,-.086,z+.105),...point(-.296,-.152,z+.148+waving),
      ...point(-.241,0,z+.143),...point(-.307,.148,z+.144-waving),...point(.174,.089,z+.105)],'#e71536','#b70d24',.009)
    at(c,...point(-.061,0,z+.148),a)
    poly(c,[.093,-.055,-.008,-.055,-.008,-.013,-.118,-.003,.014,.066,.013,.022],'#ffe855')
    c.restore()
  }
  const accent=holiday?'#cc1633':id%2?'#216491':'#d93644'
  seg(c,...point(.164,-.094,z+.05),...point(.164,.094,z+.05),accent,.059*size)
  dot(c,...collar,.021,'#ffcc42')
  const head=point(.276,0,h)
  const nose=point(.446,0,h-.031)
  if(pet.joy)seg(c,...point(.401,0,h-.052),...point(.449,.043,h-.108),'#fa7f87',.041)
  seg(c,...head,...nose,bib,.113*size)
  dot(c,...head,.12*size,coat)
  for(const d of [-1,1]){
    const tip=point(.215,.096*d,h+.027)
    if(corgi||id%4===2){
      poly(c,[...point(.319,.082*d,h+.031),...point(.177,.159*d,h+.156),...point(.195,.023*d,h+.029)],ear)
      poly(c,[...tip,...point(.206,.137*d,h+.119),...point(.233,.046*d,h+.057)],'#eba989')
    }else{
      const swing=point(.164+.022*gait,.137*d,h-.08+.032*lift)
      seg(c,...tip,...swing,ear,.096*size)
    }
    if(v>-.45&&k>27){
      const eye=point(.359,.057*d,h+.03)
      dot(c,...eye,.019*size,'#1b1821')
      dot(c,eye[0]-.004,eye[1]-.006,.005*size,'#fffae9')
    }
  }
  if(!short)seg(c,...point(.275,0,h+.075),...point(.39,0,h+.02),bib,.043*size)
  dot(c,...nose,.033*size,'#24242a')
  return collar
}

export function leash(c,hand,collar,lens,id,k){
  const [x,y]=hand,[u,v]=collar
  const slack=Math.max(0,1.5-Math.hypot(u-x,v-y))
  c.beginPath();c.moveTo(x,y)
  c.quadraticCurveTo((x+u)*.5,(y+v)*.5+slack*(.047+.51*lens.sin),u,v)
  c.strokeStyle=id%2?'#1f5680':'#ad293b';c.lineWidth=Math.max(.018,Math.min(.032,1.76/k));c.stroke()
}
