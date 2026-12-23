import type { LifeState } from './types'

export type QualityId = 'warm' | 'taste' | 'fun' | 'rest' | 'companion'

export interface QualityDef {
  id: QualityId
  name: string
  icon: string
  blurb: string
  levels: string[]
  thresholds: number[]
}

export const QUALITIES: QualityDef[] = [
  {
    id: 'warm',
    name: '温度',
    icon: '☕',
    blurb: '嘴里胃里心里，至少有一个是暖的。',
    levels: ['白开水日常', '有点暖', '暖乎乎', '被照顾得不错', '自带小太阳'],
    thresholds: [0, 1, 3, 5, 8],
  },
  {
    id: 'taste',
    name: '仪式感',
    icon: '🌿',
    blurb: '把普通星期三，过成值得发朋友圈的样子。',
    levels: ['凑合过', '有点小巧思', '有模有样', '生活美学练习生', '出租屋里的闪光角落'],
    thresholds: [0, 1, 4, 8, 12],
  },
  {
    id: 'fun',
    name: '好玩度',
    icon: '🎮',
    blurb: '除了盯盘，还有一百种消磨傍晚的办法。',
    levels: ['周末发呆中', '找到一点乐子', '会玩', '快乐补给充足', '快乐制造机'],
    thresholds: [0, 1, 3, 5, 7],
  },
  {
    id: 'rest',
    name: '松弛感',
    icon: '🛋️',
    blurb: '睡得着、坐得舒服，比什么技术指标都重要。',
    levels: ['硬撑中', '会歇一会儿', '松弛入门', '很会休息', '充电五分钟，松弛两小时'],
    thresholds: [0, 1, 3, 6, 10],
  },
  {
    id: 'companion',
    name: '陪伴值',
    icon: '🐾',
    blurb: '不是认识多少人，是有没有人一起好好吃饭。',
    levels: ['独行侠', '有人惦记', '有约可赴', '被小事记挂着', '陪伴感满格'],
    thresholds: [0, 1, 3, 5, 8],
  },
]

export type LifeCategory = QualityId
export type LifeItemCategory = QualityId | 'experience'

export interface LifeItem {
  id: string
  name: string
  category: LifeCategory
  priceFen: number
  blurb: string
  quality: QualityId
  bonus: number
  icon: string
  tag: string
}

