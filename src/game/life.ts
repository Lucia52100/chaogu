import type { ItemShelf, LifeCategory, LifeItemDef, LifeState, TraitId } from './types'

export const LIFE_CATEGORY_META: { id: LifeCategory; name: string; icon: string; hint: string }[] = [
  { id: 'food', name: '吃', icon: '🍚', hint: '早餐与正餐' },
  { id: 'wear', name: '穿', icon: '🧥', hint: '衣物与打理' },
  { id: 'home', name: '住', icon: '🛏️', hint: '房间与睡眠' },
  { id: 'move', name: '行', icon: '🚌', hint: '通勤与出门' },
]

export interface DailyPlan {
  id: string
  name: string
  priceFen: number
  gain: number
  blurb: string
}

export const DAILY_PLANS: Record<LifeCategory, DailyPlan[]> = {
  food: [
    { id: 'food-simple', name: '简单吃', priceFen: 1800, gain: 2, blurb: '两个菜，一碗饭。' },
    { id: 'food-balanced', name: '好好吃', priceFen: 3600, gain: 6, blurb: '有蛋白质，也有蔬菜。' },
    { id: 'food-fresh', name: '新鲜食材', priceFen: 5800, gain: 10, blurb: '当天买，当天做。' },
    { id: 'food-slow', name: '慢慢做', priceFen: 8600, gain: 14, blurb: '炖一锅，分两顿。' },
  ],
  wear: [
    { id: 'wear-wash', name: '洗晒旧衣', priceFen: 800, gain: 2, blurb: '干净就行。' },
    { id: 'wear-fresh', name: '换季基础款', priceFen: 2400, gain: 6, blurb: '舒服比显眼重要。' },
    { id: 'wear-tailor', name: '合身定制', priceFen: 5200, gain: 11, blurb: '改一次，穿很久。' },
    { id: 'wear-sharp', name: '认真打理', priceFen: 8800, gain: 15, blurb: '鞋面、外套、配饰都收拾好。' },
  ],
  home: [
    { id: 'home-tidy', name: '收拾整洁', priceFen: 1200, gain: 3, blurb: '桌面清空，地面扫净。' },
    { id: 'home-fresh', name: '换洗床品', priceFen: 2800, gain: 6, blurb: '一周一次，睡醒不粘床。' },
    { id: 'home-comfort', name: '添置日用', priceFen: 5600, gain: 10, blurb: '垃圾袋、香皂和备用灯泡。' },
    { id: 'home-rest', name: '整修房间', priceFen: 9600, gain: 15, blurb: '修好门把手，换个新灯泡。' },
  ],
  move: [
    { id: 'move-walk', name: '步行或单车', priceFen: 400, gain: 2, blurb: '不出远门。' },
    { id: 'move-transit', name: '公交地铁', priceFen: 1000, gain: 5, blurb: '按部就班，准时到站。' },
    { id: 'move-taxi', name: '打车出门', priceFen: 3400, gain: 10, blurb: '赶时间，省点力气。' },
    { id: 'move-flex', name: '舒适专车', priceFen: 6800, gain: 14, blurb: '留出休息的时间。' },
  ],
}

export const DEFAULT_PLANS: Record<LifeCategory, string> = {
  food: 'food-simple',
  wear: 'wear-wash',
  home: 'home-tidy',
  move: 'move-transit',
}

export const INITIAL_CARE: Record<LifeCategory, number> = {
  food: 38,
  wear: 38,
  home: 38,
  move: 38,
}

export type LifeItemCategory = ItemShelf

export interface LifeItem extends LifeItemDef {
  code: string
  category: LifeItemCategory
  bonus: number
  icon: string
}

