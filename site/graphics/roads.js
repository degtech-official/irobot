import {Grid,nearest,crossing,clamp} from '../geo/geometry.js'
import {along,measure} from '../core/city.js'
import {at,seg} from './paint.js'

// Match the paint to the asphalt, not to the half-metre quantisation of the source.
export function zebras(roads,marks){
  const grid=new Grid(48),result=[]
  for(const {line,rank,width} of roads)if(rank)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i]
    grid.add({a,b,width,rank},a,b)
  }
  for(const [x,y,angle,w] of marks){
    const p={x,y}
    let best=2,mark=[x,y,angle,w,1]
    for(const {a,b,width,rank} of grid.near(p,p,2)){
      const u=b.x-a.x,v=b.y-a.y,t=nearest(p,a,b),i=a.x+t*u,j=a.y+t*v,d=Math.atan2(v,u)
      const score=Math.hypot(i-x,j-y)+Math.abs(width-w)*.5+Math.abs(Math.sin(angle-d))*4
      if(score>=best)continue
      best=score;mark=[i,j,d,width,rank]
    }
    const [i,j,d,width,rank]=mark
    const twin=result.findIndex(([a,b,r,h])=>Math.abs(Math.cos(r-d))>.99&&
      Math.abs((a-i)*Math.cos(d)+(b-j)*Math.sin(d))<1.6&&Math.hypot(a-i,b-j)<(width+h)/2+.75)
    if(twin<0)result.push(mark)
    else{
      const [a,b,r,h,k]=result[twin],gap=Math.hypot(a-i,b-j)
      if(gap<Math.abs(width-h)/2){if(width>h)result[twin]=mark;continue}
      const t=.5+(width-h)/Math.max(1,4*gap)
      result[twin]=[a+t*(i-a),b+t*(j-b),d+Math.atan(Math.tan(r-d))*.5,gap+(width+h)/2,Math.max(k,rank)]
    }
  }
  return result
}

// The common external tangents of the end caps give a smooth transition between widths.
export function tapers(roads){
  const nodes=new Map(),list=[]
  for(const {line,width,rank} of roads){
    for(const i of [0,line.length-1]){
      const p=line[i],q=line[i?i-1:1],key=p.x*2+p.y*16384
      if(!nodes.has(key))nodes.set(key,[])
      nodes.get(key).push({p,q,width,rank})
    }
  }
  for(const branches of nodes.values()){
    if(branches.length!==2)continue
    let [a,b]=branches
    if(a.width===b.width)continue
    if(a.width<b.width)[a,b]=[b,a]
    const {p,q}=b,dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)
    const vx=p.x-a.q.x,vy=p.y-a.q.y
    if(!d||vx*dx+vy*dy<d*Math.hypot(vx,vy)*.68)continue
    const R=a.width*.5,r=b.width*.5,h=Math.min(d*.92,clamp((R-r)*4.5,4,14))
    if(h<=R-r)continue
    const u=dx/d,v=dy/d,t=(R-r)/h,m=Math.sqrt(1-t*t)
    const path=new Path2D()
    for(const [s,n] of [[0,R],[h,r],[h,-r],[0,-R]]){
      const x=s+t*Math.abs(n),y=m*n
      path.lineTo(p.x+x*u-y*v,p.y+x*v+y*u)
    }
    path.closePath()
    list.push({path,rank:a.rank,to:b.rank,x:p.x,y:p.y,u:p.x+h*u,v:p.y+h*v,
      x0:p.x-h,y0:p.y-h,x1:p.x+h,y1:p.y+h})
  }
  return list
}

