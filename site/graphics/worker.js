import {mount} from '../core/city.js'
import {raster} from './town.js'

self.onmessage=({data:{area,res,source}})=>{
  if(source)mount(source)
  const {pic,scene}=raster(area,res)
  const {lights,windows,trees,cars,furniture}=scene,bitmap=pic.transferToImageBitmap()
  self.postMessage({pic:bitmap,lights,windows,trees,cars,furniture},[bitmap])
}