export const LIFE_ITEMS: LifeItem[] = [
  { id: 'reading-lamp', code: 'S1', name: '黄铜台灯', category: 'study', shelf: 'study', priceFen: 62000, trait: 'research', points: 3, bonus: 3, blurb: '光线集中，桌面不再堆满东西。', image: './images/life/study-1.jpg', icon: '💡', x: -86, y: 0, z: -40, scale: 0.85 },
  { id: 'book-wall', code: 'S2', name: '整墙书架', category: 'study', shelf: 'study', priceFen: 128000, trait: 'research', points: 5, bonus: 5, blurb: '常用资料放到伸手够得着的地方。', image: './images/life/study-2.jpg', icon: '📚', x: 96, y: 0, z: -82, scale: 1.1 },
  { id: 'trading-desk', code: 'S3', name: '宽面书桌', category: 'study', shelf: 'study', priceFen: 98000, trait: 'research', points: 4, bonus: 4, blurb: '能摊开两张报表，也能放下一杯水。', image: './images/life/study-3.jpg', icon: '🪑', x: -108, y: 0, z: -44, scale: 1.05 },
  { id: 'coffee-table', code: 'R1', name: '圆角茶几', category: 'rest', shelf: 'rest', priceFen: 48000, trait: 'composure', points: 2, bonus: 2, blurb: '放茶、放书，也放腿。', image: './images/life/rest-1.jpg', icon: '☕', x: 2, y: 0, z: 36, scale: 0.9 },
  { id: 'linen-bed', code: 'R2', name: '亚麻床品', category: 'rest', shelf: 'rest', priceFen: 76000, trait: 'composure', points: 3, bonus: 3, blurb: '透气，平整，不粘身。', image: './images/life/rest-2.jpg', icon: '🛏️', x: 104, y: 0, z: 12, scale: 1.15 },
  { id: 'leather-chair', code: 'R3', name: '旧皮阅读椅', category: 'rest', shelf: 'rest', priceFen: 168000, trait: 'composure', points: 5, bonus: 5, blurb: '坐多久都不会乱动。', image: './images/life/rest-3.jpg', icon: '🪑', x: -112, y: 0, z: 54, scale: 1.05 },
  { id: 'kiln-vase', code: 'H1', name: '粗陶花瓶', category: 'homeware', shelf: 'homeware', priceFen: 22000, trait: 'composure', points: 1, bonus: 1, blurb: '空着也好看。', image: './images/life/home-1.jpg', icon: '🏺', x: 142, y: 0, z: -62, scale: 0.65 },
  { id: 'warm-rug', code: 'H2', name: '手织地毯', category: 'homeware', shelf: 'homeware', priceFen: 68000, trait: 'composure', points: 3, bonus: 3, blurb: '脚落下去，不会一激灵。', image: './images/life/home-2.jpg', icon: '🧶', x: 8, y: 0, z: 20, scale: 1.0 },
  { id: 'paper-lantern', code: 'H3', name: '纸灯', category: 'homeware', shelf: 'homeware', priceFen: 35000, trait: 'composure', points: 2, bonus: 2, blurb: '光散得开，晚上不刺眼。', image: './images/life/home-3.jpg', icon: '🏮', x: -52, y: 138, z: -92, scale: 0.8, glow: true },
  { id: 'monstera', code: 'G1', name: '龟背竹', category: 'green', shelf: 'green', priceFen: 18000, trait: 'fortune', points: 1, bonus: 1, blurb: '每周浇一次，别太殷勤。', image: './images/life/green-1.jpg', icon: '🪴', x: -144, y: 0, z: -68, scale: 0.9 },
  { id: 'window-cactus', code: 'G2', name: '窗台仙人掌', category: 'green', shelf: 'green', priceFen: 4500, trait: 'fortune', points: 1, bonus: 1, blurb: '少浇水，多晒太阳。', image: './images/life/green-2.jpg', icon: '🌵', x: -34, y: 0, z: -92, scale: 0.55 },
  { id: 'window-garden', code: 'G3', name: '窗边绿植角', category: 'green', shelf: 'green', priceFen: 39000, trait: 'fortune', points: 2, bonus: 2, blurb: '薄荷、罗勒和一盆常春藤。', image: './images/life/green-3.jpg', icon: '🌿', x: 146, y: 0, z: 64, scale: 1.05 },
  { id: 'film-camera', code: 'F1', name: '胶片相机', category: 'hobby', shelf: 'hobby', priceFen: 88000, trait: 'fortune', points: 2, bonus: 2, blurb: '按下快门之前，先想清楚要拍什么。', image: './images/life/hobby-1.jpg', icon: '📷', x: 28, y: 0, z: 78, scale: 0.7 },
  { id: 'vinyl-player', code: 'F2', name: '黑胶唱机', category: 'hobby', shelf: 'hobby', priceFen: 145000, trait: 'fortune', points: 3, bonus: 3, blurb: '放完一面，再翻另一面。', image: './images/life/hobby-2.jpg', icon: '🎧', x: 80, y: 92, z: -58, scale: 0.85, glow: true },
  { id: 'coffee-set', code: 'F3', name: '手冲咖啡组', category: 'hobby', shelf: 'hobby', priceFen: 42000, trait: 'fortune', points: 2, bonus: 2, blurb: '手稳一点，水流细一点。', image: './images/life/hobby-3.jpg', icon: '☕', x: -36, y: 0, z: 58, scale: 0.8 },
]

