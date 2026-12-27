import {compile} from './district.js'

self.onmessage=({data:{place,list}})=>{
  try{self.postMessage(compile(place,list))}
  catch(e){self.postMessage({error:e.message})}
}
