import { pickOne, randInt, rngFor } from './rng'
import { SECTORS, STOCK_DEFS, STOCK_BY_ID } from './universe'
import type { ActiveEvent, MorningBrief, NewsItem, Sector, StockDef } from './types'

type Quality = 'strong' | 'normal' | 'fluff'
type Scenario = 'contract' | 'earnings' | 'priceHike' | 'buyback' | 'regulator' | 'cost' | 'earningsMiss'

const FLAVOR: Record<Quality, string> = {
  strong: '强信号',
  normal: '中信号',
  fluff: '弱信号',
}

const POSITIVE_SCENARIOS: Scenario[] = ['contract', 'earnings', 'priceHike', 'buyback']
const NEGATIVE_SCENARIOS: Scenario[] = ['regulator', 'cost', 'earningsMiss']

const RUMOR_SUBJECTS = [
  '正在接触一笔大额订单',
  '计划收购一家同赛道公司',
  '准备发布新一代产品',
  '在洽谈一轮战略融资',
  '可能中标一个地方项目',
]

const MARKET_NOTES = [
  '隔夜外盘小幅收涨。油价持平，汇率窄幅波动。',
  '资金面偏中性，早盘没有重要数据发布。',
  '商品期货涨跌互现；周期板块待观察。',
  '隔夜科技股分化，成长板块情绪一般。',
  '港股早盘平稳，北向资金暂无明确方向。',
  '消息面较淡，个股更多跟随自身公告。',
  '原油小幅回落，航运与化工成本压力略缓。',
]

const QUIPS = [
  '故事先看原文，再决定要不要下单。',
  '今天有 2 点研究额度。',
  '追高前先看涨停价和成交量。',
  '买入前确认自己愿意拿过夜。',
  '挂单没成交，先看价格，再看情绪。',
  '能用限价单，就别急着用市价单。',
  '先算手续费，再算这一笔值不值。',
  '仓位留有余地，明天才有选择。',
]

const SECTOR_THEMES: Record<Sector, { good: string[]; bad: string[] }> = {
  消费: {
    good: ['暑期备货提前，商超与电商开始补库', '新品动销好于预期，渠道追加订单', '原料价格回落，毛利空间小幅修复'],
    bad: ['渠道折扣延续，部分品类毛利承压', '终端需求偏弱，商超下调进货计划', '广告与流量费用上涨，利润率受挤压'],
  },
  科技: {
    good: ['算力与端侧设备订单回暖，多家公司上调排产', '大客户延长交付周期，国产替代进程提速', '新品验证通过，下游厂商开始小批量采购'],
    bad: ['海外客户延后验收，行业库存去化较慢', '研发投入上升，部分公司下调短期利润率指引', '芯片与服务器价格竞争加剧，订单毛利承压'],
  },
  制造: {
    good: ['设备更新项目集中招标，工厂排产回升', '出口订单改善，部分品类交货期拉长', '原材料价格回落，加工企业利润修复'],
    bad: ['钢材与运费上涨，加工企业承接意愿下降', '下游延后提货，部分工厂库存走高', '同质化产能投放，产品报价继续下探'],
  },
  医药: {
    good: ['医保谈判结果落地，创新器械入院提速', '医院采购恢复，部分药品与耗材补库', '临床进度快于计划，多家公司上调收入指引'],
    bad: ['集采续约报价下调，仿制药与耗材承压', '医院控费趋严，部分耗材采购延后', '临床入组不及预期，研发支出仍需确认'],
  },
  文旅: {
    good: ['假期预订量好于节前，酒店与景区上调接待计划', '亲子游与短途游升温，部分线路售罄', '演唱会加场，周边酒店与交通订单增加'],
    bad: ['淡季客流回落，景区与演出场地提高折扣', '短途游分流，传统景区预订量不及预期', '人工与维护成本上升，门店扩张暂缓'],
  },
}

function cards(original: string, peers: string, heat: string): NewsItem['cards'] {
  return [
    { id: 'original', label: '读原文', content: original },
    { id: 'peers', label: '问同行', content: peers },
    { id: 'heat', label: '看热度', content: heat },
  ]
}

function qualityFromRoll(roll: number): Quality {
  if (roll < 0.3) return 'strong'
  if (roll < 0.76) return 'normal'
  return 'fluff'
}