export const LIFE_ITEM_BY_ID: Record<string, LifeItem> = Object.fromEntries(LIFE_ITEMS.map((item) => [item.id, item]))

export const LIFE_CATEGORIES: { id: LifeItemCategory; name: string; icon: string; blurb: string }[] = [
  { id: 'study', name: '书房', icon: '📚', blurb: '学习、研究、做计划。' },
  { id: 'rest', name: '客厅', icon: '🛋️', blurb: '休息、会客、放空。' },
  { id: 'homeware', name: '布置', icon: '🏮', blurb: '让房间更像一个住处。' },
  { id: 'green', name: '绿植', icon: '🪴', blurb: '窗边和墙角的一点活气。' },
  { id: 'hobby', name: '兴趣', icon: '📷', blurb: '周末用得上的东西。' },
]

export const OVERALL_LEVELS = [
  { threshold: 0, name: '刚搬进来' },
  { threshold: 5, name: '添了几件东西' },
  { threshold: 12, name: '住得舒服' },
  { threshold: 22, name: '像自己的家' },
  { threshold: 34, name: '可以招待朋友' },
  { threshold: 48, name: '打算长住' },
]

const LEGACY_ITEM_MAP: Record<string, string> = {
  'warm-coffee': 'coffee-set', 'warm-lamp': 'reading-lamp', 'warm-tea': 'coffee-set', 'warm-cookie': 'coffee-set', 'warm-noodle': 'coffee-table',
  'taste-sunflower': 'monstera', 'taste-aroma': 'paper-lantern', 'taste-projector': 'film-camera', 'taste-desk': 'trading-desk', 'taste-studio': 'book-wall',
  'fun-video': 'film-camera', 'fun-picnic': 'warm-rug', 'fun-gamepad': 'vinyl-player', 'fun-boardgame': 'vinyl-player',
  'rest-pillow': 'linen-bed', 'rest-rocking': 'leather-chair', 'rest-bed': 'linen-bed',
  'companion-postcard': 'film-camera', 'companion-meal': 'coffee-table', 'companion-scarf': 'coffee-table', 'companion-ticket': 'film-camera',
}

