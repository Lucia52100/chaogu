export type Board = 'main' | 'chinext' | 'star'
export type Sector = '消费' | '科技' | '制造' | '医药' | '文旅'
export type RiskStyle = 'calm' | 'normal' | 'wild'
export type RunMode = 'fixed' | 'infinite'
export type Side = 'buy' | 'sell'
export type OrderType = 'limit' | 'market' | 'afterHours'
export type OrderStatus = 'pending' | 'partial' | 'filled' | 'cancelled' | 'expired'
export type RunPhase = 'morning' | 'trading' | 'closed' | 'finished'
export type Speed = 1 | 2 | 4
export type FinishReason = 'season' | 'voluntary' | 'restart'

export interface StockDef {
  id: string
  code: string
  name: string
  board: Board
  sector: Sector
  startFen: number
  sigma: number
  baseLots: number
  /** The product or service this company actually sells. Used to build coherent morning news. */
  offering: string
  /** The company's main cost input. Used to build coherent morning news. */
  input: string
  blurb: string
  funFact: string
  riskWarning?: boolean
}

export interface BookLevel {
  priceFen: number
  qtyShares: number
}

export interface OrderBook {
  asks: BookLevel[]
  bids: BookLevel[]
}

/** For after-hours fixed-price trading. buyShares = other buyers (we can sell into it); sellShares = other sellers (we can buy from it). */
export interface AfterHoursPool {
  buyShares: number
  sellShares: number
}

export interface StockState {
  id: string
  prevCloseFen: number
  openFen: number
  priceFen: number
  highFen: number
  lowFen: number
  limitUpFen: number
  limitDownFen: number
  volumeShares: number
  turnoverFen: number
  dayPathFen: number[]
  book: OrderBook
  afterHours: AfterHoursPool
}

export interface NewsResearchCard {
  id: 'original' | 'peers' | 'heat'
  label: string
  content: string
}

export interface NewsItem {
  id: string
  tag: '公告' | '行业' | '传闻' | '解读'
  time: string
  headline: string
  summary: string
  source: string
  stockIds: string[]
  tone: 'good' | 'bad' | 'mixed' | 'neutral'
  eventId?: string
  cards: NewsResearchCard[]
}

export interface ActiveEvent {
  id: string
  newsId: string
  stockIds: string[]
  /** Daily return contribution in basis points (1 bp = 0.01%). */
  impactsBps: number[]
  ageDays: number
}

export interface MorningBrief {
  dayIndex: number
  news: NewsItem[]
  marketNote: string
  quip: string
  researchUsed: string[]
}

export interface Order {
  id: string
  stockId: string
  side: Side
  type: OrderType
  priceFen: number | null
  qtyShares: number
  filledQty: number
  filledAmountFen: number
  feeAccumulatedFen: number
  reservedFen: number
  dayIndex: number
  placeSeq: number
  createdAtTick: number
  status: OrderStatus
  statusReason: string
}

export interface Fill {
  id: string
  orderId: string
  stockId: string
  side: Side
  qtyShares: number
  priceFen: number
  amountFen: number
  feeFen: number
  dayIndex: number
  tickIndex: number
  kind: 'trade' | 'liquidation'
}

export interface Position {
  stockId: string
  qtyShares: number
  sellableShares: number
  frozenShares: number
  costBasisFen: number
}

export interface DailySummary {
  dayIndex: number
  startEquityFen: number
  endEquityFen: number
  pnlFen: number
  pnlPct: number
  feesFen: number
  realizedTodayFen: number
  tradeCount: number
  orderCount: number
  expiredCount: number
  cancelledCount: number
  topGainId?: string
  topGainPctBps?: number
  topLoseId?: string
  topLosePctBps?: number
  notes: string[]
}

export interface RunState {
  id: string
  seed: number
  seedLabel: string
  mode: RunMode
  totalDays: number | null
  riskStyle: RiskStyle
  dayIndex: number
  tickIndex: number
  phase: RunPhase
  speed: Speed
  autoPlay: boolean
  startedAt: number
  finishedAt?: number
  finishReason?: FinishReason
  initialCapitalFen: number
  cashFen: number
  positions: Record<string, Position>
  orders: Order[]
  fills: Fill[]
  stocks: Record<string, StockState>
  morning: MorningBrief
  activeEvents: ActiveEvent[]
  researchPoints: number
  dayStartEquityFen: number
  dayStartFeesFen: number
  dayRealizedStartFen: number
  daySummary?: DailySummary | null
  realizedPnlFen: number
  cashedOutFen: number
  totalFeesFen: number
  dailyCloses: Record<string, number[]>
  nextOrderSeq: number
  nextFillSeq: number
  /** Optional morning status note from the life system. */
  lifeNote?: string
}

export interface RunHistoryItem {
  id: string
  mode: RunMode
  totalDays: number | null
  daysPlayed: number
  riskStyle: RiskStyle
  seedLabel: string
  finishedAt: number
  finishReason: FinishReason
  initialCapitalFen: number
  finalEquityFen: number
  totalReturnPct: number
  realizedPnlFen: number
  cashedOutFen: number
  feesFen: number
  grade: string
}

export type LifeCategory = 'food' | 'wear' | 'home' | 'move'
export type TraitId = 'research' | 'composure' | 'fortune'
export type ItemShelf = 'study' | 'rest' | 'homeware' | 'green' | 'hobby'

export interface LifeItemDef {
  id: string
  name: string
  shelf: ItemShelf
  priceFen: number
  trait: TraitId
  points: number
  blurb: string
  image: string
  /** Position inside the 3D room. */
  x: number
  y: number
  z: number
  scale?: number
  glow?: boolean
}

export interface LifeBill {
  runId: string
  dayIndex: number
  rawCostFen: number
  paidFen: number
  fromWalletFen: number
  fromCashFen: number
  careAfter: Record<LifeCategory, number>
  note: string
}

export interface LifeState {
  walletFen: number
  itemsOwned: string[]
  /** Owned objects currently on display in the little room. */
  placedIds: string[]
  lifetimeWithdrawnFen: number
  lifetimeSpentFen: number
  gamesPlayed: number
  bestLifeLevel: number
  /** Today's chosen plan in each of the four corners of ordinary life. */
  plans: Record<LifeCategory, string>
  /** How well this corner of life is currently looked after (0–100). */
  care: Record<LifeCategory, number>
  lastBill?: LifeBill | null
}

export interface AccountData {
  version: 2
  name: string
  createdAt: number
  life: LifeState
  run: RunState | null
  history: RunHistoryItem[]
  lastSavedAt: number
}

export interface NewRunOptions {
  mode: RunMode
  totalDays?: number | null
  riskStyle: RiskStyle
  seedLabel?: string
}

export interface OrderInput {
  stockId: string
  side: Side
  type: OrderType
  priceFen: number | null
  qtyShares: number
}

export interface EngineResult {
  run: RunState
  ok: boolean
  error?: string
  message?: string
  orderId?: string
  filledQty?: number
  filledAmountFen?: number
  feeFen?: number
}

export interface OrderPreview {
  side: Side
  requestedQty: number
  fillQty: number
  remainingQty: number
  avgFillPriceFen: number
  grossAmountFen: number
  feeFen: number
  netAmountFen: number
  restQty: number
}
