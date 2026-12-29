import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {stage} from '../android/stage.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
test('Android собирается с автономной игрой и общей политикой конфиденциальности',()=>{
  const work=mkdtempSync(join(tmpdir(),'irobot-stage-'))
  try{
    const out=join(work,'assets')
    stage(out)
    const list=readdirSync(out,{recursive:true}).map(s=>s.replaceAll('\\','/'))
    for(const f of ['index.html','android.js','android.css','atlas/climate.bin','atlas/novosibirsk.js',
      'graphics/worker.js','geo/worker.js','ui/app.js','assets/sound/rush.mp3','assets/GolosText.ttf'])assert.ok(list.includes(f),f)
    assert.equal(list.filter(f=>f.startsWith('classic/')||/\b(sw\.js|site-version\.json|share\.jpg|.*\.p12|.*\.dpapi)$/.test(f)).length,0)
    const html=readFileSync(join(out,'index.html'),'utf8')
    assert.match(html,/<html data-android /)
    assert.match(html,/<script type="module" src="\.\/android\.js">/)
    assert.doesNotMatch(html,/<script[^>]+https?:|\/_dt\/|\{\{\w+\}\}/)
    assert.ok(html.indexOf('<dialog aria-labelledby="title">')<html.indexOf('<dialog id="about"'))
    const text=read('site/privacy/index.html').split('<article>')[1].split('</article>')[0]
    assert.ok(html.includes(text.replaceAll('h2>','h3>')))
    for(const contact of ['photon.komoot.io','tiles.openfreemap.org','irobot.sknt.ru','github.com/degtech-official/irobot/issues'])
      assert.ok(text.includes(contact))
    for(const [,asset] of html.matchAll(/(?:href|src)="\.\/([^"]+)"/g))assert.ok(list.includes(asset),asset)
  }finally{rmSync(work,{recursive:true,force:true})}
})
test('Разрешение игры только на интернет, без доступа к файлам и геолокации',()=>{
  const xml=read('android/AndroidManifest.xml'),java=read('android/src/GameActivity.java')
  assert.deepEqual([...xml.matchAll(/<uses-permission android:name="([^"]+)"/g)].map(m=>m[1]),['android.permission.INTERNET'])
  assert.match(xml,/android:usesCleartextTraffic="false"/)
  assert.match(xml,/android:allowBackup="false"/)
  assert.doesNotMatch(java,/addJavascriptInterface|setWebContentsDebuggingEnabled\(true\)/)
  for(const name of ['AllowFileAccess','AllowContentAccess','GeolocationEnabled'])assert.ok(java.includes('set'+name+'(false)'))
})