function clampCare(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

export function normalizeLife(raw: Partial<LifeState> | undefined): LifeState {
  const source = raw && typeof raw === 'object' ? raw : {}
  const plans: Record<LifeCategory, string> = { ...DEFAULT_PLANS }
  for (const meta of LIFE_CATEGORY_META) {
    const chosen = source.plans?.[meta.id]
    if (DAILY_PLANS[meta.id].some((plan) => plan.id === chosen)) plans[meta.id] = chosen as string
  }
  const care: Record<LifeCategory, number> = { ...INITIAL_CARE }
  for (const meta of LIFE_CATEGORY_META) care[meta.id] = clampCare(source.care?.[meta.id] ?? INITIAL_CARE[meta.id])
  const owned: string[] = []
  for (const oldId of Array.isArray(source.itemsOwned) ? source.itemsOwned : []) {
    const mapped = LIFE_ITEM_BY_ID[oldId] ? oldId : LEGACY_ITEM_MAP[oldId]
    if (mapped && !owned.includes(mapped)) owned.push(mapped)
  }
  const result: LifeState = {
    walletFen: Math.max(0, Math.round(Number(source.walletFen) || 0)),
    itemsOwned: owned,
    placedIds: (Array.isArray(source.placedIds) ? source.placedIds : owned).filter((id) => owned.includes(id)),
    lifetimeWithdrawnFen: Math.max(0, Math.round(Number(source.lifetimeWithdrawnFen) || 0)),
    lifetimeSpentFen: Math.max(0, Math.round(Number(source.lifetimeSpentFen) || 0)),
    gamesPlayed: Math.max(0, Math.round(Number(source.gamesPlayed) || 0)),
    bestLifeLevel: Math.max(0, Math.round(Number(source.bestLifeLevel) || 0)),
    plans,
    care,
    lastBill: source.lastBill ?? null,
  }
  return result
}

export const INITIAL_LIFE: LifeState = normalizeLife(undefined)

export interface TraitDef {
  id: TraitId
  name: string
  blurb: string
  thresholds: number[]
  levels: string[]
}

export const TRAIT_DEFS: TraitDef[] = [
  { id: 'research', name: '研究力', blurb: '书房和日常状态带来的研究点。', thresholds: [0, 4, 8, 12, 16], levels: ['凭感觉', '会看公告', '能读财报', '先做功课', '研究型'] },
  { id: 'composure', name: '定力', blurb: '休息与居住的舒适度，降低每天的生活开销。', thresholds: [0, 4, 8, 12, 16], levels: ['容易着急', '照着计划', '拿得住', '有耐心', '情绪稳定'] },
  { id: 'fortune', name: '手气', blurb: '绿植与兴趣带来的小机会，偶尔会省下一次研究点。', thresholds: [0, 4, 8, 12, 16], levels: ['一般', '小顺', '顺手', '常遇好事', '欧气十足'] },
]

export interface TraitProgress {
  id: TraitId
  name: string
  blurb: string
  score: number
  level: number
  levelName: string
  nextThreshold: number | null
  progressPct: number
}

export interface LifeBonuses {
  researchPoints: number
  costDiscountPct: number
  luckChancePct: number
  allCareWell: boolean
}

export interface LifeOverview {
  totalScore: number
  overallLevel: number
  overallName: string
  overallBlurb: string
  nextOverallThreshold: number | null
  overallProgressPct: number
  traits: TraitProgress[]
  bonuses: LifeBonuses
  ownedCount: number
  itemsTotal: number
}

export function traitScores(life: LifeState): Record<TraitId, number> {
  const itemScores: Record<TraitId, number> = { research: 0, composure: 0, fortune: 0 }
  for (const itemId of life.itemsOwned) {
    const item = LIFE_ITEM_BY_ID[itemId]
    if (item) itemScores[item.trait] += item.points
  }
  return {
    research: itemScores.research + Math.round(life.care.food * 0.05 + life.care.move * 0.03 + life.care.home * 0.02),
    composure: itemScores.composure + Math.round(life.care.home * 0.06 + life.care.wear * 0.04),
    fortune: itemScores.fortune + Math.round(life.care.food * 0.03 + life.care.wear * 0.03 + life.care.home * 0.04 + life.care.move * 0.02),
  }
}

export function lifeBonuses(life: LifeState): LifeBonuses {
  const scores = traitScores(life)
  return {
    researchPoints: Math.min(3, Math.floor(scores.research / 6)),
    costDiscountPct: Math.min(30, Math.floor(scores.composure * 0.7)),
    luckChancePct: Math.min(55, Math.round(scores.fortune * 3)),
    allCareWell: LIFE_CATEGORY_META.every((meta) => life.care[meta.id] >= 60),
  }
}

function levelForScore(thresholds: number[], score: number): number {
  let level = 0
  for (let i = 0; i < thresholds.length; i += 1) {
    if (score >= thresholds[i]) level = i
  }
  return level
}

export function overallLevelForScore(score: number): number {
  return levelForScore(OVERALL_LEVELS.map((level) => level.threshold), score)
}

export function lifeOverview(life: LifeState): LifeOverview {
  const scores = traitScores(life)
  const traits: TraitProgress[] = TRAIT_DEFS.map((def) => {
    const score = scores[def.id]
    const level = levelForScore(def.thresholds, score)
    const nextThreshold = level + 1 < def.thresholds.length ? def.thresholds[level + 1] : null
    const currentThreshold = def.thresholds[level]
    const span = nextThreshold !== null ? nextThreshold - currentThreshold : 1
    return {
      id: def.id,
      name: def.name,
      blurb: def.blurb,
      score,
      level,
      levelName: def.levels[level],
      nextThreshold,
      progressPct: nextThreshold !== null ? Math.max(0, Math.min(100, ((score - currentThreshold) / span) * 100)) : 100,
    }
  })
  const totalScore = (Object.values(scores) as number[]).reduce((sum, score) => sum + score, 0)
  const overallLevel = overallLevelForScore(totalScore)
  const overall = OVERALL_LEVELS[overallLevel]
  const nextOverallThreshold = overallLevel + 1 < OVERALL_LEVELS.length ? OVERALL_LEVELS[overallLevel + 1].threshold : null
  const overallProgressPct = nextOverallThreshold !== null
    ? Math.max(0, Math.min(100, ((totalScore - overall.threshold) / (nextOverallThreshold - overall.threshold)) * 100))
    : 100
  return {
    totalScore,
    overallLevel,
    overallName: overall.name,
    overallBlurb: '',
    nextOverallThreshold,
    overallProgressPct,
    traits,
    bonuses: lifeBonuses(life),
    ownedCount: life.itemsOwned.length,
    itemsTotal: LIFE_ITEMS.length,
  }
}

export function buyLifeItem(life: LifeState, itemId: string): { life: LifeState; ok: boolean; error?: string } {
  const item = LIFE_ITEM_BY_ID[itemId]
  if (!item) return { life, ok: false, error: '没有找到这件物品。' }
  if (life.itemsOwned.includes(itemId)) return { life, ok: false, error: '已经买过了。' }
  if (life.walletFen < item.priceFen) {
    return { life, ok: false, error: `生活钱包还差 ${((item.priceFen - life.walletFen) / 100).toFixed(0)} 元。先收手，把盈利拨进来。` }
  }
  const next: LifeState = {
    ...life,
    walletFen: life.walletFen - item.priceFen,
    itemsOwned: [...life.itemsOwned, itemId],
    placedIds: [...life.placedIds, itemId],
    lifetimeSpentFen: life.lifetimeSpentFen + item.priceFen,
  }
  next.bestLifeLevel = Math.max(next.bestLifeLevel, lifeOverview(next).overallLevel)
  return { life: next, ok: true }
}

export function togglePlacedItem(life: LifeState, itemId: string): LifeState {
  if (!life.itemsOwned.includes(itemId)) return life
  const placedIds = life.placedIds.includes(itemId)
    ? life.placedIds.filter((id) => id !== itemId)
    : [...life.placedIds, itemId]
  return { ...life, placedIds }
}

export function rawDailyCostFen(life: LifeState): number {
  let total = 0
  for (const meta of LIFE_CATEGORY_META) {
    const plan = DAILY_PLANS[meta.id].find((item) => item.id === life.plans[meta.id])
    total += plan?.priceFen ?? 0
  }
  return total
}

export function dailyCostFen(life: LifeState): number {
  const discount = lifeBonuses(life).costDiscountPct
  return Math.round(rawDailyCostFen(life) * (100 - discount) / 100)
}

export function setDailyPlan(life: LifeState, category: LifeCategory, planId: string): LifeState {
  if (!DAILY_PLANS[category].some((plan) => plan.id === planId)) return life
  return { ...life, plans: { ...life.plans, [category]: planId } }
}

export function nextCare(life: LifeState): Record<LifeCategory, number> {
  const out: Record<LifeCategory, number> = { ...life.care }
  for (const meta of LIFE_CATEGORY_META) {
    const plan = DAILY_PLANS[meta.id].find((item) => item.id === life.plans[meta.id])
    const current = life.care[meta.id]
    const upkeep = current >= 72 ? 2 : 1
    out[meta.id] = clampCare(current + (plan?.gain ?? 0) - upkeep)
  }
  return out
}

export function gradeForReturn(returnPct: number): { grade: string; label: string; quip: string } {
  if (returnPct >= 20) return { grade: 'S', label: '本局赢家', quip: '把盈利的一部分拨进生活钱包。' }
  if (returnPct >= 10) return { grade: 'A', label: '跑赢大盘', quip: '落袋一部分，再开下一局。' }
  if (returnPct >= 3) return { grade: 'B', label: '小有收获', quip: '留有余地，明天再算。' }
  if (returnPct > -3) return { grade: 'C', label: '基本打平', quip: '手续费也是成本。' }
  if (returnPct > -10) return { grade: 'D', label: '交了学费', quip: '复盘交易，再决定要不要重开。' }
  return { grade: 'E', label: '亏损偏大', quip: '先停手，别急着翻本。' }
}
