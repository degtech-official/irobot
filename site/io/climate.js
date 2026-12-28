let atlas,backup

// Only inflate the 10° band containing this district. Adjacent bands share one row.
export async function normals(file,lat,lon){
  const y=(lat+85)*4
  const b=Math.min(16,Math.floor(y/40))
  const table=new DataView(file,4*b,8)
  const block=file.slice(table.getUint32(0,true),table.getUint32(4,true))
  const stream=new Blob([block]).stream().pipeThrough(new DecompressionStream('gzip'))
  const data=new Int8Array(await new Response(stream).arrayBuffer())
  return interpolate(data,41,.25,y-b*40,lon)
}
function interpolate(data,rows,step,y,lon){
  const width=360/step,plane=rows*width
  if(data.length!==24*plane)throw Error('climate')
  const x=(lon+180)/step%width
  const row=Math.min(rows-2,Math.floor(y)),col=Math.floor(x)
  const h=x-col,v=y-row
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

async function load(file){
  const signal=AbortSignal.timeout?.(12000)
  const res=await fetch(new URL('../atlas/'+file,import.meta.url),{signal})
  if(!res.ok)throw Error('climate')
  return res.arrayBuffer()
}
export async function regional(meta){
  if(meta.climate)return
  const {lat,lon}=meta
  if(globalThis.DecompressionStream){
    try{
      atlas??=load('climate.bin')
      meta.climate=await normals(await atlas,lat,lon)
      return
    }catch{atlas=undefined}
  }
  try{
    backup??=load('climate-low.bin')
    meta.climate=interpolate(new Int8Array(await backup),35,5,(lat+85)/5,lon)
  }catch{backup=undefined}
}
