import test from 'node:test'
import assert from 'node:assert/strict'
import {create,build} from '../site/core/game.js'
import {info,chooser,goal,dayTitle} from '../site/ui/panels.js'
import {load} from '../site/io/session.js'
test('В подсказках и карточках остаются только доступные механики',()=>{
  for(const mode of [0,1,2,3,4,5]){
    const p={...load(),mode},g=create(111,mode)
    const panel=info(g,p),help=panel.help()[1],shop=panel.shop(g.diners[0])[1]
    if(mode===1){
      assert(!/лини[ияю]/i.test(help+shop+panel.end(false)[1]))
      assert.doesNotMatch(help,/Клавиш.*Q —/)
    }else assert.match(help,/Проложите линию/)
    if(mode===1||mode===2){
      assert.doesNotMatch(shop,/data-a="connect"/)
      assert.doesNotMatch(panel.fleet()[1]+help,/purchase|fill|pickTransfer|R — |B — |Расширяйте сеть/)
    }else assert.match(shop,/data-a="connect"/)
    if(mode){
      const start=chooser(p).body
      assert(start.includes(goal(mode)))
      assert(start.includes(['','Челябинск','Санкт-Петербург','Москва','Владивосток','Новосибирск'][mode]))
      assert(goal(mode).endsWith(mode===4?'4 дня':mode===5?'3 дня':'1 день'))
    }
  }
})
test('Стоимость комплектования базы учитывает остаток бюджета',()=>{
  const g=create(11,3),p=info(g,{})
  assert(build(g,1))
  assert.match(p.fleet(1)[1],/Купить 4 роботов за 4.000 ₽/)
  g.cash=2100
  assert.match(p.fleet(1)[1],/Купить 2 роботов за 2.000 ₽/)
  g.cash=995
  assert.doesNotMatch(p.fleet(1)[1],/purchase|fill/)
})

test('Календарь, прогноз, помощь и временные объезды следуют состоянию игры',()=>{
  const g=create(173),p=info(g,{})
  assert.match(p.help()[1],/Один день — один месяц/)
  assert.match(p.objective()[1],/25% быстрее/)
  g.day=6
  assert.match(p.upgrade()[1],/Декабрь · 53 заказа/)
  g.day=7
  assert.equal(dayTitle(g),'День 7 · Декабрь')
  assert.match(p.objective()[1],/С Новым годом/)
  assert.match(p.help()[1],/16 с/)
  g.driftUntil=90;g.closed=4;g.slickUntil=60
  const screen=p.objective()[1]
  assert.match(screen,/Гололёд · ещё 8 с/);assert.match(screen,/Сугроб · ещё 12 с/)
  assert.doesNotMatch(screen,/Ремонт/)
  g.perks.grip=1
  assert.match(p.help()[1],/10 с/);assert.match(p.objective()[1],/28%/)
  g.day=8
  assert.doesNotMatch(p.objective()[1],/С Новым годом/)
  g.driftUntil=0;g.closed=-1
  g.day=10
  assert.match(p.objective()[1],/Лужи · ещё 8 с/)
  const winter=create(8,5)
  assert.equal(dayTitle(winter,true),'Дек · 1/3')
  assert.match(info(null,{mode:5}).help()[1],/16 с/)
  assert.match(info(null,{mode:2}).help()[1],/36 с/)
})
test('Справка учитывает сенсорное управление и кнопку Android',()=>{
  const guide=controls=>info(null,{mode:2,area:0},controls).help()[1]
  const android=guide('android'),touch=guide('touch'),desktop=guide()
  for(const text of [android,touch]){
    assert.match(text,/Жесты и карта.*два пальца/)
    assert.doesNotMatch(text,/Клавиши|Пробел|Esc|клавишей F/)
  }
  assert.match(android,/«Назад».*меню смены.*на этом устройстве/)
  assert.doesNotMatch(android,/браузере/)
  assert.match(touch,/крестиком.*в этом браузере/)
  assert.match(desktop,/Клавиши и карта.*Q — линия.*клавишей F/)
})
