import { pickOne, randInt, rngFor } from './rng'
import { SECTORS, STOCK_DEFS, STOCK_BY_ID } from './universe'
import type { ActiveEvent, MorningBrief, NewsItem, StockDef } from './types'

type Quality = 'strong' | 'normal' | 'fluff'
type Scenario = 'contract' | 'earnings' | 'priceHike' | 'buyback' | 'regulator' | 'cost' | 'earningsMiss'

const FLAVOR: Record<Quality, string> = {
  strong: '硬菜',
  normal: '家常菜',
  fluff: '气氛组',
}

const PROJECTS = [
  '城市冷链仓',
  '东南亚储能柜',
  '便利店早餐柜',
  '低空物流基站',
  '连锁酒店布草',
  '新能源电池托盘',
  '卫星互联网终端',
  '服务器液冷模组',
  '社区冷柜',
  '宠物医院影像系统',
]

const PRODUCTS = [
  '小规格电池',
  '工业涂层',
  '云存储套餐',
  '高纤饼干',
  '旗舰芯片',
  '智能机械臂',
  '冷链箱',
  '工业连接器',
  '影视版权包',
  '医用辅料',
]

const COST_ITEMS = ['铜箔', '锂盐', '包装纸', '天然气', '海运费', '硅片', '乳清粉', '人工成本']

const RUMOR_SUBJECTS = [
  '正在谈一笔大收购',
  '即将拿下一笔神秘的海外大单',
  '准备发布一款“颠覆行业”的新品',
  '要引入一位知名战略投资者',
  '即将收到一笔大额政府补贴',
]

const QUIPS = [
  '先读小报再下单，键盘不会长腿跑。',
  '今天的研究点只有两点，别用来研究午饭吃什么。',
  '消息是消息，价格是价格，仓位是你自己的。',
  '涨停板不会因为你盯得久就开门。',
  '别让分时图决定你的心跳频率。',
  '能收手的时候收一点，小日子不会嫌钱少。',
  '市场每天都有新故事，你的本金可不常更新。',
  '看不懂就少买一点，这不是投资建议，是游戏里的生存本能。',
  '纸上富贵算不上富贵，小铺老板只认生活钱包。',
  '账户红一天别飘，绿一天也别把键盘吃了。',
]

const MARKET_NOTES = [
  '隔夜外盘：没有惊喜，也没有惊吓。',
  '汇率温吞，油价打了个哈欠。',
  '资金面：不松不紧，像周一早上的地铁。',
  '隔壁板块昨天很热闹，今天暂无接力消息。',
  '宏观日历上没什么大事，适合专心看自己的持仓。',
  '银行间市场风平浪静，交易员的咖啡比指数波动大。',
  '今天的行情，可能更多由个股自己的故事决定。',
]

const QUALITIES: Quality[] = ['strong', 'normal', 'fluff']
const POSITIVE_SCENARIOS: Scenario[] = ['contract', 'earnings', 'priceHike', 'buyback']
const NEGATIVE_SCENARIOS: Scenario[] = ['regulator', 'cost', 'earningsMiss']

function cards(original: string, peers: string, heat: string): NewsItem['cards'] {
  return [
    { id: 'original', label: '读原文', content: original },
    { id: 'peers', label: '问同行', content: peers },
    { id: 'heat', label: '看热度', content: heat },
  ]
}

function qualityFromRoll(roll: number): Quality {
  if (roll < 0.32) return 'strong'
  if (roll < 0.78) return 'normal'
  return 'fluff'
}

function negativeQualityFromRoll(roll: number): Quality {
  if (roll < 0.28) return 'strong'
  if (roll < 0.76) return 'normal'
  return 'fluff'
}

