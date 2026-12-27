import {raster} from './town.js'

self.onmessage=({data:{area,res}})=>{
  const {pic,scene}=raster(area,res)
  const {lights,windows,houses}=scene,bitmap=pic.transferToImageBitmap()
  self.postMessage({pic:bitmap,lights,windows,rise:houses.map(h=>h.rise)},[bitmap])
}
