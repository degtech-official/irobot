import {at,dot,box,seg,gradient,TAU} from './paint.js'

const clothes=['#507d74','#79a654','#b74e40','#8895a4','#4074bb','#dfa342','#237d96','#bb4468','#77695d','#414959','#724e87','#328562']
const denim=['#465c70','#303444','#63514d','#284864','#373938']
const summer=['#149782','#69b859','#f56950','#479acc','#3272ba','#f7b530','#41accd','#ef5e8e','#fff4d8','#394e75','#b77fcc','#24aa89']
const autumn=['#9b5535','#768343','#9e3341','#566e87','#2d5674','#d49434','#37726a','#a64354','#b58d67','#6e6055','#6a436a','#346458']
const spring=['#42ae94','#94be4f','#e97466','#7b94bf','#5d8dde','#f6bd63','#32aeb4','#e885a5','#c1ab82','#687996','#9783c6','#68ab6b']
const winter=['#387168','#728446','#b72631','#53658a','#2e5696','#e59e33','#1d6371','#af325e','#8d665a','#343c56','#704a83','#276053']
const uniforms={summer,autumn,spring,swim:summer}
const outfits={}
// A pedestrian keeps the same clothes throughout a shift, even when the camera turns.
export function outfit(cal,id,shop,rain){
  const kind=cal?.wear??cal?.season??(rain?'autumn':'city')
  const key=cal?.holiday&&kind==='winter'?'holiday':kind
  const group=outfits[key]??=[],i=id%60+(shop?60:0)
  if(group[i])return group[i]
  const cold=key==='winter'||key==='holiday',fall=key==='autumn',warm=key==='summer',mild=key==='spring'
  const festive=key==='holiday'&&(shop||id%3!==0)
  const palette=cold?winter:uniforms[key]??clothes
  const coat=shop?'#ee6224':palette[id%palette.length]
  const accent=festive?id%2?'#fdf7e4':'#18856c':clothes[(id+3)%clothes.length]
  const swim=key==='swim',one=swim&&id%2===0
  const cap=(warm||swim)&&!shop&&id%3===0,hood=fall&&!shop&&id%2===0
  const hat=cold?(festive?'#da2539':clothes[(id+7)%clothes.length]):cap?accent:hood?coat:null
  const short=!shop&&(warm||swim||key==='city'&&id%3===0)
  const shorts=swim||warm&&!shop&&id%4!==2
  const pants=swim?one?coat:summer[(id+3)%summer.length]:warm&&id%3===1?'#b9a17f':denim[id%denim.length]
  const boots=cold||fall&&id%3!==0
  return group[i]={cold,fall,warm,mild,swim,one,festive,cap,hood,coat,accent,hat,short,shorts,pants,boots}
}

export function shoe(c,foot,a,id,fine,cos,boots){
  at(c,...foot)
  c.scale(1,cos);c.rotate(a)
  const color=boots?(id%2?'#754d36':'#373b46'):id%4===0?'#ab4b3b':id%4===1?'#ece7d9':'#303740'
  if(boots){
    box(c,-.084,-.068,.292,.137,.063,'#272c33')
    box(c,-.077,-.063,.279,.126,.058,color)
    if(fine){
      box(c,-.067,-.062,.129,.124,.05,'#363838')
      for(let j=0;j<3;j++)seg(c,.056+j*.023,-.034,.049+j*.023,.034,'#dabb88',.009)
    }
    c.restore()
    return
  }
  box(c,-.065,-.054,.253,.108,.053,color,fine?'#f1efe6':null,.012)
  if(fine){
    box(c,.084,-.044,.084,.088,.034,'#ffffff25')
    for(let i=0;i<3;i++)seg(c,.06+i*.018,-.028,.06+i*.018,.028,'#fff9',.008)
  }
  c.restore()
}
export function beanie(c,p,a,fine,color,holiday,lens){
  at(c,p[0],p[1]-.015*lens.sin)
  c.scale(1,1-lens.sin*.18)
  c.rotate(a)
  const rim=holiday?'#fffaf6':color
  dot(c,-.012,0,.135,rim,'#132b4829',.01)
  if(fine){
    for(let i=0;i<30;i++){
      const b=TAU*i/30,u=Math.cos(b),v=Math.sin(b)
      seg(c,-.012+u*.098,v*.098,-.012+u*.127,v*.127,'#2835461a',.007)
    }
  }
  dot(c,-.026,0,.111,gradient(c,-.075,-.115,.04,.16,color,'#233c55'),'#1a375217',.015)
  dot(c,-.037,0,.098,color)
  if(fine){
    for(let i=-1;i<2;i+=2){
      seg(c,-.106,i*.033,.013,i*.064,'#ffffff2e',.009)
      seg(c,-.07,i*.043,.047,i*.029,'#ffffff22',.007)
    }
  }
  const x=holiday?-.118:-.063
  dot(c,x+.01,.015,.057,'#30334632')
  dot(c,x,0,.054,holiday?'#fff':rim)
  dot(c,x-.01,-.013,.028,'#ffffff47')
  c.restore()
}

export function baseball(c,p,a,fine,color,lens){
  at(c,...p)
  c.scale(1,lens.cos);c.rotate(a)
  box(c,.025,-.091,.179,.182,.06,'#15263755')
  box(c,.025,-.09,.176,.18,.059,color)
  dot(c,-.014,0,.123,color)
  dot(c,-.014,0,.12,gradient(c,-.046,-.104,.063,.115,'#ffffff3b','#1c295736'))
  if(fine){
    for(let i=0;i<6;i++){
      const b=i*TAU/6+.43
      seg(c,-.014,0,-.014+Math.cos(b)*.115,Math.sin(b)*.115,'#27344533',.006)
    }
    dot(c,-.014,0,.018,'#fffae5')
    seg(c,.064,-.027,.064,.027,'#fffaee',.015)
  }
  c.restore()
}

export function hood(c,p,a,fine,color){
  at(c,...p,a)
  dot(c,-.042,0,.151,color,'#21345343',.013)
  dot(c,-.009,0,.132,gradient(c,-.066,-.147,.086,.13,'#fff2dc36','#1e21342b'))
  seg(c,.065,-.115,.097,-.038,color,.036)
  seg(c,.065,.115,.097,.038,color,.036)
  if(fine){
    seg(c,-.181,0,.066,0,'#1c233222',.011)
    seg(c,-.181,-.01,.066,-.01,'#fdfcef2e',.006)
    seg(c,.07,-.09,.088,.091,'#fff2d929',.011)
  }
  c.restore()
}
