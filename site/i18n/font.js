export let face='Golos, sans-serif'
export function selectFace(code){
  const cjk=code==='ja'?'GameJapanese, GameChinese':'GameChinese, GameJapanese'
  face='Golos, GameArabic, GameHindi, '+cjk+', sans-serif'
}
