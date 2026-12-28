const width=1440,plane=41*width
let atlas

// Only inflate the 10° band containing this district. Adjacent bands share one row.
export async function normals(file,lat,lon){
  const y=(lat+85)*4,x=(lon+180)*4%width
  const b=Math.min(16,Math.floor(y/40))
  const table=new DataView(file,4*b,8)
  const block=file.slice(table.getUint32(0,true),table.getUint32(4,true))
  const stream=new Blob([block]).stream().pipeThrough(new DecompressionStream('gzip'))
  const data=new Int8Array(await new Response(stream).arrayBuffer())
  if(data.length!==24*plane)throw Error('climate')
  const row=Math.min(39,Math.floor(y)-b*40),col=Math.floor(x)
  const h=x-col,v=y-b*40-row
  const sample=i=>{
    const a=plane*i+width*row+col,c=col===width-1?a+1-width:a+1
    return (data[a]*(1-h)+data[c]*h)*(1-v)+(data[a+width]*(1-h)+data[c+width]*h)*v
  }
  const temp=[],wet=[]
  for(let m=0;m<12;m++){
    temp.push(Math.round(sample(m))||0)
    wet.push(Math.round(sample(m+12)))
  }
  return {temp,wet}
}

export async function regional(meta){
  if(meta.climate)return
  try{
    atlas??=fetch(new URL('../atlas/climate.bin',import.meta.url),{signal:AbortSignal.timeout(12000)}).then(r=>{
      if(!r.ok)throw Error('climate')
      return r.arrayBuffer()
    })
    meta.climate=await normals(await atlas,meta.lat,meta.lon)
  }catch{
    atlas=undefined
  }
}
