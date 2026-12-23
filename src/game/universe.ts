import type { Board, Sector, StockDef } from './types'

export const INITIAL_CAPITAL_FEN = 10_000_000
export const LOT_SIZE = 100
export const RULESET_VERSION = 'CN-A-2026.07'

export interface ClockSlot {
  label: string
  hint: string
}

export const CLOCK_SLOTS: ClockSlot[] = [
  { label: '09:30', hint: '开盘' },
  { label: '09:45', hint: '连续竞价' },
  { label: '10:00', hint: '连续竞价' },
  { label: '10:15', hint: '连续竞价' },
  { label: '10:30', hint: '连续竞价' },
  { label: '10:45', hint: '连续竞价' },
  { label: '11:00', hint: '连续竞价' },
  { label: '11:15', hint: '连续竞价' },
  { label: '11:30', hint: '午间休市' },
  { label: '13:00', hint: '午后开盘' },
  { label: '13:15', hint: '连续竞价' },
  { label: '13:30', hint: '连续竞价' },
  { label: '13:45', hint: '连续竞价' },
  { label: '14:00', hint: '连续竞价' },
  { label: '14:15', hint: '连续竞价' },
  { label: '14:30', hint: '连续竞价' },
  { label: '14:45', hint: '连续竞价' },
  { label: '14:57', hint: '收盘集合竞价' },
  { label: '15:00', hint: '收盘' },
  { label: '15:05–15:30', hint: '盘后固定价格' },
]

export const CLOSE_TICK = 18
export const AFTER_HOURS_TICK = 19

export const STOCK_DEFS: StockDef[] = [
  {
    id: 'mailang',
    code: 'HF01',
    name: '麦浪食品',
    board: 'main',
    sector: '消费',
    startFen: 1860,
    sigma: 0.011,
    baseLots: 24,
    blurb: '面包、饼干，还有一款总在临期区出现的燕麦奶。',
    funFact: '成本里最会跳舞的，是小麦和糖。',
  },
  {
    id: 'chengchuan',
    code: 'HF02',
    name: '澄川新材',
    board: 'main',
    sector: '制造',
    startFen: 2740,
    sigma: 0.014,
    baseLots: 16,
    blurb: '做工业涂层和环保材料的车间优等生。',
    funFact: '下游开工率一打喷嚏，它就先找纸巾。',
  },
  {
    id: 'yunzhan',
    code: 'HF03',
    name: '云栈数据',
    board: 'main',
    sector: '科技',
    startFen: 4260,
    sigma: 0.019,
    baseLots: 18,
    blurb: '把服务器租给别人，也顺手卖一点数据故事。',
    funFact: '公告里的“算力”有时真指电脑，有时只是形容词。',
  },
  {
    id: 'songguo',
    code: 'HF04',
    name: '松果家居',
    board: 'main',
    sector: '消费',
    startFen: 1560,
    sigma: 0.012,
    baseLots: 20,
    blurb: '卖沙发、收纳盒，以及你不舍得扔的那些快递纸箱。',
    funFact: '订单看地产后周期，沙发舒不舒服看周末。',
  },
  {
    id: 'chaoxi',
    code: 'HF05',
    name: '潮汐物流',
    board: 'main',
    sector: '制造',
    startFen: 820,
    sigma: 0.013,
    baseLots: 28,
    blurb: '把包裹从港口送到家门口，偶尔也堵在路上。',
    funFact: '油价和运价经常掰手腕。',
  },
  {
    id: 'zhixia',
    code: 'HF06',
    name: '知夏医药',
    board: 'main',
    sector: '医药',
    startFen: 3380,
    sigma: 0.016,
    baseLots: 12,
    blurb: '做仿制药，也憧憬着有一天能卖出自己的新药。',
    funFact: '研发进度比早高峰还难预测。',
  },
  {
    id: 'qingning',
    code: 'HF07',
    name: '青柠影业',
    board: 'main',
    sector: '消费',
    startFen: 960,
    sigma: 0.02,
    baseLots: 20,
    blurb: '拍电影、做短剧，偶尔帮别人发发片子。',
    funFact: '票房是玄学，档期是数学。',
  },
  {
    id: 'daixing',
    code: 'HF08',
    name: '*ST待醒',
    board: 'main',
    sector: '文旅',
    startFen: 420,
    sigma: 0.022,
    baseLots: 18,
    blurb: '总在寻找第二增长曲线的老牌文旅公司。',
    funFact: '2026 年 7 月起，主板风险警示股涨跌幅也是 10% 了。',
    riskWarning: true,
  },
  {
    id: 'maozhao',
    code: 'CY01',
    name: '猫爪电池',
    board: 'chinext',
    sector: '科技',
    startFen: 2730,
    sigma: 0.026,
    baseLots: 12,
    blurb: '做小动力电池，客户里有一些跑得很快的机器。',
    funFact: '创业板 20% 涨跌幅，一天能顶别人两天。',
  },
  {
    id: 'huomiao',
    code: 'CY02',
    name: '火苗机器人',
    board: 'chinext',
    sector: '制造',
    startFen: 4650,
    sigma: 0.03,
    baseLots: 10,
    blurb: '把机械臂卖进工厂，也教人形机器人学走路。',
    funFact: '概念很精神，现金流经常要人扶一把。',
  },
  {
    id: 'yuemian',
    code: 'KC01',
    name: '月面芯片',
    board: 'star',
    sector: '科技',
    startFen: 6180,
    sigma: 0.032,
    baseLots: 8,
    blurb: '设计工业级芯片，名字先一步去了月球。',
    funFact: '科创板 20% 涨跌幅，持仓人的心跳也是。',
  },
  {
    id: 'lanjing',
    code: 'KC02',
    name: '蓝鲸航天',
    board: 'star',
    sector: '制造',
    startFen: 3520,
    sigma: 0.034,
    baseLots: 9,
    blurb: '给商业卫星做零部件，顺便讲一点太空故事。',
    funFact: '发射排期一延期，股价就多一次深呼吸。',
  },
]

