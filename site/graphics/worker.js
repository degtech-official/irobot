import {raster} from './town.js'

self.onmessage=({data:{area,res}})=>{
  const {pic,scene}=raster(area,res)
  const {lights,windows,trees,cars}=scene,bitmap=pic.transferToImageBitmap()
  self.postMessage({pic:bitmap,lights,windows,trees,cars},[bitmap])
}
