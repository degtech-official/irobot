import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

const root=dirname(fileURLToPath(import.meta.url)),site=join(root,'../site')
const read=(dir,file)=>readFileSync(join(dir,file),'utf8')
const native=f=>read(root,'web/'+f)
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const info='<button id="info" data-label="about" data-tip="about" aria-label="Об игре" title="Об игре"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7v.5"/></svg></button>'

export function stage(out){
  const {version}=JSON.parse(read(site,'site-version.json'))
  const assets=read(site,'sw.js').split('const files=[')[1].split(']')[0]
  mkdirSync(out)
  for(const [,file] of assets.matchAll(/'\.\/([^']+)'/g)){
    if(file==='index.html'||file==='privacy/index.html')continue
    if(!/^(?:[\w-]+\/)*[\w-]+\.(js|css|mp3|wav|ttf|woff2|svg|webp|bin)$/.test(file))throw Error(file)
    const target=join(out,file)
    mkdirSync(dirname(target),{recursive:true})
    copyFileSync(join(site,file),target)
  }
  for(const f of ['android.js','android.css'])copyFileSync(join(root,'web',f),join(out,f))
  const privacy=read(site,'privacy/index.html').split('<article>')[1].split('</article>')[0].replaceAll('h2>','h3>')
  const about=native('about.html').replace('{{version}}',version)
    .replace('{{privacy}}',privacy).replace('{{font}}',escape(read(site,'assets/GolosText-OFL.txt')+'\n'+read(site,'assets/iRobot-OFL.txt')))
  const html=read(site,'index.html').replace('<html ','<html data-android ')
    .replace(/^<meta property="og:[^\n]*\n/gm,'')
    .replace('<script type="module" src="./ui/app.js">','<link rel="stylesheet" href="./android.css">\n<script type="module" src="./android.js">')
    .replace('<button data-a="screen"',info+'<button data-a="screen"')
    .replace('</body>',()=>about+'</body>')
  for(const key of ['data-android','data-release="'+version+'"','src="./android.js"','id="info"','id="privacy"'])
    if(!html.includes(key))throw Error('Missing '+key)
  writeFileSync(join(out,'index.html'),html)
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)stage(resolve(process.argv[2]))
