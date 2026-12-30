export function coordinate(lat,lon){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>180)return
  const i=Math.round(lat*1e5),j=Math.round(lon*1e5)
  return {lat:i/1e5,lon:j/1e5,id:1e10+(i+8500000)*36000001+j+18000000}
}
export function parsePlace(value){
  value=value.trim()
  if(value.startsWith('\u2066')&&value.endsWith('\u2069'))value=value.slice(1,-1)
  const s=/^geo:/i.test(value)?value.slice(4).split('?')[0]:value
  const local=s.match(/^([+-]?\d+,\d+)\s*[;\s]\s*([+-]?\d+,\d+)$/)
  if(local)return coordinate(+local[1].replace(',','.'),+local[2].replace(',','.'))
  const pair=s.match(/^([+-]?\d+(?:\.\d+)?)\s*[,;\s]\s*([+-]?\d+(?:\.\d+)?)$/)
  if(pair)return coordinate(+pair[1],+pair[2])
  try{
    const url=new URL(s)
    if(!/^https?:$/.test(url.protocol)||!/(^|\.)(openstreetmap\.org|osm\.org)$/i.test(url.hostname))return
    const a=url.searchParams
    for(const [lat,lon] of [['mlat','mlon'],['lat','lon']]){
      if(a.get(lat)?.trim()&&a.get(lon)?.trim())return coordinate(+a.get(lat),+a.get(lon))
    }
    const hash=url.hash.match(/map=[\d.]+\/(-?[\d.]+)\/(-?[\d.]+)/)
    if(hash)return coordinate(+hash[1],+hash[2])
  }catch{}
}