export const STOCK_BY_ID: Record<string, StockDef> = Object.fromEntries(
  STOCK_DEFS.map((stock) => [stock.id, stock]),
)

export const SECTORS: Sector[] = ['消费', '科技', '制造', '医药', '文旅']

export const STOCK_IDS = STOCK_DEFS.map((stock) => stock.id)

export function boardLabel(board: Board): string {
  if (board === 'chinext') return '创业板'
  if (board === 'star') return '科创板'
  return '沪主板'
}

export function limitRateFor(stock: Pick<StockDef, 'board'>): number {
  // 规则包 CN-A-2026.07：沪深主板 10%（含主板风险警示股），创业板 / 科创板 20%。
  return stock.board === 'main' ? 0.1 : 0.2
}

export function formatFen(fen: number, options: { sign?: boolean; compact?: boolean } = {}): string {
  const sign = options.sign && fen > 0 ? '+' : ''
  const abs = Math.abs(fen)
  const yuan = Math.floor(abs / 100)
  const cents = abs % 100
  if (options.compact && abs >= 1_000_000) {
    const wan = abs / 1_000_000
    return `${fen < 0 ? '-' : sign}${wan >= 100 ? wan.toFixed(0) : wan.toFixed(1)}万`
  }
  return `${fen < 0 ? '-' : sign}${yuan.toLocaleString('zh-CN')}.${String(cents).padStart(2, '0')}`
}

export function formatMoney(fen: number, options: { sign?: boolean; symbol?: boolean; compact?: boolean } = {}): string {
  const sym = options.symbol === false ? '' : '¥'
  const sign = options.sign && fen > 0 ? '+' : ''
  return `${fen < 0 ? '-' : sign}${sym}${formatFen(Math.abs(fen), { compact: options.compact })}`
}

export function formatPct(pct: number, sign = true): string {
  const prefix = sign && pct > 0 ? '+' : ''
  return `${prefix}${pct.toFixed(2)}%`
}

export function formatPctFromBps(bps: number, sign = true): string {
  return formatPct(bps / 100, sign)
}

export function formatShares(shares: number): string {
  return `${shares.toLocaleString('zh-CN')} 股`
}

export function formatLots(shares: number): string {
  return `${Math.round(shares / LOT_SIZE).toLocaleString('zh-CN')} 手`
}

export function formatSignedLots(shares: number): string {
  return `${shares > 0 ? '+' : ''}${Math.round(shares / LOT_SIZE)} 手`
}

export function quote(code: string): string {
  if (code.startsWith('CY')) return '创业板'
  if (code.startsWith('KC')) return '科创板'
  if (code.startsWith('HF')) return '沪主板'
  return 'A 股'
}
