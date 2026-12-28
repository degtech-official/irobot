import {preview} from '../graphics/preview.js'
import {assemble,findPlaces} from '../io/world.js'
import {regional} from '../io/climate.js'
import {remember,saved} from '../io/atlas.js'
import {parsePlace,coordinate} from '../geo/places.js'
import {icon} from './panels.js'
import {slot} from '../io/session.js'
import {district,areas,areaName} from '../core/city.js'

const coords=p=>p.lat.toFixed(5)+', '+p.lon.toFixed(5)
const seeds=areas.map(a=>({...coordinate(a.lat,a.lon),name:areaName(a),city:a.city}))
const html=`
<div class="world-head"><h1 id="world-title">Свой район</h1>
<button id="shelf">${icon('city')}<span></span></button>
<button class="close" id="back" aria-label="Закрыть">${icon('close')}</button></div>
<div class="world-body">
<div class="finder">
<form><input type="search" autocomplete="off" maxlength="160" placeholder="Адрес, координаты или ссылка OSM" aria-label="Город, адрес, координаты или ссылка OpenStreetMap">
<button type="submit" aria-label="Найти"><svg aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/></svg></button></form>
<div id="results" hidden></div></div>
<div class="locator">
<canvas tabindex="0" aria-label="Передвигайте карту мышью, стрелками или пальцем. Нажмите на место, чтобы выбрать центр района."></canvas>
<div class="world-scale"><button id="larger" aria-label="Приблизить">${icon('plus')}</button><button id="smaller" aria-label="Отдалить">${icon('minus')}</button>
<button id="frame" aria-label="Район целиком" title="Район целиком">${icon('fit')}</button></div>
<button id="tile-state" type="button" hidden></button>
<div class="cartography"><a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>
</div>
<div class="world-foot">
<div><strong id="center"></strong><small id="instruction">Двигайте карту, чтобы выбрать участок 1,44 × 0,78 км</small></div>
<button id="play-here"><span>Играть здесь</span>${icon('arrow')}</button>
</div>
</div>
<div id="saved-places" hidden></div>
<div role="status" id="world-status" hidden></div>`

