import test from 'node:test'
import assert from 'node:assert/strict'
import {create,build} from '../site/core/game.js'
import {info,chooser,goal} from '../site/ui/panels.js'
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