export const LIFE_ITEMS: LifeItem[] = [
  // warm
  {
    id: 'warm-tea',
    name: '热茶包小铁盒',
    category: 'warm',
    priceFen: 1800,
    blurb: '下午三点泡一杯，假装自己在伦敦，其实在工位。',
    quality: 'warm',
    bonus: 1,
    icon: '🍵',
    tag: '¥18',
  },
  {
    id: 'warm-cookie',
    name: '刚出炉的小饼干',
    category: 'warm',
    priceFen: 2800,
    blurb: '形状不太统一，但香得很诚实。',
    quality: 'warm',
    bonus: 1,
    icon: '🍪',
    tag: '¥28',
  },
  {
    id: 'warm-noodle',
    name: '暖肚肚热汤面',
    category: 'warm',
    priceFen: 3800,
    blurb: '一碗下去，K 线都变得眉清目秀了一点。',
    quality: 'warm',
    bonus: 2,
    icon: '🍜',
    tag: '¥38',
  },
  {
    id: 'warm-lamp',
    name: '奶油色小夜灯',
    category: 'warm',
    priceFen: 6800,
    blurb: '亮度刚好够看清生活，不太够看清账户。',
    quality: 'warm',
    bonus: 2,
    icon: '🕯️',
    tag: '¥68',
  },
  {
    id: 'warm-coffee',
    name: '胶囊咖啡机',
    category: 'warm',
    priceFen: 16800,
    blurb: '早上按一下，整个房间都跟着醒过来。',
    quality: 'warm',
    bonus: 3,
    icon: '☕',
    tag: '¥168',
  },
  // taste
  {
    id: 'taste-sunflower',
    name: '太阳花盆栽',
    category: 'taste',
    priceFen: 2200,
    blurb: '不会说话的好室友，向着有光的地方长。',
    quality: 'taste',
    bonus: 1,
    icon: '🌻',
    tag: '¥22',
  },
  {
    id: 'taste-aroma',
    name: '森林味香薰',
    category: 'taste',
    priceFen: 5800,
    blurb: '闻起来像刚下过雨的林子，而不是晚高峰的地铁。',
    quality: 'taste',
    bonus: 2,
    icon: '🕯️',
    tag: '¥58',
  },
  {
    id: 'taste-projector',
    name: '床头小投影仪',
    category: 'taste',
    priceFen: 15800,
    blurb: '把白墙变成私人影院，爆米花另算。',
    quality: 'taste',
    bonus: 3,
    icon: '📽️',
    tag: '¥158',
  },
  {
    id: 'taste-desk',
    name: '升降桌面工作站',
    category: 'taste',
    priceFen: 22800,
    blurb: '站着看盘腰不疼，坐着看盘心不慌。',
    quality: 'taste',
    bonus: 3,
    icon: '🪑',
    tag: '¥228',
  },
  {
    id: 'taste-studio',
    name: '阳台改造成小画室',
    category: 'taste',
    priceFen: 39800,
    blurb: '画得不像没关系，颜料和阳光都很给面子。',
    quality: 'taste',
    bonus: 6,
    icon: '🎨',
    tag: '¥398',
  },
  // fun
  {
    id: 'fun-video',
    name: '视频网站月卡',
    category: 'fun',
    priceFen: 2500,
    blurb: '这一个月，片头广告休想拦住你。',
    quality: 'fun',
    bonus: 1,
    icon: '📺',
    tag: '¥25',
  },
  {
    id: 'fun-picnic',
    name: '周末野餐小套装',
    category: 'fun',
    priceFen: 4500,
    blurb: '格子布、藤篮和一点三明治，草地自带滤镜。',
    quality: 'fun',
    bonus: 2,
    icon: '🧺',
    tag: '¥45',
  },
  {
    id: 'fun-gamepad',
    name: '客厅游戏手柄',
    category: 'fun',
    priceFen: 8800,
    blurb: '不是手机会员买不起，是手柄更有性价比——至少不会自动续费。',
    quality: 'fun',
    bonus: 2,
    icon: '🎮',
    tag: '¥88',
  },
  {
    id: 'fun-boardgame',
    name: '一盒桌游',
    category: 'fun',
    priceFen: 7800,
    blurb: '朋友聚会不用只聊行情了，可以边玩边聊。',
    quality: 'fun',
    bonus: 2,
    icon: '🎲',
    tag: '¥78',
  },
  // rest
  {
    id: 'rest-pillow',
    name: '云朵慢回弹枕头',
    category: 'rest',
    priceFen: 5200,
    blurb: '脑袋一放，今天的红绿都交给明天的自己。',
    quality: 'rest',
    bonus: 2,
    icon: '☁️',
    tag: '¥52',
  },
  {
    id: 'rest-rocking',
    name: '阳台摇椅',
    category: 'rest',
    priceFen: 14800,
    blurb: '一摇一晃，半小时就过去了，而且毫无负罪感。',
    quality: 'rest',
    bonus: 4,
    icon: '🪴',
    tag: '¥148',
  },
  {
    id: 'rest-bed',
    name: '一整套好好睡觉的床品',
    category: 'rest',
    priceFen: 28800,
    blurb: '裸睡也能拥有五星级待遇——只要不冻着。',
    quality: 'rest',
    bonus: 5,
    icon: '🛏️',
    tag: '¥288',
  },
  // companion
  {
    id: 'companion-postcard',
    name: '手写明信片礼盒',
    category: 'companion',
    priceFen: 2400,
    blurb: '字不用好看，寄出去就已经赢了。',
    quality: 'companion',
    bonus: 1,
    icon: '💌',
    tag: '¥24',
  },
  {
    id: 'companion-meal',
    name: '周末约饭小基金',
    category: 'companion',
    priceFen: 6800,
    blurb: '专门留给“有空一起吃饭”，并且真的会去。',
    quality: 'companion',
    bonus: 2,
    icon: '🍲',
    tag: '¥68',
  },
  {
    id: 'companion-scarf',
    name: '宠物小围巾',
    category: 'companion',
    priceFen: 3800,
    blurb: '楼下那只橘猫未必肯戴，但你会因此多蹲十分钟。',
    quality: 'companion',
    bonus: 2,
    icon: '🐈',
    tag: '¥38',
  },
  {
    id: 'companion-ticket',
    name: '一起看的电影存根册',
    category: 'companion',
    priceFen: 9800,
    blurb: '电影不一定记得，跟谁一起去的会记得。',
    quality: 'companion',
    bonus: 3,
    icon: '🎟️',
    tag: '¥98',
  },
]