function signedImpacts(scenario: Scenario, quality: Quality): { impacts: number[]; tone: NewsItem['tone'] } {
  const positive = POSITIVE_SCENARIOS.includes(scenario)

  if (positive) {
    const table: Record<Exclude<Scenario, 'regulator' | 'cost' | 'earningsMiss'>, Record<Quality, number[]>> = {
      contract: { strong: [520, 110], normal: [290, 50], fluff: [120, -80] },
      earnings: { strong: [480, 60], normal: [250, 20], fluff: [110, -90] },
      priceHike: { strong: [370, 80], normal: [200, 30], fluff: [90, -40] },
      buyback: { strong: [260, 60], normal: [140, 20], fluff: [60, -30] },
    }
    return {
      impacts: table[scenario as Exclude<Scenario, 'regulator' | 'cost' | 'earningsMiss'>][quality],
      tone: quality === 'fluff' ? 'mixed' : 'good',
    }
  }

  const table: Record<'regulator' | 'cost' | 'earningsMiss', Record<Quality, number[]>> = {
    regulator: { strong: [-500, -90], normal: [-250, -30], fluff: [-90, 60] },
    cost: { strong: [-380, -60], normal: [-190, -20], fluff: [-80, 40] },
    earningsMiss: { strong: [-480, -60], normal: [-250, -10], fluff: [-100, 60] },
  }
  return {
    impacts: table[scenario as 'regulator' | 'cost' | 'earningsMiss'][quality],
    tone: quality === 'fluff' ? 'mixed' : 'bad',
  }
}

function companyHeat(quality: Quality, tone: NewsItem['tone'], rng: () => number): string {
  if (tone === 'bad') {
    return pickOne(rng, [
      '讨论区里持仓的人在互相打气，空仓的人在旁边看烟花。热度不低，但更多是情绪，不是基本面已经拐头。',
      '热搜还挂着，可成交已经比早盘冷静了。坏消息的第一波冲击往往最急，后面要看有没有新的实锤。',
    ])
  }
  if (quality === 'strong') {
    return pickOne(rng, [
      '讨论区已经有人在翻同款关键词，热度偏高。开盘可能被抢得很急——研究结论不等于必须追高。',
      '这份公告被转进了好几个群，连平时只聊基金的人也在问。气氛很热，留给冷静思考的时间不多。',
    ])
  }
  if (quality === 'fluff') {
    return pickOne(rng, [
      '标题很响，讨论却不深。开盘可能有人愿意买单，但热度退潮也快，别把音量当含金量。',
      '群里有人发了个“懂了”，可真正点开公告的人不多。情绪来得快，去得也快。',
    ])
  }
  return pickOne(rng, [
    '热度一般，没有全网刷屏。股价更可能按原来的节奏走，而不是突然被抬上天。',
    '讨论量比平时多一点，但远没到拥挤。好消息有，追价的人未必有那么多。',
  ])
}

interface CompanyStory {
  scenario: Scenario
  headline: string
  summary: string
  source: string
  tag: NewsItem['tag']
  tone: NewsItem['tone']
  impactsBps: number[]
  cards: NewsItem['cards']
}