function signedImpacts(scenario: Scenario, quality: Quality): { impacts: number[]; tone: NewsItem['tone'] } {
  const positive = POSITIVE_SCENARIOS.includes(scenario)
  if (positive) {
    const table: Record<Exclude<Scenario, 'regulator' | 'cost' | 'earningsMiss'>, Record<Quality, number[]>> = {
      contract: { strong: [540, 100], normal: [290, 45], fluff: [120, -75] },
      earnings: { strong: [460, 60], normal: [240, 20], fluff: [100, -80] },
      priceHike: { strong: [360, 70], normal: [190, 25], fluff: [80, -35] },
      buyback: { strong: [250, 50], normal: [135, 18], fluff: [55, -25] },
    }
    return {
      impacts: table[scenario as Exclude<Scenario, 'regulator' | 'cost' | 'earningsMiss'>][quality],
      tone: quality === 'fluff' ? 'mixed' : 'good',
    }
  }
  const table: Record<'regulator' | 'cost' | 'earningsMiss', Record<Quality, number[]>> = {
    regulator: { strong: [-500, -80], normal: [-240, -25], fluff: [-85, 55] },
    cost: { strong: [-370, -55], normal: [-185, -15], fluff: [-75, 35] },
    earningsMiss: { strong: [-470, -55], normal: [-240, -10], fluff: [-95, 55] },
  }
  return {
    impacts: table[scenario as 'regulator' | 'cost' | 'earningsMiss'][quality],
    tone: quality === 'fluff' ? 'mixed' : 'bad',
  }
}

function companyHeat(quality: Quality, tone: NewsItem['tone'], rng: () => number): string {
  if (tone === 'bad') {
    return pickOne(rng, [
      '讨论区热度偏高，但多数只是在互相打气。坏消息会不会继续发酵，还要看下一份公告。',
      '热搜还在，成交已比开盘冷静。先看有没有新的实质性消息，再判断抛压。',
    ])
  }
  if (quality === 'strong') {
    return pickOne(rng, [
      '讨论度高，转帖里有人急着挂高价。研究结论不等于必须追高，先看竞价和买盘厚度。',
      '热度偏高，开盘可能被抢。成交放得很快，但这类情绪通常不持久。',
    ])
  }
  if (quality === 'fluff') {
    return pickOne(rng, [
      '标题显眼，点开公告的人不多。情绪可能高开低走，别把声量当含金量。',
      '只有少数群在转，讨论没有继续发散。若有人抬价，追买的性价比通常不高。',
    ])
  }
  return pickOne(rng, [
    '热度一般，股价更可能回到原来的波动节奏。',
    '讨论量略高于平时，但还不拥挤。好消息有，追价的人未必多。',
  ])
}

interface Story {
  scenario?: Scenario
  headline: string
  summary: string
  source: string
  tag: NewsItem['tag']
  tone: NewsItem['tone']
  impactsBps: number[]
  cards: NewsItem['cards']
}