export const LIFE_ITEM_BY_ID: Record<string, LifeItem> = Object.fromEntries(LIFE_ITEMS.map((item) => [item.id, item]))

export const LIFE_CATEGORIES: { id: LifeCategory; name: string; icon: string; blurb: string }[] = [
  { id: 'warm', name: '温暖角落', icon: '☕', blurb: '花小钱，把日常的温度调高一格。' },
  { id: 'taste', name: '小小仪式', icon: '🌿', blurb: '房间和生活，都可以有一点点审美意见。' },
  { id: 'fun', name: '快乐补给', icon: '🎮', blurb: '不产生收益，但会让人期待下班。' },
  { id: 'rest', name: '慢生活', icon: '🛋️', blurb: '躺平不是摆烂，是给明天充电。' },
  { id: 'companion', name: '陪伴时光', icon: '🐾', blurb: '把“改天”变成“这周末”。' },
]

export const OVERALL_LEVELS = [
  { threshold: 0, name: '刚安顿下来', blurb: '先有一盏灯，再慢慢添置喜欢的东西。' },
  { threshold: 4, name: '有滋有味', blurb: '小日子已经冒热气了。' },
  { threshold: 10, name: '热气腾腾', blurb: '开始有“这是我家”的感觉了。' },
  { threshold: 20, name: '井井有条', blurb: '生活不再只是活着，而是有点讲究。' },
  { threshold: 35, name: '闪闪发光', blurb: '朋友来家里，会忍不住多坐一会儿。' },
  { threshold: 50, name: '理想小日子', blurb: '不靠行情，也能把每一天过得像样。' },
]

export const INITIAL_LIFE: LifeState = {
  walletFen: 0,
  itemsOwned: [],
  lifetimeWithdrawnFen: 0,
  lifetimeSpentFen: 0,
  gamesPlayed: 0,
  bestLifeLevel: 0,
}

export interface QualityProgress {
  id: QualityId
  name: string
  icon: string
  blurb: string
  score: number
  level: number
  levelName: string
  maxLevel: number
  nextThreshold: number | null
  progressPct: number
}

export interface LifeOverview {
  totalScore: number
  overallLevel: number
  overallName: string
  overallBlurb: string
  nextOverallThreshold: number | null
  overallProgressPct: number
  qualities: QualityProgress[]
  ownedCount: number
  itemsTotal: number
}

export function levelForScore(thresholds: number[], score: number): number {
  let level = 0
  for (let i = 0; i < thresholds.length; i += 1) {
    if (score >= thresholds[i]) level = i
  }
  return level
}

export function overallLevelForScore(score: number): number {
  let level = 0
  for (let i = 0; i < OVERALL_LEVELS.length; i += 1) {
    if (score >= OVERALL_LEVELS[i].threshold) level = i
  }
  return level
}

export function qualityScores(life: LifeState): Record<QualityId, number> {
  const scores: Record<QualityId, number> = { warm: 0, taste: 0, fun: 0, rest: 0, companion: 0 }
  for (const itemId of life.itemsOwned) {
    const item = LIFE_ITEM_BY_ID[itemId]
    if (item) scores[item.quality] += item.bonus
  }
  return scores
}

