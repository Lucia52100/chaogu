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
  { id: 'mailang', code: 'HF01', name: '麦浪食品', board: 'main', sector: '消费', startFen: 1860, sigma: 0.011, baseLots: 24,
    offering: '燕麦奶与烘焙产品', input: '小麦与糖', blurb: '面包、饼干和燕麦奶。', funFact: '原料表里的常客是小麦和糖。' },
  { id: 'chengchuan', code: 'HF02', name: '澄川新材', board: 'main', sector: '制造', startFen: 2740, sigma: 0.014, baseLots: 16,
    offering: '工业涂层与环保材料', input: '化工树脂', blurb: '工业涂层、环保材料。', funFact: '车间开工，先看下游订单。' },
  { id: 'yunzhan', code: 'HF03', name: '云栈数据', board: 'main', sector: '科技', startFen: 4260, sigma: 0.019, baseLots: 18,
    offering: '服务器托管与算力租赁', input: '电力与服务器', blurb: '服务器、机柜和算力租约。', funFact: '机柜一开，电表就走。' },
  { id: 'songguo', code: 'HF04', name: '松果家居', board: 'main', sector: '消费', startFen: 1560, sigma: 0.012, baseLots: 20,
    offering: '沙发、收纳与定制柜', input: '板材与布料', blurb: '沙发、柜子和收纳盒。', funFact: '交房多，订单才会多。' },
  { id: 'chaoxi', code: 'HF05', name: '潮汐物流', board: 'main', sector: '制造', startFen: 820, sigma: 0.013, baseLots: 28,
    offering: '港口集运与冷链线路', input: '柴油', blurb: '港口到门口的集运网络。', funFact: '柴油和运价常在同一条路上。' },
  { id: 'zhixia', code: 'HF06', name: '知夏医药', board: 'main', sector: '医药', startFen: 3380, sigma: 0.016, baseLots: 12,
    offering: '仿制药与在研新药', input: '原料药', blurb: '成熟仿制药和新药管线。', funFact: '试验入组速度很关键。' },
  { id: 'qingning', code: 'HF07', name: '青柠影业', board: 'main', sector: '消费', startFen: 960, sigma: 0.02, baseLots: 20,
    offering: '电影、短剧与发行服务', input: '拍摄制作', blurb: '电影、短剧和发行。', funFact: '票房看档期，收入分成看合同。' },
  { id: 'daixing', code: 'HF08', name: '*ST待醒', board: 'main', sector: '文旅', startFen: 420, sigma: 0.022, baseLots: 18,
    offering: '古镇景区与酒店', input: '景区维护', blurb: '老牌古镇景区和酒店。', funFact: '主板风险警示股涨跌幅为 10%。', riskWarning: true },
  { id: 'maozhao', code: 'CY01', name: '猫爪电池', board: 'chinext', sector: '科技', startFen: 2730, sigma: 0.026, baseLots: 12,
    offering: '小动力电池与电机', input: '锂盐与镍材', blurb: '两轮车和园林工具电池。', funFact: '锂盐报价直接影响成本。' },
  { id: 'huomiao', code: 'CY02', name: '火苗机器人', board: 'chinext', sector: '制造', startFen: 4650, sigma: 0.03, baseLots: 10,
    offering: '工业机械臂与人形机器人', input: '减速器与伺服电机', blurb: '工厂机械臂和双足平台。', funFact: '订单落地比概念视频慢。' },
  { id: 'yuemian', code: 'KC01', name: '月面芯片', board: 'star', sector: '科技', startFen: 6180, sigma: 0.032, baseLots: 8,
    offering: '工业控制芯片与车规 SoC', input: '晶圆代工', blurb: '工控芯片和车规级主控。', funFact: '流片一次，开发支出跳一格。' },
  { id: 'lanjing', code: 'KC02', name: '蓝鲸航天', board: 'star', sector: '制造', startFen: 3520, sigma: 0.034, baseLots: 9,
    offering: '卫星结构件与星载电源', input: '特种合金', blurb: '商业卫星的骨架和电源。', funFact: '发射排期决定交付节奏。' },
  { id: 'baixiang', code: 'HF09', name: '百香饮品', board: 'main', sector: '消费', startFen: 2130, sigma: 0.013, baseLots: 18,
    offering: '气泡水与植物饮料', input: '白砂糖与果汁浓缩液', blurb: '气泡水、植物饮料和茶饮。', funFact: '夏天多卖几箱，冬天看新品。' },
  { id: 'mubai', code: 'HF10', name: '木白户外', board: 'main', sector: '消费', startFen: 1760, sigma: 0.015, baseLots: 16,
    offering: '帐篷、冲锋衣与户外鞋', input: '防水面料', blurb: '帐篷、冲锋衣和徒步鞋。', funFact: '天气和假期一起决定客流。' },
  { id: 'tangji', code: 'CY03', name: '糖记零食', board: 'chinext', sector: '消费', startFen: 1450, sigma: 0.022, baseLots: 22,
    offering: '坚果礼盒与渠道零食', input: '坚果原料', blurb: '坚果、果干和量贩零食。', funFact: '礼盒季很热闹，平日看复购。' },
  { id: 'xingchuan', code: 'HF11', name: '星川光电', board: 'main', sector: '科技', startFen: 3220, sigma: 0.018, baseLots: 18,
    offering: '光纤连接器与工业激光器', input: '光学玻璃', blurb: '光纤连接器和工业激光器。', funFact: '数据中心扩建常常带来订单。' },
  { id: 'shiyin', code: 'KC03', name: '识音智能', board: 'star', sector: '科技', startFen: 4890, sigma: 0.03, baseLots: 10,
    offering: '语音识别模组与智能座舱方案', input: 'AI 推理芯片', blurb: '语音模组和座舱软件。', funFact: '客户量产，收入才确认。' },
  { id: 'linxi', code: 'CY04', name: '临汐安全', board: 'chinext', sector: '科技', startFen: 2410, sigma: 0.025, baseLots: 16,
    offering: '防火墙与企业数据安全', input: '安全研发人员', blurb: '防火墙、零信任和应急服务。', funFact: '续费率比新签增速更安静。' },
  { id: 'qiaoxing', code: 'HF12', name: '桥兴重工', board: 'main', sector: '制造', startFen: 1180, sigma: 0.015, baseLots: 24,
    offering: '桥梁钢构与港口吊机', input: '钢材与焊材', blurb: '桥梁钢构、港口吊机。', funFact: '基建开工节奏就是订货节奏。' },
  { id: 'ruibo', code: 'HF13', name: '锐铂精工', board: 'main', sector: '制造', startFen: 2540, sigma: 0.017, baseLots: 16,
    offering: '精密轴承与数控机床主轴', input: '轴承钢', blurb: '精密轴承和机床主轴。', funFact: '国产替代看台架验证时长。' },
  { id: 'baicao', code: 'HF14', name: '百草生物', board: 'main', sector: '医药', startFen: 2840, sigma: 0.018, baseLots: 14,
    offering: '中药颗粒与原料种植', input: '药材与包材', blurb: '中药配方颗粒和药材种植。', funFact: '药材价格有大小年。' },
  { id: 'kanghe', code: 'HF15', name: '康禾医疗', board: 'main', sector: '医药', startFen: 1920, sigma: 0.014, baseLots: 20,
    offering: '血糖仪与家用监测耗材', input: '传感器与电池', blurb: '家用血糖仪、试纸和耗材。', funFact: '试纸复购决定利润厚度。' },
  { id: 'xinyan', code: 'KC04', name: '心研医械', board: 'star', sector: '医药', startFen: 5320, sigma: 0.028, baseLots: 9,
    offering: '介入瓣膜与心血管器械', input: '医用合金与临床试验', blurb: '介入瓣膜和心血管器械。', funFact: '入院和集采都比试验更现实。' },
  { id: 'yuchang', code: 'CY05', name: '愈常诊断', board: 'chinext', sector: '医药', startFen: 3690, sigma: 0.026, baseLots: 10,
    offering: '体外诊断试剂与检测设备', input: '诊断酶与生物原料', blurb: '检测试剂、分析仪和配套服务。', funFact: '装机是开始，试剂上量才是收入。' },
  { id: 'beian', code: 'HF16', name: '北岸药材', board: 'main', sector: '医药', startFen: 890, sigma: 0.016, baseLots: 26,
    offering: '药材种植与饮片加工', input: '种苗与气候', blurb: '药材基地和中药饮片。', funFact: '天气影响收成，库存影响价格。' },
  { id: 'pengyou', code: 'HF17', name: '篷游露营', board: 'main', sector: '文旅', startFen: 1240, sigma: 0.016, baseLots: 20,
    offering: '露营地、帐篷酒店与营地餐饮', input: '营地扩建', blurb: '帐篷酒店、营地和餐饮。', funFact: '周末入住率最诚实。' },
  { id: 'jichuan', code: 'CY06', name: '极川滑雪', board: 'chinext', sector: '文旅', startFen: 2910, sigma: 0.025, baseLots: 14,
    offering: '滑雪场运营与雪具租赁', input: '造雪用电', blurb: '雪道、缆车和雪具租赁。', funFact: '雪季短，电费长。' },
  { id: 'muyu', code: 'HF18', name: '木与民宿', board: 'main', sector: '文旅', startFen: 760, sigma: 0.015, baseLots: 26,
    offering: '古镇民宿与周末度假', input: '租金与布草', blurb: '古镇民宿和周末套餐。', funFact: '入住率一低，固定成本就抬头。' },
  { id: 'yexing', code: 'HF19', name: '夜行巴士', board: 'main', sector: '文旅', startFen: 610, sigma: 0.014, baseLots: 28,
    offering: '夜游巴士与城市观光线路', input: '车辆维护与司机排班', blurb: '城市夜游巴士和观光线路。', funFact: '上座率和油价一起看。' },
  { id: 'xinglan', code: 'KC05', name: '星澜演艺', board: 'star', sector: '文旅', startFen: 4350, sigma: 0.026, baseLots: 10,
    offering: '现场演艺、票务与 IP 巡演', input: '场馆租金', blurb: '音乐节、演出和 IP 巡演。', funFact: '售罄是好事，成本也要算。' },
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