function buildCompanyStory(rng: () => number, stock: StockDef): CompanyStory {
  const positive = rng() < 0.57
  const scenario = positive ? pickOne(rng, POSITIVE_SCENARIOS) : pickOne(rng, NEGATIVE_SCENARIOS)
  const quality = positive ? qualityFromRoll(rng()) : negativeQualityFromRoll(rng())
  const { impacts, tone } = signedImpacts(scenario, quality)
  const time = `08:${randInt(rng, 5, 46).toString().padStart(2, '0')}`
  void time

  if (scenario === 'contract') {
    const project = pickOne(rng, PROJECTS)
    const ratio = quality === 'strong' ? randInt(rng, 26, 52) : quality === 'normal' ? randInt(rng, 9, 22) : randInt(rng, 2, 6)
    const amount = (0.6 + rng() * 5.4).toFixed(1)
    const prepay = quality === 'strong' ? 30 : quality === 'normal' ? 15 : 0
    const headline = `「${stock.name}」拿下${project}订单`
    const summary = `公告称，公司签署约 ${amount} 亿元合同${prepay ? '，并已收到部分预付款' : ''}。听着挺大，具体还要看它占营收多少、什么时候交付。`
    return {
      scenario,
      headline,
      summary,
      source: '公司公告',
      tag: '公告',
      tone,
      impactsBps: impacts,
      cards: cards(
        `${FLAVOR[quality]}。翻公告：合同金额约 ${amount} 亿元，约为上年营收的 ${ratio}%；${prepay ? `预付款比例约 ${prepay}%，` : '暂未披露预付款，'}交付周期排到 ${randInt(rng, 2, 8)} 个季度后。`,
        quality === 'strong'
          ? '同行最近没有跟着宣布同量级订单，说明这不像是行业集体涨价，更像是公司自己吃到了一口。'
          : quality === 'normal'
            ? '同行的订单也在温和恢复，行业景气不差，但这份合同并非独家惊喜。'
            : '对比同行，大家拿的都是“意向合作”或“框架协议”，真正落进利润表的金额通常要打折。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'earnings') {
    const growth = quality === 'strong' ? randInt(rng, 65, 130) : quality === 'normal' ? randInt(rng, 22, 55) : randInt(rng, 8, 20)
    return {
      scenario,
      headline: `「${stock.name}」半年报预喜：净利同比预增 ${growth}%`,
      summary: `业绩预告显示，预计净利润同比增长 ${growth}%。${quality === 'fluff' ? '不过利润里有不少“非经常性”的帮忙。' : '公司称主要来自主营业务。'}`,
      source: '业绩预告',
      tag: '公告',
      tone,
      impactsBps: impacts,
      cards: cards(
        quality === 'strong'
          ? `拆开看，增长主要来自销量和毛利同步改善，非经常性损益占比很低。这叫赚得比较像正经生意。`
          : quality === 'normal'
            ? '增长主要来自主业，但去年同期基数偏低，含金量算中上，不用把油门踩到底。'
            : '拆开看，相当一部分利润来自出售资产或政府补助。数字是真的，可持续性就不好说了。',
        quality === 'strong'
          ? '同行业公司也报喜，但这家增速明显领先，毛利率还比去年高。'
          : quality === 'normal'
            ? '同行增速大多在中个位数，这家算跑在前面，但还谈不上断层。'
            : '同行里也有靠非经常性损益扮靓报表的，看到这种“一次性惊喜”要多留个心眼。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'priceHike') {
    const product = pickOne(rng, PRODUCTS)
    const pct = quality === 'strong' ? randInt(rng, 8, 18) : quality === 'normal' ? randInt(rng, 4, 9) : randInt(rng, 2, 5)
    return {
      scenario,
      headline: `「${stock.name}」主力产品出厂价拟上调 ${pct}%`,
      summary: '公司向渠道发了调价通知。涨价能不能真正增厚利润，要看销量会不会被价格吓跑。',
      source: '公司公告',
      tag: '公告',
      tone,
      impactsBps: impacts,
      cards: cards(
        quality === 'strong'
          ? `调价函是真的。主力${product}新价格已被多数核心经销商接受，渠道库存也偏低，历史上这种组合对毛利更友好。`
          : quality === 'normal'
            ? `调价函是真的，但只有部分${product}经销商接受新价格，其余仍在观望。方向不错，力度别想太满。`
            : `涨价函只针对少部分${product}，仍处于“协商阶段”，未必落地；标题里的“上调”更像个愿望。`,
        quality === 'strong'
          ? '同行目前没有同步大幅提价，说明主导权在这家公司手里。'
          : quality === 'normal'
            ? '同行有的在提价，有的在促销，行业价盘稳中带乱，不能简单类比。'
            : '竞争对手没有动作，反而在渠道里悄悄做促销，涨价可能只是纸面威风。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'buyback') {
    const amount = randInt(rng, 2, 9)
    return {
      scenario,
      headline: `「${stock.name}」抛出不超 ${amount} 亿元回购方案`,
      summary: '公司拟使用自有资金回购股份，期限 12 个月。回购用途和实际执行力度，比公告标题更重要。',
      source: '公司公告',
      tag: '公告',
      tone,
      impactsBps: impacts,
      cards: cards(
        quality === 'strong'
          ? '回购金额约占流通市值的 3% 以上，且用于注销；资金来源为自有资金，不像纯打气。'
          : quality === 'normal'
            ? '回购金额不算小，但用途是员工持股，后续可能卖掉；托底信号有，力度中等。'
            : '下限只有“一小口”，期限 12 个月、用途还是员工持股；形式大于当下的买盘。',
        '同行今年也忙着回购，投资者已经有点审美疲劳。关键要看是否注销、是否真的掏钱。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'regulator') {
    const doc = pickOne(rng, ['监管工作函', '关注函', '问询函'])
    const matter = pickOne(rng, ['信披完整性', '业绩预告差异', '关联交易', '股价异动'])
    return {
      scenario,
      headline: `「${stock.name}」收到${doc}：请说明${matter}`,
      summary: '公司需就有关事项作出书面说明。收到函件不等于被处罚，但短期不确定性增加了。',
      source: '交易所公开信息',
      tag: '公告',
      tone,
      impactsBps: impacts,
      cards: cards(
        quality === 'strong'
          ? `函件点名要求核查${matter}，并追问是否存在应披露未披露事项。先别把它当普通例行公事。`
          : quality === 'normal'
            ? `属于监管问询，公司已作部分回复。${matter}的问题不算小，但也远没到“天塌了”。`
            : `是例行问询，以往同类公司也常收；没有新的实质性指控，更多是短期扰动。`,
        '同行里也偶尔收函，市场通常看回函态度和后续是否落地处罚，而不是只看公告标题。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  if (scenario === 'cost') {
    const costItem = pickOne(rng, COST_ITEMS)
    const pct = quality === 'strong' ? randInt(rng, 12, 25) : quality === 'normal' ? randInt(rng, 5, 11) : randInt(rng, 2, 4)
    return {
      scenario,
      headline: `「${stock.name}」上游${costItem}涨价，毛利或承压`,
      summary: `调研纪要显示，${costItem}价格环比上行。公司称能否顺利向下游转嫁，还要观察。`,
      source: '机构调研纪要',
      tag: '解读',
      tone,
      impactsBps: impacts,
      cards: cards(
        quality === 'strong'
          ? `${costItem}涨幅约 ${pct}%，而公司对下游几乎没有提价能力；用上一季度销量粗算，毛利率会被明显挤一截。`
          : quality === 'normal'
            ? `${costItem}价格涨了约 ${pct}%，但公司有部分长协锁价，影响会被摊薄，真正压力大概在下一个季度。`
            : `${costItem}只是小幅上涨 ${pct}%，且公司主要靠长协采购，短期利润表几乎感觉不到。`,
        '同行也在承受同样的成本压力，但龙头的议价能力更强；如果这家转嫁不出去，份额可能反而被抢。',
        companyHeat(quality, tone, rng),
      ),
    }
  }

  // earningsMiss
  const drop = quality === 'strong' ? randInt(rng, 35, 75) : quality === 'normal' ? randInt(rng, 10, 30) : randInt(rng, 3, 9)
  return {
    scenario: 'earningsMiss',
    headline: `「${stock.name}」业绩预告“变脸”：净利预降 ${drop}%`,
    summary: `公司预计净利润同比下降 ${drop}%。是主业真的变差，还是一次性的数字游戏，要看拆开后的细节。`,
    source: '业绩预告',
    tag: '公告',
    tone,
    impactsBps: impacts,
    cards: cards(
      quality === 'strong'
        ? '主业销量和毛利率一起下滑，费用还在涨，不是一次性因素。这个降幅比市场原本担心的还差。'
        : quality === 'normal'
          ? '受需求偏弱和费用增加影响，经营确实在走弱，但幅度大致在可消化范围内。'
          : '下滑主要因为去年同期基数太高，而且公司上季度已提前提示过。利空大多在预期里。',
      quality === 'strong'
        ? '同行也普遍承压，但这家降幅更大，说明问题不只是行业景气。'
        : quality === 'normal'
          ? '同行增速也慢了下来，整个行业都不轻松，但这家并未掉队太多。'
          : '同行同样面对高基数，市场早有心理准备；这份预告不算新的惊吓。',
      companyHeat(quality, tone, rng),
    ),
  }
}

function buildSectorStory(
  rng: () => number,
  sector: string,
): { headline: string; summary: string; source: string; tag: NewsItem['tag']; tone: NewsItem['tone']; impactsBps: number[]; cards: NewsItem['cards'] } {
  const good = rng() < 0.56
  const quality = good ? qualityFromRoll(rng()) : negativeQualityFromRoll(rng())
  if (good) {
    const impacts = quality === 'strong' ? [230, 50] : quality === 'normal' ? [130, 20] : [70, -30]
    return {
      headline: pickOne(rng, [
        `「${sector}」板块迎来一揽子暖风：设备更新、补贴与融资支持`,
        `「${sector}」排产环比回暖，渠道补库意愿提高`,
        `多部门开会点名「${sector}」，要求加快重点项目落地`,
      ]),
      summary: `多条行业消息都指向「${sector}」需求或政策环境改善。不过板块性利好摊到每家公司头上，常常会变薄。`,
      source: '行业快讯',
      tag: '行业',
      tone: quality === 'fluff' ? 'mixed' : 'good',
      impactsBps: impacts,
      cards: cards(
        quality === 'strong'
          ? '翻原文：这次不是“研究研究”，文件附了明确的订单/补贴额度与执行时间表，最先受益的是板块里有产能的几家公司。'
          : quality === 'normal'
            ? '方向明确、口径积极，但落地细则还要等地方版本，短线更多是情绪修复，业绩兑现慢半拍。'
            : '是一份常态化会议通稿，没有新增资金、没有量化目标。属于“正确的废话”，别自己加戏。',
        '看同行：板块里并非家家受益。订单和现金流好的公司更有底气，纯靠概念的往往只跟一天。',
        '看热度：板块里已经有人提前埋伏，集体高开后容易出现“强的买不到、买到的不强”。',
      ),
    }
  }

  const impacts = quality === 'strong' ? [-240, -50] : quality === 'normal' ? [-130, -20] : [-70, 30]
  return {
    headline: pickOne(rng, [
      `「${sector}」价格战升温，市场担心利润率再下一台阶`,
      `「${sector}」上游原材料与人工成本同步抬头`,
      `「${sector}」新增产能集中投放，供需格局或转松`,
    ]),
    summary: `几条行业信息都在说「${sector}」的日子没那么好过了。但行业坏消息不等于每家公司的财报都会一样难看。`,
    source: '行业快讯',
    tag: '行业',
    tone: quality === 'fluff' ? 'mixed' : 'bad',
    impactsBps: impacts,
    cards: cards(
      quality === 'strong'
        ? '翻原文：多家头部公司同时下调报价，新增产能还在投放，行业利润率可能遇到实打实的挤压，不是嘴上喊喊。'
        : quality === 'normal'
          ? '成本端有压力，价格端还没稳，行业利润会抖一抖，但龙头有长协和规模优势，不至于伤筋动骨。'
          : '是自媒体把个别经销商的促销说成了“全行业崩盘”。翻完原始数据，行业均价只波动了一点点。',
      '看同行：关注成本能转嫁给谁。议价能力弱的公司先挨打，有品牌或技术壁垒的相对抗揍。',
      '看热度：板块绿了一下，讨论区立刻分成“抄底派”和“快跑派”，分歧很大意味着波动也不会小。',
    ),
  }
}

function buildRumorStory(rng: () => number, stock: StockDef): { headline: string; summary: string; source: string; tag: NewsItem['tag']; tone: NewsItem['tone']; impactsBps: number[]; cards: NewsItem['cards']; truth: boolean } {
  const subject = pickOne(rng, RUMOR_SUBJECTS)
  const truth = rng() < 0.42
  const heat = pickOne(rng, [
    '几个百人聊天群都在转同一张截图，源头却找不到。越传越像真的，越像真的越要多问一句：谁先买的？',
    '消息传得飞快，讨论区已经有人画好了“三连板”路线图。热度很高，但成交量还没明显放大。',
    '小道消息的帖子很快就沉了，热度一般，市场似乎并没有当真。',
  ])
  return {
    headline: `路边社：「${stock.name}」${subject}？`,
    summary: '多个聊天群流传这一说法。公司暂未回应，公告里也还没有。传闻的可信度，需要你自己掂量。',
    source: '市场传闻 · 未获证实',
    tag: '传闻',
    tone: 'mixed',
    impactsBps: truth ? [100, 20] : [80, -130],
    cards: cards(
      truth
        ? '翻公告暂时没有直接确认，但公司最近的招聘岗位、工商变更和供应商互动，都像是“有点影子”。不能当实锤，但也不是纯空气。'
        : '翻遍公告与互动平台：没有任何正式披露，连模糊暗示都没有。公司账面节奏也没变化，更像群聊文学。',
      truth
        ? '同行没有类似动作。公司现金不算特别充裕，如果真有大动作，大概率要融资或分期付款。'
        : '同行没有类似动作，公司账面现金也没有明显变化。越离谱的故事，越需要一份正式公告来兜底。',
      heat,
    ),
    truth,
  }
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

  const primaryStock = pickOne(rng, STOCK_DEFS)
  const primary = buildCompanyStory(rng, primaryStock)
  const primaryId = `n-${dayToken}-1`
  const primaryEventId = `e-${dayToken}-1`
  news.push({
    id: primaryId,
    tag: primary.tag,
    time: `08:${randInt(rng, 5, 45).toString().padStart(2, '0')}`,
    headline: primary.headline,
    summary: primary.summary,
    source: primary.source,
    stockIds: [primaryStock.id],
    tone: primary.tone,
    eventId: primaryEventId,
    cards: primary.cards,
  })
  newEvents.push({ id: primaryEventId, newsId: primaryId, stockIds: [primaryStock.id], impactsBps: primary.impactsBps, ageDays: 0 })

  const sectorChoices = SECTORS.filter((item) => item !== primaryStock.sector)
  const sector = pickOne(rng, sectorChoices.length > 0 ? sectorChoices : SECTORS)
  const sectorStory = buildSectorStory(rng, sector)
  const sectorId = `n-${dayToken}-2`
  const sectorEventId = `e-${dayToken}-2`
  const sectorStocks = STOCK_DEFS.filter((stock) => stock.sector === sector).map((stock) => stock.id)
  news.push({
    id: sectorId,
    tag: sectorStory.tag,
    time: `08:${randInt(rng, 20, 52).toString().padStart(2, '0')}`,
    headline: sectorStory.headline,
    summary: sectorStory.summary,
    source: sectorStory.source,
    stockIds: sectorStocks,
    tone: sectorStory.tone,
    eventId: sectorEventId,
    cards: sectorStory.cards,
  })
  newEvents.push({ id: sectorEventId, newsId: sectorId, stockIds: sectorStocks, impactsBps: sectorStory.impactsBps, ageDays: 0 })

  if (rng() < 0.66) {
    const candidates = STOCK_DEFS.filter((stock) => stock.id !== primaryStock.id)
    const rumorStock = pickOne(rng, candidates)
    const rumor = buildRumorStory(rng, rumorStock)
    const rumorId = `n-${dayToken}-3`
    const rumorEventId = `e-${dayToken}-3`
    news.push({
      id: rumorId,
      tag: '传闻',
      time: `08:${randInt(rng, 36, 56).toString().padStart(2, '0')}`,
      headline: rumor.headline,
      summary: rumor.summary,
      source: rumor.source,
      stockIds: [rumorStock.id],
      tone: rumor.tone,
      eventId: rumorEventId,
      cards: rumor.cards,
    })
    newEvents.push({ id: rumorEventId, newsId: rumorId, stockIds: [rumorStock.id], impactsBps: rumor.impactsBps, ageDays: 0 })
  } else if (news.length === 2) {
    const bonusStock = pickOne(rng, STOCK_DEFS)
    const bonus = buildCompanyStory(rng, bonusStock)
    const bonusId = `n-${dayToken}-3`
    const bonusEventId = `e-${dayToken}-3`
    news.push({
      id: bonusId,
      tag: bonus.tag,
      time: `08:${randInt(rng, 34, 55).toString().padStart(2, '0')}`,
      headline: bonus.headline,
      summary: bonus.summary,
      source: bonus.source,
      stockIds: [bonusStock.id],
      tone: bonus.tone,
      eventId: bonusEventId,
      cards: bonus.cards,
    })
    newEvents.push({ id: bonusEventId, newsId: bonusId, stockIds: [bonusStock.id], impactsBps: bonus.impactsBps, ageDays: 0 })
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
  if (content.startsWith('硬菜')) return '硬菜'
  if (content.startsWith('家常菜')) return '家常菜'
  if (content.startsWith('气氛组')) return '气氛组'
  return ''
}

export function stockName(stockId: string): string {
  return STOCK_BY_ID[stockId]?.name ?? stockId
}