export function lifeOverview(life: LifeState): LifeOverview {
  const scores = qualityScores(life)
  const qualities: QualityProgress[] = QUALITIES.map((quality) => {
    const score = scores[quality.id]
    const level = levelForScore(quality.thresholds, score)
    const nextThreshold = level + 1 < quality.thresholds.length ? quality.thresholds[level + 1] : null
    const currentThreshold = quality.thresholds[level]
    const span = nextThreshold !== null ? nextThreshold - currentThreshold : 1
    const progressPct =
      nextThreshold !== null ? Math.max(0, Math.min(100, ((score - currentThreshold) / span) * 100)) : 100
    return {
      id: quality.id,
      name: quality.name,
      icon: quality.icon,
      blurb: quality.blurb,
      score,
      level,
      levelName: quality.levels[level],
      maxLevel: quality.levels.length - 1,
      nextThreshold,
      progressPct,
    }
  })
  const totalScore = (Object.values(scores) as number[]).reduce((sum, score) => sum + score, 0)
  const overallLevel = overallLevelForScore(totalScore)
  const overall = OVERALL_LEVELS[overallLevel]
  const nextOverallThreshold = overallLevel + 1 < OVERALL_LEVELS.length ? OVERALL_LEVELS[overallLevel + 1].threshold : null
  const currentThreshold = overall.threshold
  const overallProgressPct =
    nextOverallThreshold !== null
      ? Math.max(0, Math.min(100, ((totalScore - currentThreshold) / (nextOverallThreshold - currentThreshold)) * 100))
      : 100
  return {
    totalScore,
    overallLevel,
    overallName: overall.name,
    overallBlurb: overall.blurb,
    nextOverallThreshold,
    overallProgressPct,
    qualities,
    ownedCount: life.itemsOwned.length,
    itemsTotal: LIFE_ITEMS.length,
  }
}

export function buyLifeItem(life: LifeState, itemId: string): { life: LifeState; ok: boolean; error?: string } {
  const item = LIFE_ITEM_BY_ID[itemId]
  if (!item) return { life, ok: false, error: '没有找到这个小物件。' }
  if (life.itemsOwned.includes(itemId)) return { life, ok: false, error: '它已经在你家啦，不用买第二件。' }
  if (life.walletFen < item.priceFen) {
    return { life, ok: false, error: `生活钱包还差一点。${item.name} 需要 ¥${(item.priceFen / 100).toFixed(0)}，你目前有 ¥${(life.walletFen / 100).toFixed(0)} 可花。` }
  }
  const next: LifeState = {
    ...life,
    walletFen: life.walletFen - item.priceFen,
    itemsOwned: [...life.itemsOwned, itemId],
    lifetimeSpentFen: life.lifetimeSpentFen + item.priceFen,
  }
  const overview = lifeOverview(next)
  next.bestLifeLevel = Math.max(next.bestLifeLevel, overview.overallLevel)
  return { life: next, ok: true }
}

export function gradeForReturn(returnPct: number): { grade: string; label: string; quip: string } {
  if (returnPct >= 20) return { grade: 'S', label: '天选操盘手（仅限本局）', quip: '别急着辞职，先来杯热茶压压惊。' }
  if (returnPct >= 10) return { grade: 'A', label: '稳稳吃到肉', quip: '仓位和心态，看起来都挺抗打。' }
  if (returnPct >= 3) return { grade: 'B', label: '小赚也是赚', quip: '给生活加个蛋，不过分。' }
  if (returnPct > -3) return { grade: 'C', label: '打了个平手', quip: '至少规则已经比刚来时熟。' }
  if (returnPct > -10) return { grade: 'D', label: '交了点学费', quip: '没伤筋动骨，下次把仓位放轻一点。' }
  return { grade: 'E', label: '市场先动手了', quip: '别跟账户赌气，先回来喝口热水。' }
}
