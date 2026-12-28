import {mount} from '../core/city.js'
import {raster} from './town.js'
import {camera} from './projection.js'
import {vehicle} from './vehicles.js'
import {rover} from './rover.js'
import {person} from './people.js'

// Compile the close-up paint paths off the main thread, before the first camera move.
function prepareStreet(){
  const tile=new OffscreenCanvas(430,360),c=tile.getContext('2d',{alpha:false})
  c.translate(200,165)
  const car={x:0,y:0,angle:.625,color:'#afbece'}
  for(const k of [24,51,96]){
    const lens=camera(k)
    c.save();c.scale(k,lens.ky);vehicle(c,car,false,1,k,lens);c.restore()
    person(c,58,14,1.98,15,1.5,false,k,lens)
    rover(c,{n:1,mode:'pickup'},{travel:1,yaw:0,roll:.14},.826,4.2,k,true,true,false,lens)
  }
  tile.transferToImageBitmap().close()
}

self.onmessage=({data:{area,res,style,source,street}})=>{
  if(source)mount(source)
  const {pic,scene}=raster(area,res,style)
  const {lights,windows,trees,cars,furniture,spots}=scene,bitmap=pic.transferToImageBitmap()
  self.postMessage({pic:bitmap,lights,windows,trees,cars,furniture,spots},[bitmap])
  try{if(street)prepareStreet()}finally{self.close()}
}
