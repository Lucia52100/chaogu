import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const outDir = path.resolve('public/images/life')
await mkdir(outDir, { recursive: true })

const items = [
  ['study-1', 'brass desk lamp', '黄铜台灯'],
  ['study-2', 'home bookshelves wall books', '整墙书架'],
  ['study-3', 'wooden writing desk room', '宽面书桌'],
  ['rest-1', 'round wooden coffee table living room', '圆角茶几'],
  ['rest-2', 'linen bed white bedroom', '亚麻床品'],
  ['rest-3', 'leather armchair interior', '旧皮阅读椅'],
  ['home-1', 'ceramic vase flowers still life', '粗陶花瓶'],
  ['home-2', 'woven rug living room', '手织地毯'],
  ['home-3', 'paper lantern lamp room', '纸灯'],
  ['green-1', 'Monstera deliciosa potted plant', '龟背竹'],
  ['green-2', 'cactus in pot windowsill', '窗台仙人掌'],
  ['green-3', 'indoor houseplants window garden', '窗边绿植角'],
  ['hobby-1', 'vintage 35mm film camera', '胶片相机'],
  ['hobby-2', 'vinyl record player turntable', '黑胶唱机'],
  ['hobby-3', 'pour over coffee dripper', '手冲咖啡组'],
]

const strip = (s = '') => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const credits = []

for (const [id, query, zh] of items) {
  let chosen = null
  for (let attempt = 0; attempt < 2 && !chosen; attempt++) {
    const api = new URL('https://commons.wikimedia.org/w/api.php')
    api.search = new URLSearchParams({
      action: 'query', format: 'json', origin: '*',
      generator: 'search', gsrnamespace: '6', gsrlimit: '16',
      gsrsearch: `${query} filetype:bitmap`,
      prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: '720',
    }).toString()
    try {
      const res = await fetch(api, { headers: { 'User-Agent': 'HonglvZhijian/0.3 (local game asset fetch)' } })
      if (!res.ok) throw new Error(`Commons ${res.status}`)
      const data = await res.json()
      const pages = Object.values(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index)
      chosen = pages.find((p) => {
        const ii = p.imageinfo?.[0]
        return ii && /image\/jpeg/.test(ii.mime ?? '') && ii.width >= 500 && ii.height >= 350
      })
    } catch (error) {
      console.warn(id, 'search retry', error.message)
    }
    if (!chosen) await wait(600)
  }
  if (!chosen) { console.warn('NO RESULT', id, query); continue }
  const info = chosen.imageinfo[0]
  const target = info.thumburl || info.url
  try {
    const image = await fetch(target, { headers: { 'User-Agent': 'HonglvZhijian/0.3 (local game asset fetch)' } })
    if (!image.ok) throw new Error(`image ${image.status}`)
    const bytes = Buffer.from(await image.arrayBuffer())
    await writeFile(path.join(outDir, `${id}.jpg`), bytes)
    const meta = info.extmetadata ?? {}
    credits.push({
      id, zh, file: `/images/life/${id}.jpg`,
      title: strip(chosen.title),
      artist: strip(meta.Artist?.value) || 'Wikimedia Commons contributor',
      license: strip(meta.LicenseShortName?.value) || 'See source page',
      licenseUrl: meta.LicenseUrl?.value || '',
      source: info.descriptionurl,
    })
    console.log('OK', id, bytes.length, strip(chosen.title))
  } catch (error) {
    console.warn('DOWNLOAD FAILED', id, error.message)
  }
  await wait(500)
}

await writeFile(path.join(outDir, 'credits.json'), JSON.stringify(credits, null, 2))
console.log('DONE', credits.length, '/', items.length)