export function explore(profile,play,builtIn){
  const dlg=document.createElement('dialog')
  dlg.className='explorer';dlg.setAttribute('aria-labelledby','world-title')
  dlg.innerHTML=html
  document.body.append(dlg)
  const $=s=>dlg.querySelector(s)
  const canvas=$('canvas'),results=$('#results'),input=$('input'),status=$('#world-status')
  if(innerWidth<540||innerHeight<480)input.placeholder=innerWidth<362||innerHeight<480?'Место или ссылка OSM':'Место, координаты, OSM'
  const book=$('#saved-places'),start=$('#play-here'),places=profile.places
  start.disabled=true
  const initial=places.find(p=>p.id===profile.area)||seeds[profile.area]||seeds[0]
  let selected=initial,center,job,search,lookup=[],busy=false,prevState,editing=false
  function fallback(p){
    return prevState==='error'&&!places.some(q=>q.id===p.id)?seeds.findIndex(s=>s.id===p.id):-1
  }
  function action(){
    start.disabled=busy||!center&&!editing
    const area=center?fallback(center):-1
    $('#play-here span').textContent=editing?'Найти на карте':center&&profile.runs[slot(0,area>=0?area:center.id)]?'Продолжить':'Играть здесь'
  }
  function report(msg=''){
    status.textContent=msg;status.hidden=!msg
  }
  function change(p,state){
    if(!p||busy)return
    if(center?.id!==p.id)report()
    if(!editing&&center&&center.id!==p.id&&!selected.name)input.value=''
    const changed=state!==prevState||center?.id!==p.id
    prevState=state
    center=p;action()
    const saved=places.find(q=>q.id===p.id)
    const close=Math.abs(selected.lat-p.lat)<.006&&Math.abs(selected.lon-p.lon)*Math.cos(p.lat*Math.PI/180)<.011
    const title=saved?.name||close&&selected.name
    $('#center').textContent=title||coords(p)
    $('#center').title=coords(p)
    $('#instruction').textContent=title?coords(p)+' · 1,44 × 0,78 км':'Двигайте карту, чтобы выбрать участок 1,44 × 0,78 км'
    if(changed){
      const note=$('#tile-state')
      const cached=fallback(p)>=0||saved
      note.textContent=state==='error'?(cached?'Локальная карта · обновить':'Карта не загрузилась · повторить'):'Загружаем карту…'
      note.hidden=state==='ready';note.className=state;note.disabled=state!=='error'
    }
  }
  const map=preview(canvas,change)
  function hide(){
    results.hidden=true
    search?.abort()
    $('form').removeAttribute('aria-busy')
  }
  function jump(place){
    selected=place;editing=false
    hide();report();input.blur()
    input.value=place.name||coords(place)
    center=undefined;start.disabled=true
    map.set(place)
    canvas.focus({preventScroll:true})
  }
  function row(container,p,subtitle,fn,tag){
    const button=document.createElement('button')
    button.innerHTML=icon('pin')+'<span><b></b><small></small></span>'+(tag?'<em></em>':'')+icon('next')
    button.querySelector('b').textContent=p.name
    button.querySelector('small').textContent=subtitle
    if(tag)button.querySelector('em').textContent=tag
    button.onclick=fn
    container.append(button)
  }
  function toggle(){
    const library=book.hidden
    hide();report()
    $('.world-body').hidden=library
    book.hidden=!library
    $('#world-title').textContent=library?'Мои районы':'Свой район'
    $('#shelf span').textContent=library?'К карте':'Мои районы · '+places.length
    if(library){
      book.replaceChildren()
      for(const p of places){
        const g=profile.runs[slot(0,p.id)]?.game
        const caption=(p.city?p.city+' · ':'')+coords(p)
        const tag=g?'День '+g.day:'Рекорд '+profile.records[p.id]
        row(book,p,caption,()=>run(p),tag)
      }
    }else map.set(center||initial)
  }
  function close(){
    job?.abort();hide();map.stop();dlg.close();dlg.remove()
  }
  function lock(value){
    busy=value
    dlg.classList.toggle('waiting',value)
    for(const node of dlg.querySelectorAll('button:not(#back),input'))node.disabled=value
    canvas.inert=value
  }
  async function run(p){
    if(busy||!p)return
    const area=fallback(p)
    if(area>=0){close();builtIn(area);return}
    hide();report();lock(true)
    const controller=job=new AbortController(),{signal}=controller
    const text=$('#play-here span')
    text.textContent='Готовим район'
    const found=places.find(q=>q.id===p.id)
    try{
      let source=found&&(district(p.id)?.source??await saved(p.id).catch(()=>null))
      let stored=true
      if(!source||!source.raw.beach&&navigator.onLine){
        const previous=source
        const label=$('#center').textContent
        const name=found?.name||(selected.name===label?label:'')
        const city=found?.city||(name?selected.city:'')
        const next=await assemble({...p,name,city},signal,(n,m)=>{
          if(!signal.aborted)text.textContent=n===m?'Строим пути':'Карта '+n+' / '+m
        }).catch(e=>{if(!previous)throw e})
        if(next){
          // Keep the node and edge IDs used by the saved game.
          if(previous&&profile.runs[slot(0,p.id)]){
            const {beach,cycles}=next.raw
            source={...previous,raw:{...previous.raw,beach,cycles}}
          }else source=next
        }
        if(signal.aborted)return
        await regional(source.meta)
        if(signal.aborted)return
        try{await remember(source)}catch{stored=false}
      }
      if(signal.aborted)return
      close();play(source,stored)
    }catch(e){
      if(signal.aborted)return
      controller.abort()
      const index=found?-1:seeds.findIndex(s=>s.id===p.id)
      if(index>=0){close();builtIn(index);return}
      lock(false)
      action()
      const reason={
        sparse:'Здесь мало связанных улиц и домов. Сдвиньте рамку ближе к жилым кварталам.',
        dense:'Для игры здесь слишком много объектов. Выберите соседний квартал.',
        geometry:'Не удалось собрать район. Попробуйте соседний участок.'
      }[e.message]
      report(reason||'Не удалось загрузить карту. Проверьте соединение или откройте сохранённый район.')
      map.retry()
    }
  }
  $('form').onsubmit=async e=>{
    e.preventDefault()
    hide();report()
    const q=input.value.trim()
    if(!q){input.focus();return}
    const direct=parsePlace(q)
    if(direct){jump(direct);return}
    if(/^(https?:|[-+.,;\d\s]+$)/i.test(q)){
      report('Вставьте широту и долготу или ссылку OSM с координатами карты.')
      return
    }
    const controller=search=new AbortController()
    $('form').setAttribute('aria-busy','true')
    try{
      const data=await findPlaces(q,controller.signal)
      if(controller.signal.aborted)return
      lookup=data
      if(!data.length){report('Ничего не найдено. Уточните город и улицу.');return}
      results.replaceChildren()
      for(const p of data)row(results,p,p.detail||coords(p),()=>jump(p))
      results.hidden=false
    }catch(e){
      if(!controller.signal.aborted)report(e.message==='slow'?'Подождите секунду и повторите поиск.':'Поиск временно недоступен. Можно выбрать точку на карте или ввести координаты.')
    }finally{
      if(controller===search)$('form').removeAttribute('aria-busy')
    }
  }
  input.oninput=()=>{hide();report();editing=!!input.value.trim();action()}
  input.onkeydown=e=>{
    if(e.key==='ArrowDown'&&!results.hidden){e.preventDefault();results.firstElementChild?.focus()}
    if(e.key==='Enter'&&!results.hidden){e.preventDefault();jump(lookup[0])}
  }
  results.onkeydown=e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling
      ;(next||input).focus()
    }
  }
  dlg.onpointerdown=e=>{
    if(!e.target.closest('.finder'))hide()
    if(!busy&&editing&&e.target.closest('.locator')){
      input.value='';editing=false;action()
    }
  }
  $('#larger').onclick=()=>map.zoom(1.65)
  $('#smaller').onclick=()=>map.zoom(1/1.65)
  $('#frame').onclick=()=>map.zoom(0)
  $('#tile-state').onclick=()=>map.retry()
  start.onclick=()=>editing?$('form').requestSubmit():run(center)
  $('#back').onclick=close
  $('#shelf').hidden=!places.length;$('#shelf span').textContent='Мои районы · '+places.length
  $('#shelf').onclick=toggle
  dlg.oncancel=e=>{e.preventDefault();if(!results.hidden)hide();else if(!book.hidden&&!busy)toggle();else close()}
  dlg.onclick=e=>{
    if(e.target!==dlg)return
    const r=dlg.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  }
  dlg.showModal()
  map.set(initial)
  if(!navigator.onLine&&places.length)toggle()
}
