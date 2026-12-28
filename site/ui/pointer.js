export function bind(canvas,view,actions){
  const fingers=new Map()
  let moved=false,pinching=false,origin,prev,hit,marker,source=-1,drawing=false
  function info(){
    const [a,b]=fingers.values()
    return !b?{...a,d:0}:{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button)return
    actions.unlock()
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    origin=prev=info();pinching=moved=fingers.size>1
    if(drawing){actions.cancel();drawing=false}
    const {x,y}=origin
    hit=view.find(x,y,actions.filter())
    if(e.pointerType==='touch'&&hit?.type==='site')view.over(x,y)
    marker=view.find(x,y,true)
    source=moved?-1:actions.anchor(marker,view.snap(x,y))
  })
  canvas.addEventListener('pointermove',e=>{
    const x=e.clientX,y=e.clientY
    if(!fingers.has(e.pointerId)){
      if(!fingers.size){
        view.over(x,y)
        actions.over(view.snap(x,y))
      }
      return
    }
    fingers.set(e.pointerId,{x,y})
    const p=info()
    moved||=Math.hypot(p.x-origin.x,p.y-origin.y)>6
    if(moved){
      if(source>=0&&fingers.size===1){
        actions.drag(source,view.snap(x,y));drawing=true
      }else{
        if(prev.d&&p.d)view.scale(p.d/prev.d,prev.x,prev.y)
        if(!pinching||!view.tracking)view.pan(p.x-prev.x,p.y-prev.y)
      }
    }
    prev=p
  })
  function end(e){
    if(!fingers.delete(e.pointerId))return
    if(fingers.size)prev=info()
    if(drawing){
      if(e.type==='pointerup')actions.finish(view.snap(e.clientX,e.clientY))
      else actions.cancel()
      drawing=false
    }
    if(e.pointerType==='touch')view.over(-500,-500)
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end)
  // Touch browsers dispatch a synthetic click after pointerup.
  canvas.addEventListener('click',e=>{
    if(moved||fingers.size)return
    const {clientX:x,clientY:y}=e
    actions.select(hit,view.snap(x,y),marker)
  })
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();view.scale(Math.exp(-e.deltaY*.0018),e.clientX,e.clientY)
  },{passive:false})
  canvas.addEventListener('pointerleave',()=>view.over(-500,-500))
}
