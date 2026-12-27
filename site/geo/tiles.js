const R=6378137,deg=Math.PI/180
export const metres=lat=>2*Math.PI*R*Math.cos(lat*deg)
export const project=(lat,lon)=>[(180+lon)/360,(1-Math.asinh(Math.tan(lat*deg))/Math.PI)/2]
export const unproject=(x,y)=>[Math.atan(Math.sinh(Math.PI*(1-2*y)))/deg,(x-Math.floor(x))*360-180]
export const wrap=(x,n)=>(x%n+n)%n
export function tiles(x,y,w,h,z){
  const n=2**z,out=[]
  for(let i=Math.floor((x-w/2)*n);i<(x+w/2)*n;i++){
    for(let j=Math.max(0,Math.floor((y-h/2)*n));j<Math.min(n,(y+h/2)*n);j++){
      out.push({x:i,y:j,z,key:z+'/'+wrap(i,n)+'/'+j})
    }
  }
  return out.sort((a,b)=>(a.x+.5-x*n)**2+(a.y+.5-y*n)**2-(b.x+.5-x*n)**2-(b.y+.5-y*n)**2)
}
const utf8=new TextDecoder(),signed=n=>(n>>>1)^-(n&1)
class Reader{
  constructor(bytes){
    this.buf=bytes;this.view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    this.i=0
  }
  varint(){
    let n=0
    for(let shift=0;shift<70;shift+=7){
      const b=this.buf[this.i++]
      if(b==null)break
      if(shift<35)n|=(b&127)<<shift
      if(b<128)return n>>>0
    }
    throw Error('MVT varint')
  }
  end(){
    const n=this.varint()+this.i
    if(n>this.buf.length)throw Error('MVT bounds')
    return n
  }
  text(){
    const end=this.end(),str=utf8.decode(this.buf.subarray(this.i,end))
    this.i=end
    return str
  }
  skip(k){
    switch(k&7){
      case 0:this.varint();break
      case 1:this.i+=8;break
      case 2:this.i=this.end();break
      case 5:this.i+=4;break
      default:throw Error('MVT wire type')
    }
  }
  value(){
    const end=this.end()
    let val
    while(this.i<end){
      const k=this.varint()
      if(k===10)val=this.text()
      else if(k===21){val=this.view.getFloat32(this.i,true);this.i+=4}
      else if(k===25){val=this.view.getFloat64(this.i,true);this.i+=8}
      else if(k===48)val=signed(this.varint())
      else if(k===32||k===40||k===56)val=this.varint()
      else this.skip(k)
    }
    return val
  }
  shape(scale){
    const end=this.end(),paths=[]
    let x=0,y=0,line
    while(this.i<end){
      const cmd=this.varint(),id=cmd&7,n=cmd>>>3
      if(id===7)continue
      if(id!==1&&id!==2||n*2>end-this.i)throw Error('MVT path')
      for(let j=0;j<n;j++){
        if(id===1)paths.push(line=[])
        x+=signed(this.varint());y+=signed(this.varint())
        line.push(x*scale,y*scale)
      }
    }
    return paths
  }
  layer(layers,visit){
    const stop=this.end(),features=[],keys=[],values=[]
    let name,extent=4096
    while(this.i<stop){
      const k=this.varint()
      if(k===10){
        name=this.text()
        if(!layers.has(name)){this.i=stop;return}
      }else if(k===18){features.push(this.i);this.i=this.end()}
      else if(k===26)keys.push(this.text())
      else if(k===34)values.push(this.value())
      else if(k===40)extent=this.varint()
      else this.skip(k)
    }
    if(!extent||!name)return
    for(const i of features){
      this.i=i
      const end=this.end(),tags=Object.create(null)
      let type=0,paths
      while(this.i<end){
        const k=this.varint()
        if(k===18){
          const limit=this.end()
          while(this.i<limit)tags[keys[this.varint()]]=values[this.varint()]
        }else if(k===24)type=this.varint()
        else if(k===34)paths=this.shape(1/extent)
        else this.skip(k)
      }
      if(paths?.length)visit(name,type,tags,paths)
    }
    this.i=stop
  }
}
// MVT feature coordinates are relative to one tile. Buffers extend beyond [0,1].
export function decode(buffer,layers,visit){
  const r=new Reader(new Uint8Array(buffer))
  while(r.i<r.buf.length){
    const k=r.varint()
    if(k===26)r.layer(layers,visit)
    else r.skip(k)
  }
}
