import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
const root=new URL('../site/',import.meta.url)
const read=name=>readFileSync(new URL(name,root),'utf8')
test('Одна версия страницы, сервиса обновления и манифеста',()=>{
  const {version}=JSON.parse(read('site-version.json'))
  assert.match(version,/^\d+\.\d+\.\d+$/)
  assert.ok(read('sw.js').includes("const BUILD='"+version+"'"))
  assert.ok(read('index.html').includes('data-release="'+version+'"'))
})
test('В автономной сборке есть все игровые модули, стили и ресурсы',()=>{
  const list=[...read('sw.js').split('const files=[')[1].split(']')[0].matchAll(/'\.\/([^']*)'/g)].map(m=>m[1])
  const assets=readdirSync(root,{recursive:true}).map(s=>s.replaceAll('\\','/')).filter(name=>
    /\.(html|js|css|svg|webp|ttf|woff2|mp3|wav|bin)$/.test(name)&&!name.startsWith('classic/')&&name!=='sw.js')
  assert.deepEqual(list.sort(),['',...assets].sort())
})
