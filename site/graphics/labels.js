import {clamp} from './paint.js'
import {tag,white} from './symbols.js'

const directions=[[0,-1],[-.87,-.5],[.87,-.5],[-1,0],[1,0],[-.87,.5],[.87,.5],[0,1]]
export function place(p,r,stem,used,w,top,bottom){
  let x=p.x,y=p.y-stem,best=Infinity
  for(const reach of [stem,stem+r*.95,stem+r*1.95]){
    for(let i=0;i<directions.length;i++){
      const d=directions[i],a=p.x+reach*d[0],b=p.y+reach*d[1]
      let cost=(reach-stem)*.12+i*.38
      if(a<r||a>w-r||b<top+r||b>bottom-r)cost+=42
      for(const q of used){
        const dx=q.x-a,dy=q.y-b,R=r+q.r+2,sq=dx*dx+dy*dy
        if(sq<R*R)cost+=7+R-Math.sqrt(sq)
      }
      if(cost<best){best=cost;x=a;y=b}
      if(!best)break
    }
    if(best<3)break
  }
  return {x,y,r,angle:Math.atan2(x-p.x,p.y-y),length:Math.hypot(x-p.x,y-p.y)}
}

export function captions(c,labels,marks,w,top,bottom){
  const boxes=[]
  labels.sort((a,b)=>b.priority-a.priority)
  for(const {mark,text,color,size} of labels){
    c.font='770 '+size+'px Golos, sans-serif'
    const rx=Math.ceil(c.measureText(text).width/2)+size*.72+2,ry=size*.89+2
    const x=clamp(mark.x,rx+4,w-rx-4)
    for(const dir of [-1,1]){
      const y=mark.y+dir*(mark.r+ry+5)
      if(y-ry<top||y+ry>bottom)continue
      if(marks.some(m=>m!==mark&&Math.abs(m.x-x)<m.r+rx&&Math.abs(m.y-y)<m.r+ry))continue
      if(boxes.some(b=>Math.abs(b.x-x)<b.rx+rx&&Math.abs(b.y-y)<b.ry+ry))continue
      tag(c,x,y,text,white,color,size)
      boxes.push({x,y,rx,ry})
      break
    }
  }
}
