import {face} from '../i18n/font.js'
import {clamp} from './paint.js'
import {tag,white} from './symbols.js'

const directions=[[0,-1],[-.87,-.5],[.87,-.5],[-1,0],[1,0],[-.87,.5],[.87,.5],[0,1]]
const blocked=(boxes,x,y,w,h)=>boxes.some(b=>Math.abs(b.x-x)<b.rx+w&&Math.abs(b.y-y)<b.ry+h)
export function place(p,r,stem,used,w,top,bottom,boxes=[],lanes=[]){
  let x=p.x,y=p.y-stem,best=Infinity
  for(const reach of [stem,stem+r*.95,stem+r*1.95]){
    for(let i=0;i<directions.length;i++){
      const d=directions[i],a=p.x+reach*d[0],b=p.y+reach*d[1]
      let cost=(reach-stem)*.12+i*.38
      for(const lane of lanes){
        const ahead=d[0]*lane.x+d[1]*lane.y
        if(ahead>.51)cost+=(ahead-.51)*13
      }
      if(a<r+3||a>w-r-3||b<top+r||b>bottom-r||blocked(boxes,a,b,r,r))cost+=54
      for(const q of used){
        const dx=q.x-a,dy=q.y-b,R=r+q.r+3,sq=dx*dx+dy*dy
        if(sq<R*R)cost+=9+R-Math.sqrt(sq)
      }
      if(cost<best){best=cost;x=a;y=b}
      if(!best)break
    }
    if(best<3)break
  }
  return {x,y,r,angle:Math.atan2(x-p.x,p.y-y),length:Math.hypot(x-p.x,y-p.y)}
}

function fit(c,str,width){
  if(c.measureText(str).width<=width)return str
  const i=str.lastIndexOf(' · '),suffix='…'+(i>0?str.slice(i):'')
  let l=0,r=i>0?i:str.length
  while(l+1<r){
    const j=(l+r)>>1
    if(c.measureText(str.slice(0,j)+suffix).width<=width)l=j
    else r=j
  }
  return str.slice(0,l).trimEnd()+suffix
}
const shifts=[0,-2.6,.6,.6,-1.7,-1.7,3,3]
export function feedback(c,e,p,y,size,w,top,bottom,boxes,marks,drift,gap){
  c.font='770 '+size+'px '+face
  const rx=Math.ceil(c.measureText(e.msg).width/2)+size*.72+3,ry=size*.89+3
  const pad=ry+drift*.5
  for(let i=e.placement??0;i<shifts.length;i++){
    const side=i%2?1:-1
    const x=clamp(p.x+(i<2?0:side*(rx+gap)),rx+2,w-rx-2)
    const v=y+ry*shifts[i]
    if(v-pad<top||v+pad>bottom||blocked(boxes,x,v,rx,pad))continue
    if(marks.some(m=>Math.abs(m.x-x)<m.r+rx&&Math.abs(m.y-v)<m.r+pad))continue
    e.placement=i
    boxes.push({x,y:v,rx,ry:pad})
    return {x,y:v}
  }
}
export function captions(c,labels,marks,w,top,bottom,boxes=[],placed){
  labels.sort((a,b)=>b.priority-a.priority)
  for(const {mark,text,color,size,priority} of labels){
    if(mark.x<0||mark.x>w||mark.y<top||mark.y>bottom)continue
    c.font='770 '+size+'px '+face
    const str=fit(c,text,Math.min(w-42,256))
    const rx=Math.ceil(c.measureText(str).width/2)+size*.72+3,ry=size*.89+3
    for(let i=0;i<(priority>0?4:2);i++){
      const dir=i%2?1:-1
      const x=i<2?clamp(mark.x,rx+4,w-rx-4):mark.x+dir*(mark.r+rx+6)
      const y=i<2?mark.y+dir*(mark.r+ry+5):mark.y
      if(x-rx<2||x+rx>w-2||y-ry<top||y+ry>bottom||blocked(boxes,x,y,rx,ry))continue
      if(marks.some(m=>m!==mark&&Math.abs(m.x-x)<m.r+rx&&Math.abs(m.y-y)<m.r+ry))continue
      tag(c,x,y,str,white,color,size)
      boxes.push({x,y,rx,ry})
      if(mark.hit)placed?.(mark.hit,x,y,rx,ry)
      break
    }
  }
}
