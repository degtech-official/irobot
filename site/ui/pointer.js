export function bind(canvas,view,select){
  const fingers=new Map()
  let moved=false,origin,prev
  function info(){
    const [a,b]=fingers.values()
    return !b?{...a,d:0}:{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button)return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    origin=prev=info();moved=fingers.size>1
  })
  canvas.addEventListener('pointermove',e=>{
    const x=e.clientX,y=e.clientY
    if(!fingers.has(e.pointerId)){if(!fingers.size)view.over(x,y);return}
    fingers.set(e.pointerId,{x,y})
    const p=info()
    moved||=Math.hypot(p.x-origin.x,p.y-origin.y)>6
    if(moved){
      if(prev.d&&p.d)view.scale(p.d/prev.d,prev.x,prev.y)
      view.pan(p.x-prev.x,p.y-prev.y)
    }
    prev=p
  })
  function end(e){
    if(!fingers.delete(e.pointerId))return
    if(fingers.size)prev=info()
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end)
  // Opening a dialog on pointerup would retarget the following touch click to it.
  canvas.addEventListener('click',e=>{
    if(moved||fingers.size)return
    const hit=view.find(e.clientX,e.clientY)
    if(hit)select(hit.type,hit.id)
  })
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();view.scale(Math.exp(-e.deltaY*.0018),e.clientX,e.clientY)
  },{passive:false})
  canvas.addEventListener('pointerleave',()=>view.over(-500,-500))
}