function buildCompanyStory(rng: () => number, stock: StockDef): Story {
  const positive = rng() < 0.56
  const scenario = positive ? pickOne(rng, POSITIVE_SCENARIOS) : pickOne(rng, NEGATIVE_SCENARIOS)
  const quality = positive ? qualityFromRoll(rng()) : qualityFromRoll(rng() + 0.04)
  const { impacts, tone } = signedImpacts(scenario, quality)
  const offering = stock.offering
  const input = stock.input

  if (scenario === 'contract') {
    const ratio = quality === 'strong' ? randInt(rng, 26, 52) : quality === 'normal' ? randInt(rng, 9, 22) : randInt(rng, 2, 6)
    const amount = (0.6 + rng() * 5.4).toFixed(1)
    const quarters = randInt(rng, 2, 8)
    const prepay = quality === 'strong' ? 30 : quality === 'normal' ? 15 : 0
    return {
      scenario, tone, impactsBps: impacts,
      headline: `「${stock.name}」签下 ${offering} 供货合同`,
      summary: `公告称合同金额约 ${amount} 亿元，${prepay ? `已收预付款约 ${prepay}%` : '暂未披露预付款'}，交付排到约 ${quarters} 个季度后。`,
      source: '公司公告', tag: '公告',
      cards: cards(
        `${FLAVOR[quality]}。合同约 ${amount} 亿元，相当于上年营收的 ${ratio}%；${prepay ? '预付款已到账，' : '预付款未披露，'}交付需要 ${quarters} 个季度。重点看客户验收与回款。`,
        quality === 'strong' ? '同行近期没有同量级订单；若合同按期执行，收入增量主要落在本公司。'
          : quality === 'normal' ? '同行也在恢复接单，行业景气尚可；这份合同有分量，但不是独一份。'
            : '同行签的大多是意向单或框架协议，真正进利润表的金额通常要打折。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'earnings') {
    const growth = quality === 'strong' ? randInt(rng, 65, 130) : quality === 'normal' ? randInt(rng, 22, 55) : randInt(rng, 8, 20)
    return {
      scenario, tone, impactsBps: impacts,
      headline: `「${stock.name}」业绩预增 ${growth}%`,
      summary: `预计净利润同比增长 ${growth}%。${quality === 'fluff' ? '利润中有相当部分来自非经常性损益。' : '公司称增长主要来自主营业务。'}`,
      source: '业绩预告', tag: '公告',
      cards: cards(
        quality === 'strong' ? `营收与毛利率同步改善，非经常性损益占比低；${offering}的销量和价格都有贡献。`
          : quality === 'normal' ? `主业有增长，但去年同期基数偏低；${offering}订单延续到下一季度仍有待确认。`
            : `利润里有出售资产或补助的影子；${offering}主业增速并不高，持续性要打折。`,
        quality === 'strong' ? '同业也报喜，但这家增速明显更高，毛利率也同比改善。'
          : quality === 'normal' ? '同业增速大多在中个位数，这家跑在前面，但还谈不上断层。'
            : '同业也有靠一次性收益扮靓报表的；看到预增先看扣非净利润。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'priceHike') {
    const pct = quality === 'strong' ? randInt(rng, 8, 18) : quality === 'normal' ? randInt(rng, 4, 9) : randInt(rng, 2, 5)
    return {
      scenario, tone, impactsBps: impacts,
      headline: `「${stock.name}」${offering}出厂价拟上调 ${pct}%`,
      summary: `公司向渠道发出调价通知，${offering}报价拟提高 ${pct}%。能否落地要看销量和经销商接受度。`,
      source: '公司公告', tag: '公告',
      cards: cards(
        quality === 'strong' ? `调价函属实。核心经销商已经接受新价格，渠道库存偏低；${offering}历史上提价后销量只小幅回落。`
          : quality === 'normal' ? `只有部分经销商接受 ${offering} 的新报价，其余仍在观望；方向对，执行程度还要观察。`
            : `所谓涨价只针对少量 ${offering}，仍处协商阶段；公告里的“拟上调”不等于已经成交。`,
        quality === 'strong' ? '同行没有同步大提价，说明这家公司掌握更多定价权。'
          : quality === 'normal' ? '同行有的提价、有的促销，行业价盘不稳，不能直接类比。'
            : '竞争对手没有动作，反而在渠道促销；涨价可能只停留在纸面。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'buyback') {
    const amount = randInt(rng, 2, 9)
    return {
      scenario, tone, impactsBps: impacts,
      headline: `「${stock.name}」拟用不超 ${amount} 亿元回购`,
      summary: `公司拟使用自有资金回购股份，期限 12 个月。回购是否用于注销、实际执行多少，比公告本身重要。`,
      source: '公司公告', tag: '公告',
      cards: cards(
        quality === 'strong' ? `回购金额约占流通市值 3% 以上，且用于注销；资金来源为自有资金。`
          : quality === 'normal' ? '回购金额不算小，但用途是员工持股，后续可能有减持。托底信号一般。'
            : '下限只有“一小口”，期限 12 个月且用于员工持股，象征意义大于买盘。',
        quality === 'strong' ? '同行今年也回购，但这家注销比例更高，实际减少的股本更多。'
          : '同行回购频率不低，市场已见怪不怪；关键看是否注销、是否真的掏钱。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'regulator') {
    const doc = pickOne(rng, ['监管工作函', '关注函', '问询函'])
    const matter = pickOne(rng, ['信披完整性', '业绩预告差异', '关联交易', '股价异动'])
    return {
      scenario, tone, impactsBps: impacts,
      headline: `「${stock.name}」收${doc}：说明${matter}`,
      summary: '公司需就有关事项作出书面说明。收到函件不等于被处罚，但短期不确定性增加。',
      source: '交易所公开信息', tag: '公告',
      cards: cards(
        quality === 'strong' ? `函件点名要求核查${matter}，并追问是否存在应披露未披露事项；公司尚未完整回复。`
          : quality === 'normal' ? `属于监管问询，公司已作部分回复；${matter}的问题不小，但尚未有处罚决定。`
            : '属于例行问询，以往同类公司也常收到；目前没有新的实质性指控，更多是短期扰动。',
        '同行也偶尔收函。市场通常看回函态度、是否会计差错更正或后续处罚。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'cost') {
    const pct = quality === 'strong' ? randInt(rng, 12, 25) : quality === 'normal' ? randInt(rng, 5, 11) : randInt(rng, 2, 4)
    return {
      scenario, tone, impactsBps: impacts,
      headline: `「${stock.name}」${input}涨价，毛利承压`,
      summary: `调研纪要称 ${input} 价格环比上涨约 ${pct}%。公司能否向下游转嫁，要看合同与议价能力。`,
      source: '机构调研纪要', tag: '解读',
      cards: cards(
        quality === 'strong' ? `${input}涨约 ${pct}%，公司却缺少提价空间；按上季销量粗算，毛利率会被明显挤压。`
          : quality === 'normal' ? `${input}涨约 ${pct}%，公司有部分长协锁价，影响会被摊薄，压力可能出现在下一季度。`
            : `${input}仅涨 ${pct}%，且公司主要靠长协采购，短期利润表几乎不受影响。`,
        '同行同样面对成本压力。议价能力强、长协比例高的公司更能守住毛利。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  const drop = quality === 'strong' ? randInt(rng, 35, 75) : quality === 'normal' ? randInt(rng, 10, 30) : randInt(rng, 3, 9)
  return {
    scenario: 'earningsMiss', tone, impactsBps: impacts,
    headline: `「${stock.name}」净利预降 ${drop}%`,
    summary: `业绩预告称净利润同比下降 ${drop}%。要看主营恶化还是一次性因素，${offering} 的订单与毛利率是线索。`,
    source: '业绩预告', tag: '公告',
    cards: cards(
      quality === 'strong' ? '主业销量与毛利率一起下滑，费用还在上升；这不是一次性因素，降幅也高于原先预期。'
        : quality === 'normal' ? '需求偏弱叠加费用增加，经营确实在走弱，但幅度大致还在可消化范围内。'
          : '下滑主要因为去年基数偏高，且上季度已提前提示；利空大多已在预期里。',
      quality === 'strong' ? '同行普遍承压，但这家的降幅更大，问题不只是行业景气。'
        : quality === 'normal' ? '同行增速也慢了下来，整个行业都不轻松，但这家并未掉队太多。'
          : '同行同样面对高基数，市场早有准备；这份预告不算新的惊吓。',
      companyHeat(quality, tone, rng),
    ),
  }
}

function buildSectorStory(rng: () => number, sector: Sector): Story {
  const good = rng() < 0.56
  const quality = qualityFromRoll(rng())
  const tone: NewsItem['tone'] = good ? (quality === 'fluff' ? 'mixed' : 'good') : (quality === 'fluff' ? 'mixed' : 'bad')
  const impacts = good
    ? quality === 'strong' ? [220, 55] : quality === 'normal' ? [120, 22] : [55, -20]
    : quality === 'strong' ? [-220, -50] : quality === 'normal' ? [-120, -22] : [-55, 25]
  const headline = pickOne(rng, SECTOR_THEMES[sector][good ? 'good' : 'bad'])
  return {
    headline: `「${sector}」板块：${headline}`,
    summary: good
      ? `多条行业信息指向「${sector}」需求或政策环境改善；板块内每家公司受益程度不同。`
      : `多条行业信息显示「${sector}」需求或成本端承压；板块内公司受到的影响并不相同。`,
    source: '行业快讯', tag: '行业', tone, impactsBps: impacts,
    cards: cards(
      good
        ? quality === 'strong' ? '文件附有较明确的执行时间表与资金安排，板块内有产能、有渠道的公司最先受益。'
          : quality === 'normal' ? '方向明确、口径积极，但落地细则还要等地方版本；短期偏情绪，业绩兑现慢。'
            : '内容属于常态化会议通稿，没有新增资金或量化目标，不宜放大解读。'
        : quality === 'strong' ? '多家头部公司同步下调报价，新增产能仍在投放；行业利润率可能被实质压缩。'
          : quality === 'normal' ? '成本或需求端有压力，但龙头有长协和规模优势；影响会分层。'
            : '只是个别经销商的促销被放大为全行业利空；翻看行业均价，变动很小。',
      '同行分化：订单、现金和议价能力更强的公司相对抗压；纯概念公司通常只跟一天。',
      '板块内已经有人提前布局；若集体高开，容易出现“强的买不到、买到的不强”。',
    ),
  }
}

function buildRumorStory(rng: () => number, stock: StockDef): Story & { truth: boolean } {
  const subject = pickOne(rng, RUMOR_SUBJECTS)
  const truth = rng() < 0.42
  return {
    headline: `未证实：「${stock.name}」${subject}？`,
    summary: '多个聊天群在转同一张截图。公司暂未回应，交易所公告也无相关披露。可信度需自行判断。',
    source: '市场传闻 · 未证实', tag: '传闻', tone: 'mixed',
    impactsBps: truth ? [100, 18] : [80, -125],
    cards: cards(
      truth ? '公告暂未确认，但近期的招聘岗位、工商信息和供应商互动有对应动作。不是实锤，也不是纯属编造。'
        : '翻遍公告与互动平台没有正式披露，业务节奏也未变化；当前证据更像群聊传言。',
      truth ? '同行没有类似动作。公司现金不算充裕，如果真有大动作，可能需要融资或分期付款。'
        : '同行没有类似动作，公司账面现金也没有变化；等待正式公告。',
      '热度高，但成交并未同步放大；消息源头不清楚。',
    ),
    truth,
  }
}

function shuffled<T>(rng: () => number, items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function storyTime(index: number): string {
  return `08:${String(6 + index * 4).padStart(2, '0')}`
}

export interface MorningResult {
  morning: MorningBrief
  newEvents: ActiveEvent[]
}

export function generateMorning(seed: number, dayIndex: number): MorningResult {
  const rng = rngFor(seed, dayIndex, 'morning-news')
  const news: NewsItem[] = []
  const newEvents: ActiveEvent[] = []
  const dayToken = `${seed.toString(36)}-${dayIndex}`

  const pushStory = (story: Story, stockIds: string[], time: string) => {
    const index = news.length + 1
    const newsId = `n-${dayToken}-${index}`
    const eventId = `e-${dayToken}-${index}`
    news.push({
      id: newsId,
      tag: story.tag,
      time,
      headline: story.headline,
      summary: story.summary,
      source: story.source,
      stockIds,
      tone: story.tone,
      eventId,
      cards: story.cards,
    })
    newEvents.push({ id: eventId, newsId, stockIds, impactsBps: story.impactsBps, ageDays: 0 })
  }

  // Every sector gets a concrete story each morning, so all thirty companies
  // have at least one direct event behind their opening move. The sector's
  // impact is applied to every company in it.
  for (const sector of shuffled(rng, SECTORS)) {
    const sectorStocks = STOCK_DEFS.filter((stock) => stock.sector === sector).map((stock) => stock.id)
    pushStory(buildSectorStory(rng, sector), sectorStocks, storyTime(news.length))
  }

  // Four individual company stories add stock-specific information on top of
  // the sector tone. Any company can get one, regardless of its sector story.
  const companyStocks = shuffled(rng, STOCK_DEFS).slice(0, 4)
  for (const stock of companyStocks) {
    pushStory(buildCompanyStory(rng, stock), [stock.id], storyTime(news.length))
  }

  // About half the days add an unverified rumor for a company that did not get
  // its own story. It sometimes deliberately resolves opposite to its wording.
  if (rng() < 0.55) {
    const untouched = shuffled(rng, STOCK_DEFS.filter((stock) => !companyStocks.some((chosen) => chosen.id === stock.id)))
    if (untouched.length > 0) {
      const rumorStock = untouched[0]
      const rumor = buildRumorStory(rng, rumorStock)
      pushStory(rumor, [rumorStock.id], storyTime(news.length))
    }
  }

  return {
    morning: {
      dayIndex,
      news,
      marketNote: pickOne(rng, MARKET_NOTES),
      quip: pickOne(rng, QUIPS),
      researchUsed: [],
    },
    newEvents,
  }
}

export function cardKey(newsId: string, cardId: string): string {
  return `${newsId}:${cardId}`
}

export function flavorFor(content: string): string {
  for (const label of Object.values(FLAVOR)) {
    if (content.startsWith(label)) return label
  }
  return ''
}

export function stockName(stockId: string): string {
  return STOCK_BY_ID[stockId]?.name ?? stockId
}
