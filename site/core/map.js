export const X=[82,246,423,598,760,922,1164,1338],Y=[76,203,342,482,613],W=1420,H=690
export const id=(x,y)=>8*y+x, points=Y.flatMap(y=>X.map(x=>({x,y}))), N=points.length
export const bridges=[1,3], roads=[]
const D=new Float64Array(N*N).fill(Infinity),next=new Int16Array(N*N).fill(-1)
export const distance=(i,j)=>D[i*N+j]
function edge(a,b) {
  const p=points[a],q=points[b],w=Math.hypot(q.x-p.x,q.y-p.y)
  D[a*N+b]=D[b*N+a]=w
  next[a*N+b]=b; next[b*N+a]=a
  roads.push([a,b])
}
for(let a=0;a<N;a++){
  D[a*N+a]=0
  const x=a%8,y=a>>3
  if(x<7&&(x!==5||bridges.includes(y))&&a!==id(0,2)&&a!==id(3,3)) edge(a,a+1)
  if(y<4&&a!==id(2,3)&&a!==id(4,0)) edge(a,a+8)
}
for(let k=0;k<N;k++) for(let i=0;i<N;i++) for(let j=0;j<N;j++){
  const d=distance(i,k)+distance(k,j)
  if(d<D[i*N+j]){D[i*N+j]=d;next[i*N+j]=next[i*N+k]}
}
export function path(a,b){
  const r=[]
  while(a!==b){a=next[a*N+b];r.push(a)}
  return r
}
export const diners=[id(2,1),id(5,3),id(6,1),id(1,3),id(4,2),id(7,4),id(2,0),id(0,1)]
export const start=id(3,2)