// Join visual centre lines across OSM way and tile boundaries. The routing graph stays intact.
function chains(roads){
  const ends=new Map(),used=new Set(),out=[]
  const key=p=>p.x*2+p.y*16384
  for(const r of roads){
    for(const i of [0,r.line.length-1]){
      const k=key(r.line[i])
      if(!ends.has(k))ends.set(k,[])
      ends.get(k).push(r)
    }
  }
  for(const r of roads){
    if(used.has(r))continue
    used.add(r)
    const {lanes,width,one}=r
    const points=[]
    for(const back of [true,false]){
      let current=r
      if(back)points.push(r.line[0])
      else for(const p of r.line)points.push(p)
      for(;;){
        const p=points.at(-1),list=ends.get(key(p))
        if(list.length!==2)break
        const next=list[0]===current?list[1]:list[0]
        if(used.has(next)||next.lanes!==lanes||next.width!==width||next.one!==one)break
        const reverse=key(next.line[0])!==key(p)
        if(one&&reverse!==back)break
        const a=points.at(-2)??r.line[1],b=reverse?next.line.at(-2):next.line[1]
        const x=p.x-a.x,y=p.y-a.y,u=b.x-p.x,v=b.y-p.y
        if(x*u+y*v<.62*Math.hypot(x,y)*Math.hypot(u,v))break
        if(reverse)for(let j=next.line.length-2;j>=0;j--)points.push(next.line[j])
        else for(let j=1;j<next.line.length;j++)points.push(next.line[j])
        used.add(next);current=next
      }
      if(back){points.reverse();points.pop()}
    }
    const line=points.map(({x,y})=>({x,y})),length=measure(line)
    out.push({line,length,lanes,width,one,gaps:[]})
  }
  return out
}
function cut(r,p,d){
  r.gaps.push([Math.max(0,p-d),Math.min(r.length,p+d)])
}
function touches(p,{a,b}){
  const t=nearest(p,a,b)
  return Math.hypot(p.x-a.x-(b.x-a.x)*t,p.y-a.y-(b.y-a.y)*t)<.8?t:-1
}
function junctions(tracks,cross,rails){
  const grid=new Grid(48)
  for(const r of tracks){
    for(let i=1;i<r.line.length;i++){
      const a=r.line[i-1],b=r.line[i],d=b.s-a.s
      if(!d)continue
      const part={a,b,r,d}
      for(const q of grid.near(a,b,1)){
        if(q.r===r)continue
        let hit=crossing(a,b,q.a,q.b)
        if(!hit){
          let t
          if((t=touches(a,q))>=0)hit=[0,t]
          else if((t=touches(b,q))>=0)hit=[1,t]
          else if((t=touches(q.a,part))>=0)hit=[t,0]
          else if((t=touches(q.b,part))>=0)hit=[t,1]
          else continue
        }
        const sin=Math.abs((b.x-a.x)*(q.b.y-q.a.y)-(b.y-a.y)*(q.b.x-q.a.x))/(d*q.d)
        const m=.5/Math.max(.4,sin)
        cut(r,a.s+hit[0]*d,1.25+m*q.r.width)
        cut(q.r,q.a.s+hit[1]*q.d,1.25+m*r.width)
      }
      grid.add(part,a,b)
    }
  }
  // A diagonal crossing reaches the outside lanes well before it meets the centre line.
  for(const {line} of rails)for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],dx=q.x-p.x,dy=q.y-p.y,s=Math.hypot(dx,dy)
    for(const {a,b,r,d} of grid.near(p,q)){
      const hit=crossing(a,b,p,q)
      if(!hit)continue
      const u=b.x-a.x,v=b.y-a.y
      const sin=Math.abs(dx*v-dy*u)/(d*s),cos=Math.abs(dx*u+dy*v)/(d*s)
      cut(r,a.s+d*hit[0],1+(1.15+cos*r.width*.5)/Math.max(.18,sin))
    }
  }
  for(const [x,y,angle,width] of cross){
    const p={x,y}
    for(const {a,b,r,d} of grid.near(p,p,width*.5+1)){
      const t=nearest(p,a,b)
      if(Math.hypot(x-a.x-(b.x-a.x)*t,y-a.y-(b.y-a.y)*t)>width*.5+1)continue
      if(Math.abs(Math.cos(angle)*(b.x-a.x)+Math.sin(angle)*(b.y-a.y))<d*.65)continue
      cut(r,a.s+d*t,3.35)
    }
  }
}
function normal(a,b){
  const d=b.s-a.s
  return {x:(a.y-b.y)/d,y:(b.x-a.x)/d}
}
function stripe(track,start,end){
  const {line}=track
  const p=[along(line,start)]
  for(const m of line)if(m.s>start+.001&&m.s<end-.001)p.push(m)
  p.push(along(line,end))
  p[0].s=start;p.at(-1).s=end
  const points=[],last=line.at(-1)
  const loop=line.length>3&&line[0].x===last.x&&line[0].y===last.y
  for(let i=0;i<p.length;i++){
    const a=p[i]
    const u=i?normal(p[i-1],a):loop&&!start?normal(line.at(-2),last):normal(a,p[1])
    const v=i<p.length-1?normal(a,p[i+1]):loop&&end===last.s?normal(line[0],line[1]):u
    const f=1/Math.max(.72,1+u.x*v.x+u.y*v.y)
    points.push({x:a.x,y:a.y,nx:f*(u.x+v.x),ny:f*(u.y+v.y)})
  }
  return points
}
export function railway(lines){
  const ways=[]
  for(const points of lines){
    const line=points.filter((p,i)=>!i||p.x!==points[i-1].x||p.y!==points[i-1].y)
    if(line.length>1)ways.push({line})
  }
  return chains(ways).map(r=>({line:r.line,points:stripe(r,0,r.length)}))
}
export function lanes(roads,cross,rails=[]){
  const tracks=chains(roads.filter(r=>r.rank)),runs=[]
  junctions(tracks,cross,rails)
  for(const track of tracks){
    const {length,gaps,one,lanes,width}=track
    if(lanes<2&&(!one||length<92))continue
    gaps.sort((a,b)=>a[0]-b[0])
    let from=0,longest=null
    for(const [to,end] of [...gaps,[length,length]]){
      if(to-from>4){
        const points=stripe(track,from,to),run={from,to,points,lanes,width,one}
        runs.push(run)
        if(!longest||to-from>longest.to-longest.from)longest=run
      }
      from=Math.max(from,end)
    }
    if(one&&length>=92&&longest&&longest.to-longest.from>22){
      const s=longest.from+(longest.to-longest.from)*.61
      const a=along(track.line,s-2),b=along(track.line,s+2)
      longest.arrow={...along(track.line,s),angle:Math.atan2(b.y-a.y,b.x-a.x)}
    }
  }
  return runs
}
export function paintLanes(c,runs){
  c.lineCap='butt'
  for(const {points,width,lanes,one,arrow} of runs){
    for(let j=1;j<lanes;j++){
      const d=(j/lanes-.5)*width
      c.beginPath()
      let length=0,x,y
      for(const p of points){
        const u=p.x+d*p.nx,v=p.y+d*p.ny
        if(x!==undefined)length+=Math.hypot(u-x,v-y)
        c.lineTo(u,v);x=u;y=v
      }
      if(points[0].x===points.at(-1).x&&points[0].y===points.at(-1).y)c.closePath()
      c.strokeStyle='#fffcf1ce';c.lineWidth=.21
      if(one||j!==lanes/2){
        const step=length/Math.max(1,Math.round(length/9)),dash=clamp(step*.44,2.4,4.2)
        if(step<3)continue
        c.setLineDash([dash,step-dash]);c.lineDashOffset=(dash-step)/2
        c.stroke();c.setLineDash([]);c.lineDashOffset=0
      }else c.stroke()
    }
    if(!arrow)continue
    at(c,arrow.x,arrow.y,arrow.angle)
    for(let i=0;i<lanes;i++){
      const u=((i+.5)/lanes-.5)*width
      seg(c,-2,u,2,u,'#fffa',.22)
      seg(c,1,u-.56,2,u,'#fffa',.22);seg(c,1,u+.56,2,u,'#fffa',.22)
    }
    c.restore()
  }
  c.lineCap='round'
}
