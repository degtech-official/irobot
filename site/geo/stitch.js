import {area,contains} from './geometry.js'

function ring(line){
  const out=[]
  for(let i=0;i<line.length;i+=2)out.push({x:line[i],y:line[i+1]})
  return out
}

// Opposite half-edges on a tile boundary describe one continuous roof or shoreline.
export function stitch(items,offset,borders){
  const [xs,ys]=borders
  const edges=new Map(),parts=[],kept=[]
  const edge=(ax,ay,bx,by)=>ay===by&&ys.has(ay)||ax===bx&&xs.has(ax)
  for(const item of items){
    const paths=item.slice(offset)
    if(!paths.some(p=>p.some((x,i)=>i%2===0&&edge(p.at(i-2),p.at(i-1),x,p[i+1])))){
      kept.push(item);continue
    }
    const root={item,arcs:[]}
    parts.push(root)
    for(const p of paths){
      let prev,first
      for(let i=0;i<p.length;i+=2){
        const x=p.at(i-2),y=p.at(i-1),u=p[i],v=p[i+1]
        if(x===u&&y===v)continue
        const a={x,y,root}
        if(prev)prev.next=a
        else first=a
        prev=a
        root.arcs.push(a)
        if(!edge(x,y,u,v))continue
        const k=u+','+v+','+x+','+y,b=edges.get(k)
        if(b){
          edges.delete(k)
          b.pair=a;a.pair=b
        }else edges.set(x+','+y+','+u+','+v,a)
      }
      if(prev)prev.next=first
    }
  }
  const owner=r=>{while(r.parent)r=r.parent;return r}
  for(const part of parts)for(const e of part.arcs)if(e.pair){
    const a=owner(part),b=owner(e.pair.root)
    if(a!==b){
      b.parent=a
      if(offset===3){
        a.item[2]||=b.item[2]
        a.item[0]=Math.max(a.item[0],b.item[0])
      }
    }
  }
  for(const part of parts)for(const e of part.arcs){
    if(e.pair||e.used)continue
    const path=[]
    let cursor=e
    do{
      path.push(cursor.x,cursor.y)
      cursor.used=true;cursor=cursor.next
      while(cursor.pair)cursor=cursor.pair.next
    }while(!cursor.used)
    if(path.length>=6)(owner(part).rings??=[]).push(path)
  }
  for(const {item,rings} of parts){
    if(!rings?.length)continue
    const holes=[],shells=[]
    for(const path of rings)(area(ring(path))<0?holes:shells).push(path)
    for(const p of shells){
      const shape=[...item.slice(0,offset),p]
      for(const q of holes)if(shells.length===1||contains([ring(p)],{x:q[0],y:q[1]}))shape.push(q)
      kept.push(shape)
    }
  }
  return kept
}
