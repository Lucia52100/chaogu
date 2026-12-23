import { cardKey, generateMorning } from './news'
import { clamp, gaussian, hashParts, pickOne, randInt, rngFor } from './rng'
import type {
  ActiveEvent,
  AfterHoursPool,
  DailySummary,
  EngineResult,
  Fill,
  MorningBrief,
  NewRunOptions,
  Order,
  OrderBook,
  OrderInput,
  OrderPreview,
  RiskStyle,
  RunState,
  Side,
  StockDef,
  StockState,
} from './types'
import {
  AFTER_HOURS_TICK,
  CLOSE_TICK,
  INITIAL_CAPITAL_FEN,
  LOT_SIZE,
  STOCK_BY_ID,
  STOCK_DEFS,
  STOCK_IDS,
  formatMoney,
  formatPct,
  limitRateFor,
} from './universe'

const MAX_FIXED_DAYS = 2000
export const MIN_FIXED_DAYS = 1
const MAX_ORDERS_RETAINED = 900
const MAX_FILLS_RETAINED = 1200
const MAX_DAILY_CLOSES = 600
const MAX_ACTIVE_EVENT_AGE = 8
const CLOCK_POINTS = AFTER_HOURS_TICK + 1

export interface FeeBreakdown {
  commissionFen: number
  transferFen: number
  stampFen: number
  totalFen: number
}

/**
 * CN-A-2026.07 cost assumptions for the game:
 * - commission: 0.03%, minimum ¥5
 * - transfer fee: 0.001% both sides
 * - stamp duty: 0.05% on sells only
 */
export function feeBreakdown(side: Side, amountFen: number): FeeBreakdown {
  if (amountFen <= 0) return { commissionFen: 0, transferFen: 0, stampFen: 0, totalFen: 0 }
  const commissionFen = Math.max(500, Math.round(amountFen * 0.0003))
  const transferFen = Math.round(amountFen * 0.00001)
  const stampFen = side === 'sell' ? Math.round(amountFen * 0.0005) : 0
  return {
    commissionFen,
    transferFen,
    stampFen,
    totalFen: commissionFen + transferFen + stampFen,
  }
}

export function calcFees(side: Side, amountFen: number): number {
  return feeBreakdown(side, amountFen).totalFen
}

export function riskScaleFor(style: RiskStyle): number {
  if (style === 'calm') return 0.62
  if (style === 'wild') return 1.5
  return 1
}

function isOpen(order: Order): boolean {
  return order.status === 'pending' || order.status === 'partial'
}

function initialStockState(def: StockDef): StockState {
  const rate = limitRateFor(def)
  return {
    id: def.id,
    prevCloseFen: def.startFen,
    openFen: def.startFen,
    priceFen: def.startFen,
    highFen: def.startFen,
    lowFen: def.startFen,
    limitUpFen: Math.max(def.startFen + 1, Math.round(def.startFen * (1 + rate))),
    limitDownFen: Math.max(1, Math.round(def.startFen * (1 - rate))),
    volumeShares: 0,
    turnoverFen: 0,
    dayPathFen: [],
    book: { asks: [], bids: [] },
    afterHours: { buyShares: 0, sellShares: 0 },
  }
}

export function buildBook(def: StockDef, stock: StockState, seed: number, dayIndex: number, tickIndex: number): OrderBook {
  const rng = rngFor(seed, dayIndex, stock.id, tickIndex, 'order-book')
  const askLevels: { priceFen: number; qtyShares: number }[] = []
  const bidLevels: { priceFen: number; qtyShares: number }[] = []
  const atLimitUp = stock.priceFen >= stock.limitUpFen
  const atLimitDown = stock.priceFen <= stock.limitDownFen
  const lotDepth = (i: number): number =>
    LOT_SIZE * Math.max(1, Math.round(def.baseLots * (0.55 + rng() * 1.15 + i * 0.16)))

  if (atLimitUp) {
    // A sealed limit-up board has no sellers on the ask side, but plenty of queued buyers.
    bidLevels.push({
      priceFen: stock.limitUpFen,
      qtyShares: LOT_SIZE * Math.max(1, Math.round(def.baseLots * randInt(rng, 8, 22))),
    })
    for (let i = 1; i < 5; i += 1) {
      const p = stock.limitUpFen - i
      if (p >= stock.limitDownFen) bidLevels.push({ priceFen: p, qtyShares: lotDepth(i) })
    }
    return { asks: [], bids: bidLevels }
  }

  if (atLimitDown) {
    // A sealed limit-down board has no buyers on the bid side, but plenty of queued sellers.
    askLevels.push({
      priceFen: stock.limitDownFen,
      qtyShares: LOT_SIZE * Math.max(1, Math.round(def.baseLots * randInt(rng, 8, 22))),
    })
    for (let i = 1; i < 5; i += 1) {
      const p = stock.limitDownFen + i
      if (p <= stock.limitUpFen) askLevels.push({ priceFen: p, qtyShares: lotDepth(i) })
    }
    return { asks: askLevels, bids: [] }
  }

  for (let i = 1; i <= 5; i += 1) {
    const ask = stock.priceFen + i
    const bid = stock.priceFen - i
    if (ask <= stock.limitUpFen) askLevels.push({ priceFen: ask, qtyShares: lotDepth(i) })
    if (bid >= stock.limitDownFen) bidLevels.push({ priceFen: bid, qtyShares: lotDepth(i) })
  }
  return { asks: askLevels, bids: bidLevels }
}

function buildAfterHoursPool(def: StockDef, seed: number, dayIndex: number, stockId: string): AfterHoursPool {
  const rng = rngFor(seed, dayIndex, stockId, 'after-hours')
  const buyLots = Math.max(1, Math.round(def.baseLots * (0.45 + rng() * 1.25)))
  const sellLots = Math.max(1, Math.round(def.baseLots * (0.45 + rng() * 1.25)))
  return { buyShares: buyLots * LOT_SIZE, sellShares: sellLots * LOT_SIZE }
}

function priceAtLimitPath(
  run: RunState,
  def: StockDef,
  stock: StockState,
  activeEvents: ActiveEvent[],
  marketShock: number,
  sectorShock: number,
  rng: () => number,
): number[] {
  const prev = stock.prevCloseFen
  const rate = limitRateFor(def)
  const scale = riskScaleFor(run.riskStyle)
  const limitUp = stock.limitUpFen
  const limitDown = stock.limitDownFen
  let eventBps = 0
  for (const event of activeEvents) {
    if (!event.stockIds.includes(def.id)) continue
    eventBps += event.impactsBps[event.ageDays] ?? 0
  }
  const eventRet = eventBps / 10_000
  const totalRet = clamp(eventRet + marketShock * 0.85 + sectorShock + gaussian(rng) * def.sigma * scale, -rate, rate)
  const openRet = clamp(
    eventRet * 0.55 + marketShock * 0.5 + sectorShock * 0.55 + gaussian(rng) * def.sigma * 0.38 * scale,
    -rate * 0.92,
    rate * 0.92,
  )
  const open = clamp(Math.round(prev * (1 + openRet)), limitDown, limitUp)
  const close = clamp(Math.round(prev * (1 + totalRet)), limitDown, limitUp)
  const path: number[] = new Array(CLOCK_POINTS).fill(close)
  path[0] = open
  path[CLOSE_TICK] = close
  path[AFTER_HOURS_TICK] = close
  for (let i = 1; i < CLOSE_TICK; i += 1) {
    const u = i / CLOSE_TICK
    const base = open + (close - open) * u
    const wiggle = gaussian(rng) * def.sigma * scale * 0.5 * Math.sin(Math.PI * u) * prev
    path[i] = clamp(Math.round(base + wiggle), limitDown, limitUp)
  }
  return path
}

function makeMorningForDay(seed: number, dayIndex: number): { morning: MorningBrief; newEvents: ActiveEvent[] } {
  return generateMorning(seed, dayIndex)
}

export function createRun(options: NewRunOptions): RunState {
  const mode = options.mode === 'infinite' ? 'infinite' : 'fixed'
  let totalDays: number | null = null
  if (mode === 'fixed') {
    totalDays = Number(options.totalDays)
    if (!Number.isInteger(totalDays) || totalDays < MIN_FIXED_DAYS || totalDays > MAX_FIXED_DAYS) {
      throw new Error(`有期赛季的交易日须为 ${MIN_FIXED_DAYS}–${MAX_FIXED_DAYS} 的整数。`)
    }
  }
  const seedLabel = (options.seedLabel?.trim() || randomSeedLabel()).toUpperCase().slice(0, 24)
  const seed = hashParts('honglv', seedLabel) || 1
  const { morning, newEvents } = makeMorningForDay(seed, 1)
  const stocks: Record<string, StockState> = {}
  const dailyCloses: Record<string, number[]> = {}
  for (const def of STOCK_DEFS) {
    stocks[def.id] = initialStockState(def)
    dailyCloses[def.id] = []
  }
  return {
    id: `run-${Date.now().toString(36)}-${seed.toString(36)}`,
    seed,
    seedLabel,
    mode,
    totalDays,
    riskStyle: options.riskStyle ?? 'normal',
    dayIndex: 1,
    tickIndex: 0,
    phase: 'morning',
    speed: 1,
    autoPlay: false,
    startedAt: Date.now(),
    initialCapitalFen: INITIAL_CAPITAL_FEN,
    cashFen: INITIAL_CAPITAL_FEN,
    positions: {},
    orders: [],
    fills: [],
    stocks,
    morning,
    activeEvents: newEvents,
    researchPoints: 2,
    dayStartEquityFen: INITIAL_CAPITAL_FEN,
    dayStartFeesFen: 0,
    dayRealizedStartFen: 0,
    daySummary: null,
    realizedPnlFen: 0,
    cashedOutFen: 0,
    totalFeesFen: 0,
    dailyCloses,
    nextOrderSeq: 1,
    nextFillSeq: 1,
  }
}

function randomSeedLabel(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let result = ''
  for (let i = 0; i < 6; i += 1) result += alphabet[Math.floor(Math.random() * alphabet.length)]
  return result
}

export function frozenCash(run: RunState): number {
  return run.orders.filter(isOpen).reduce((sum, order) => sum + (order.side === 'buy' ? order.reservedFen : 0), 0)
}

/** Cash and securities inside the trading account, excluding profits already swept to the life wallet. */
export function tradingEquityFen(run: RunState): number {
  let equity = run.cashFen + frozenCash(run)
  for (const position of Object.values(run.positions)) {
    const stock = run.stocks[position.stockId]
    if (stock) equity += position.qtyShares * stock.priceFen
  }
  return Math.round(equity)
}

/** This run's total wealth: trading account assets plus everything already swept to the life wallet. */
export function equityFen(run: RunState): number {
  return Math.round(tradingEquityFen(run) + run.cashedOutFen)
}

export function positionMarketValue(run: RunState, stockId: string): number {
  const position = run.positions[stockId]
  if (!position) return 0
  return position.qtyShares * run.stocks[stockId].priceFen
}

export function positionProfitFen(run: RunState, stockId: string): number {
  const position = run.positions[stockId]
  if (!position) return 0
  return positionMarketValue(run, stockId) - position.costBasisFen
}

export function openMarket(run: RunState): RunState {
  if (run.phase !== 'morning') return run
  const next = structuredClone(run) as RunState
  next.dayStartEquityFen = equityFen(next)
  next.dayStartFeesFen = next.totalFeesFen
  next.dayRealizedStartFen = next.realizedPnlFen
  next.daySummary = null
  const scale = riskScaleFor(next.riskStyle)
  const marketRng = rngFor(next.seed, next.dayIndex, 'market-shock')
  const marketShock = gaussian(marketRng) * 0.0055 * scale
  const sectorShocks: Record<string, number> = {}
  for (const sector of ['消费', '科技', '制造', '医药', '文旅']) {
    sectorShocks[sector] = marketShock * 0.35 + gaussian(marketRng) * 0.0042 * scale
  }
  const eventsForToday = next.activeEvents
  for (const def of STOCK_DEFS) {
    const stock = next.stocks[def.id]
    const rng = rngFor(next.seed, next.dayIndex, def.id, 'day-path')
    const path = priceAtLimitPath(next, def, stock, eventsForToday, marketShock, sectorShocks[def.sector] ?? 0, rng)
    stock.dayPathFen = path
    stock.openFen = path[0]
    stock.priceFen = path[0]
    stock.highFen = path[0]
    stock.lowFen = path[0]
    const openVolume = LOT_SIZE * def.baseLots * randInt(rng, 8, 28)
    stock.volumeShares = openVolume
    stock.turnoverFen = openVolume * stock.priceFen
    stock.afterHours = { buyShares: 0, sellShares: 0 }
    stock.book = buildBook(def, stock, next.seed, next.dayIndex, 0)
  }
  next.tickIndex = 0
  next.phase = 'trading'
  next.autoPlay = false
  next.dayStartEquityFen = Math.round(next.dayStartEquityFen)
  next.activeEvents = next.activeEvents
    .map((event) => ({ ...event, ageDays: event.ageDays + 1 }))
    .filter((event) => event.ageDays < event.impactsBps.length && event.ageDays < MAX_ACTIVE_EVENT_AGE)
  return next
}

function refreshStocksForTick(next: RunState): void {
  for (const def of STOCK_DEFS) {
    const stock = next.stocks[def.id]
    const price = stock.dayPathFen[next.tickIndex] ?? stock.priceFen
    stock.priceFen = price
    stock.highFen = Math.max(stock.highFen, price)
    stock.lowFen = Math.min(stock.lowFen, price)
    const rng = rngFor(next.seed, next.dayIndex, def.id, next.tickIndex, 'volume')
    const addedVolume = LOT_SIZE * def.baseLots * randInt(rng, 2, 10)
    stock.volumeShares += addedVolume
    stock.turnoverFen += addedVolume * price
    stock.book = buildBook(def, stock, next.seed, next.dayIndex, next.tickIndex)
  }
}

function returnUnusedOrderAssets(run: RunState, order: Order): void {
  if (order.side === 'buy') {
    if (order.reservedFen > 0) {
      run.cashFen += order.reservedFen
      order.reservedFen = 0
    }
    return
  }
  const position = run.positions[order.stockId]
  const remaining = order.qtyShares - order.filledQty
  if (position && remaining > 0) {
    const restore = Math.min(remaining, position.frozenShares)
    position.frozenShares -= restore
    position.sellableShares += restore
  }
}

function finalizeUnfilledOrder(run: RunState, order: Order, status: 'cancelled' | 'expired', reason: string): void {
  if (!isOpen(order)) return
  returnUnusedOrderAssets(run, order)
  order.status = status
  order.statusReason = reason
}

function expireOpenOrders(run: RunState, reason: string, type?: Order['type']): number {
  let count = 0
  for (const order of [...run.orders].sort((a, b) => a.placeSeq - b.placeSeq)) {
    if (!isOpen(order)) continue
    if (type && order.type !== type) continue
    finalizeUnfilledOrder(run, order, 'expired', reason)
    count += 1
  }
  return count
}

function recordFill(
  run: RunState,
  order: Order,
  qtyShares: number,
  priceFen: number,
  kind: Fill['kind'] = 'trade',
): Fill {
  const stock = run.stocks[order.stockId]
  const amount = qtyShares * priceFen
  const newFilledAmount = order.filledAmountFen + amount
  const newTotalFee = calcFees(order.side, newFilledAmount)
  const feeDelta = Math.max(0, newTotalFee - order.feeAccumulatedFen)
  order.feeAccumulatedFen = newTotalFee
  run.totalFeesFen += feeDelta

  if (order.side === 'buy') {
    const cost = amount + feeDelta
    order.reservedFen -= cost
    if (order.reservedFen < 0) {
      // This should never happen with proper reservations; absorb any rounding dust from cash.
      const shortfall = -order.reservedFen
      run.cashFen -= shortfall
      order.reservedFen = 0
    }
    const position = run.positions[order.stockId] ?? {
      stockId: order.stockId,
      qtyShares: 0,
      sellableShares: 0,
      frozenShares: 0,
      costBasisFen: 0,
    }
    position.qtyShares += qtyShares
    position.costBasisFen += cost
    run.positions[order.stockId] = position
  } else {
    const position = run.positions[order.stockId]
    if (!position) throw new Error('卖出成交时没有找到对应持仓')
    const oldQty = position.qtyShares
    const oldCostBasis = position.costBasisFen
    const costPart = qtyShares === oldQty ? oldCostBasis : Math.round((oldCostBasis * qtyShares) / oldQty)
    position.qtyShares -= qtyShares
    position.frozenShares = Math.max(0, position.frozenShares - qtyShares)
    position.costBasisFen -= costPart
    run.cashFen += amount - feeDelta
    run.realizedPnlFen += amount - feeDelta - costPart
    if (position.qtyShares <= 0) {
      delete run.positions[order.stockId]
    }
  }

  order.filledQty += qtyShares
  order.filledAmountFen += amount
  if (stock) {
    stock.volumeShares += qtyShares
    stock.turnoverFen += amount
  }
  const fill: Fill = {
    id: `fill-${run.nextFillSeq}`,
    orderId: order.id,
    stockId: order.stockId,
    side: order.side,
    qtyShares,
    priceFen,
    amountFen: amount,
    feeFen: feeDelta,
    dayIndex: run.dayIndex,
    tickIndex: run.tickIndex,
    kind,
  }
  run.nextFillSeq += 1
  run.fills.push(fill)
  return fill
}

function finalizeFilledOrder(run: RunState, order: Order): void {
  if (order.filledQty === order.qtyShares) {
    order.status = 'filled'
    order.statusReason = ''
    if (order.side === 'buy' && order.reservedFen > 0) {
      run.cashFen += order.reservedFen
      order.reservedFen = 0
    }
    return
  }
  if (order.filledQty > 0) order.status = 'partial'
}

function matchOpenOrderAgainstBook(run: RunState, order: Order, limitPriceFen: number | null): number {
  const stock = run.stocks[order.stockId]
  const levels = order.side === 'buy' ? stock.book.asks : stock.book.bids
  let filledNow = 0
  let remaining = order.qtyShares - order.filledQty
  for (let i = 0; i < levels.length && remaining > 0; i += 1) {
    if (limitPriceFen !== null) {
      if (order.side === 'buy' && levels[i].priceFen > limitPriceFen) break
      if (order.side === 'sell' && levels[i].priceFen < limitPriceFen) break
    }
    if (levels[i].qtyShares <= 0) continue
    const take = Math.min(remaining, levels[i].qtyShares)
    if (take <= 0) continue
    levels[i].qtyShares -= take
    remaining -= take
    filledNow += take
    recordFill(run, order, take, levels[i].priceFen)
  }
  finalizeFilledOrder(run, order)
  return filledNow
}

function processRestingLimitOrders(run: RunState): void {
  const openOrders = [...run.orders].filter((order) => isOpen(order) && order.type === 'limit').sort((a, b) => a.placeSeq - b.placeSeq)
  for (const order of openOrders) {
    const stock = run.stocks[order.stockId]
    const limit = order.priceFen
    if (limit === null) continue
    const marketable =
      order.side === 'buy'
        ? stock.book.asks.length > 0 && limit >= stock.book.asks[0].priceFen
        : stock.book.bids.length > 0 && limit <= stock.book.bids[0].priceFen
    if (!marketable) continue
    matchOpenOrderAgainstBook(run, order, limit)
  }
}

export function previewOrder(run: RunState, input: OrderInput): OrderPreview {
  const stock = run.stocks[input.stockId]
  if (!stock) {
    return {
      side: input.side,
      requestedQty: input.qtyShares,
      fillQty: 0,
      remainingQty: input.qtyShares,
      avgFillPriceFen: 0,
      grossAmountFen: 0,
      feeFen: 0,
      netAmountFen: 0,
      restQty: input.qtyShares,
    }
  }
  let fillQty = 0
  let gross = 0
  let restQty = input.qtyShares
  if (input.type === 'afterHours') {
    const pool = input.side === 'buy' ? stock.afterHours.sellShares : stock.afterHours.buyShares
    fillQty = Math.min(input.qtyShares, pool)
    gross = fillQty * (stock.priceFen)
    restQty = input.qtyShares - fillQty
  } else {
    const levels = input.side === 'buy' ? stock.book.asks : stock.book.bids
    let remaining = input.qtyShares
    for (const level of levels) {
      if (remaining <= 0) break
      if (input.type === 'limit' && input.priceFen !== null) {
        if (input.side === 'buy' && level.priceFen > input.priceFen) break
        if (input.side === 'sell' && level.priceFen < input.priceFen) break
      }
      const take = Math.min(remaining, level.qtyShares)
      fillQty += take
      gross += take * level.priceFen
      remaining -= take
    }
    restQty = remaining
  }
  const fee = fillQty > 0 ? calcFees(input.side, gross) : 0
  return {
    side: input.side,
    requestedQty: input.qtyShares,
    fillQty,
    remainingQty: restQty,
    avgFillPriceFen: fillQty > 0 ? Math.round(gross / fillQty) : 0,
    grossAmountFen: gross,
    feeFen: fee,
    netAmountFen: input.side === 'buy' ? gross + fee : gross - fee,
    restQty,
  }
}

/** Max quantity (multiple of 100) for a buy order, including fees and reservations. */
export function maxBuyQuantity(run: RunState, stockId: string, type: OrderInput['type'], priceFen: number | null): number {
  const stock = run.stocks[stockId]
  if (!stock) return 0
  if (type === 'market') {
    let remainingCash = run.cashFen
    let bought = 0
    for (const level of stock.book.asks) {
      let available = level.qtyShares
      while (available >= LOT_SIZE) {
        const gross = level.priceFen * LOT_SIZE
        const fee = calcFees('buy', bought * level.priceFen + gross) - calcFees('buy', bought * level.priceFen)
        if (remainingCash < gross + fee) return bought
        remainingCash -= gross + fee
        bought += LOT_SIZE
        available -= LOT_SIZE
      }
    }
    return bought
  }
  const unitPrice = type === 'afterHours' ? stock.priceFen : priceFen
  if (unitPrice === null || !Number.isFinite(unitPrice) || unitPrice <= 0) return 0
  let qty = Math.floor(run.cashFen / unitPrice / LOT_SIZE) * LOT_SIZE
  while (qty > 0 && unitPrice * qty + calcFees('buy', unitPrice * qty) > run.cashFen) qty -= LOT_SIZE
  return Math.max(0, qty)
}

export function placeOrder(run: RunState, input: OrderInput): EngineResult {
  const reject = (error: string): EngineResult => ({ run, ok: false, error })
  if (run.phase !== 'trading') return reject('现在不是交易时段，先收盘再说。')
  const stock = run.stocks[input.stockId]
  const def = STOCK_BY_ID[input.stockId]
  if (!stock || !def) return reject('找不到这只股票。')
  if (!Number.isInteger(input.qtyShares) || input.qtyShares <= 0) return reject('数量要填正整数。')
  if (input.qtyShares % LOT_SIZE !== 0) return reject('A 股一手就是 100 股，数量要是 100 的整数倍。')
  if (input.qtyShares > 1_000_000) return reject('单笔最多 100 万股，先别把市场买成自己的。')
  const isAfterHours = run.tickIndex === AFTER_HOURS_TICK
  if (isAfterHours && input.type !== 'afterHours') return reject('已经收盘啦，现在只能报“盘后固定价”单。')
  if (!isAfterHours && input.type === 'afterHours') return reject('盘后固定价申报要等 15:05 以后才能报。')
  if (input.type === 'limit') {
    if (input.priceFen === null || !Number.isInteger(input.priceFen) || input.priceFen <= 0) return reject('限价请填一个有效价格。')
    if (input.priceFen > stock.limitUpFen) return reject(`申报价格不能高于涨停价 ¥${(stock.limitUpFen / 100).toFixed(2)}。`)
    if (input.priceFen < stock.limitDownFen) return reject(`申报价格不能低于跌停价 ¥${(stock.limitDownFen / 100).toFixed(2)}。`)
  }
  if (input.side === 'buy' && input.type === 'market' && stock.book.asks.length === 0) {
    return reject('涨停封板，上方没有卖盘，市价单也买不到。挂个限价单排队试试？')
  }
  if (input.side === 'sell' && input.type === 'market' && stock.book.bids.length === 0) {
    return reject('跌停封板，下方没有买盘，市价单也卖不出去。只能等开板，或者明天再说。')
  }
  if (input.side === 'sell') {
    const pos = run.positions[input.stockId]
    const sellable = pos?.sellableShares ?? 0
    if (input.qtyShares > sellable) {
      return reject(`可卖只有 ${sellable} 股。今天刚买的、或者已经被委托冻结的股票，今天卖不了。`)
    }
  }
  if (input.side === 'buy') {
    const preview = previewOrder(run, input)
    const checkPrice = input.type === 'limit' ? input.priceFen! : input.type === 'afterHours' ? stock.priceFen : null
    const required =
      input.type === 'limit' || input.type === 'afterHours'
        ? (checkPrice ?? 0) * input.qtyShares + calcFees('buy', (checkPrice ?? 0) * input.qtyShares)
        : preview.netAmountFen
    if (required <= 0) return reject('这笔委托想买空气吗？先选个价格吧。')
    if (run.cashFen < required) {
      return reject(`可用现金不够：这笔最多要先冻结 ${formatMoney(required)}，你现在只有 ${formatMoney(run.cashFen)}。`)
    }
  }

  const next = structuredClone(run) as RunState
  const nextStock = next.stocks[input.stockId]
  const nextDef = STOCK_BY_ID[input.stockId]
  const orderSeq = next.nextOrderSeq
  next.nextOrderSeq += 1
  const priceFen = input.type === 'limit' ? input.priceFen : input.type === 'afterHours' ? nextStock.priceFen : null
  const order: Order = {
    id: `order-${orderSeq}`,
    stockId: input.stockId,
    side: input.side,
    type: input.type,
    priceFen,
    qtyShares: input.qtyShares,
    filledQty: 0,
    filledAmountFen: 0,
    feeAccumulatedFen: 0,
    reservedFen: 0,
    dayIndex: next.dayIndex,
    placeSeq: orderSeq,
    createdAtTick: next.tickIndex,
    status: 'pending',
    statusReason: '',
  }

  const preview = previewOrder(next, input)
  if (input.type === 'afterHours') {
    // Simply queues for the single fixed-price after-hours settlement at end of day.
    if (input.side === 'buy') {
      const amount = nextStock.priceFen * input.qtyShares
      order.reservedFen = amount + calcFees('buy', amount)
      next.cashFen -= order.reservedFen
    } else {
      const pos = next.positions[input.stockId]!
      pos.sellableShares -= input.qtyShares
      pos.frozenShares += input.qtyShares
    }
    next.orders.push(order)
    maybePrune(next)
    return {
      run: next,
      ok: true,
      orderId: order.id,
      message: `盘后固定价单已排队：${input.side === 'buy' ? '买' : '卖'} ${input.qtyShares} 股，等收盘后按 ¥${(priceFen! / 100).toFixed(2)} 撮合。`,
    }
  }

  if (input.type === 'limit') {
    if (input.side === 'buy') {
      const amount = input.priceFen! * input.qtyShares
      order.reservedFen = amount + calcFees('buy', amount)
      next.cashFen -= order.reservedFen
    } else {
      const pos = next.positions[input.stockId]!
      pos.sellableShares -= input.qtyShares
      pos.frozenShares += input.qtyShares
    }
  } else {
    // Market order: reserve only what the visible five-level plan can actually consume.
    if (input.side === 'buy') {
      if (preview.fillQty === 0) return reject('五档里暂时没有可成交的卖盘。')
      order.reservedFen = preview.netAmountFen
      next.cashFen -= order.reservedFen
    } else {
      const pos = next.positions[input.stockId]!
      pos.sellableShares -= input.qtyShares
      pos.frozenShares += input.qtyShares
    }
  }
  next.orders.push(order)
  matchOpenOrderAgainstBook(next, order, input.type === 'limit' ? input.priceFen : null)

  if (input.type === 'market' && isOpen(order)) {
    const remaining = order.qtyShares - order.filledQty
    finalizeUnfilledOrder(next, order, 'cancelled', `五档只剩这么多流动性，剩余 ${remaining} 股已自动撤销。`)
  }

  maybePrune(next)
  if (order.filledQty === order.qtyShares) {
    return {
      run: next,
      ok: true,
      orderId: order.id,
      filledQty: order.filledQty,
      filledAmountFen: order.filledAmountFen,
      feeFen: order.feeAccumulatedFen,
      message: `${input.side === 'buy' ? '买入' : '卖出'}成交：${order.filledQty} 股，均价 ¥${(order.filledAmountFen / order.filledQty / 100).toFixed(3)}。`,
    }
  }
  if (order.filledQty > 0) {
    return {
      run: next,
      ok: true,
      orderId: order.id,
      filledQty: order.filledQty,
      filledAmountFen: order.filledAmountFen,
      feeFen: order.feeAccumulatedFen,
      message: `${input.side === 'buy' ? '买入' : '卖出'}部分成交 ${order.filledQty} 股，还剩 ${order.qtyShares - order.filledQty} 股${isOpen(order) ? '在排队' : '已撤销'}。`,
    }
  }
  return {
    run: next,
    ok: true,
    orderId: order.id,
    filledQty: 0,
    filledAmountFen: 0,
    feeFen: 0,
    message: `委托已排队：${input.side === 'buy' ? '买' : '卖'} ${order.qtyShares} 股 @ ¥${((order.priceFen ?? 0) / 100).toFixed(2)}。没成交不收费。`,
  }
}

export function cancelOrder(run: RunState, orderId: string): EngineResult {
  if (run.phase !== 'trading') return { run, ok: false, error: '收盘后不能撤单，未成交部分会自动失效。' }
  const next = structuredClone(run) as RunState
  const order = next.orders.find((item) => item.id === orderId)
  if (!order) return { run, ok: false, error: '没有找到这笔委托。' }
  if (!isOpen(order)) return { run, ok: false, error: '这笔委托已经不在排队了。' }
  finalizeUnfilledOrder(next, order, 'cancelled', '你主动撤单了。')
  return { run: next, ok: true, message: '已撤单，冻结的资金或股票已经放回来了。' }
}

export function tickCountdownLabel(run: RunState): string {
  return run.tickIndex >= AFTER_HOURS_TICK ? '盘后固定价' : run.tickIndex >= CLOSE_TICK ? '已收盘' : '交易中'
}

function nextTick(run: RunState): RunState {
  const next = structuredClone(run) as RunState
  if (next.phase !== 'trading') return next
  if (next.tickIndex < CLOSE_TICK) {
    next.tickIndex += 1
    refreshStocksForTick(next)
    processRestingLimitOrders(next)
  } else if (next.tickIndex === CLOSE_TICK) {
    // 15:00 close: day orders expire, after-hours fixed-price window opens.
    expireOpenOrders(next, '收盘未成交，当日委托自动失效。', 'limit')
    next.tickIndex = AFTER_HOURS_TICK
    next.autoPlay = false
    for (const def of STOCK_DEFS) {
      const stock = next.stocks[def.id]
      stock.book = { asks: [], bids: [] }
      stock.afterHours = buildAfterHoursPool(def, next.seed, next.dayIndex, def.id)
    }
  } else {
    settleAfterHours(next)
    return closeDay(next)
  }
  maybePrune(next)
  return next
}

export function advanceTick(run: RunState): RunState {
  return nextTick(run)
}

function settleAfterHours(run: RunState): void {
  const orders = [...run.orders].filter((order) => isOpen(order) && order.type === 'afterHours').sort((a, b) => a.placeSeq - b.placeSeq)
  for (const order of orders) {
    const stock = run.stocks[order.stockId]
    const pool = stock.afterHours
    let available = order.side === 'buy' ? pool.sellShares : pool.buyShares
    let remaining = order.qtyShares - order.filledQty
    while (remaining > 0 && available >= LOT_SIZE) {
      const take = Math.min(remaining, available)
      if (order.side === 'buy') pool.sellShares -= take
      else pool.buyShares -= take
      available -= take
      remaining -= take
      recordFill(run, order, take, stock.priceFen)
    }
    if (order.filledQty === order.qtyShares) {
      finalizeFilledOrder(run, order)
      order.statusReason = '盘后固定价成交。'
    } else {
      finalizeUnfilledOrder(run, order, 'expired', `盘后对手盘不够，${order.filledQty > 0 ? '剩余 ' : ''}未成交部分自动失效。`)
    }
  }
  expireOpenOrders(run, '当日有效，收盘自动失效。')
}

export function finishRun(run: RunState, reason: RunState['finishReason'] = 'voluntary'): RunState {
  if (run.phase === 'finished') return run
  const next = structuredClone(run) as RunState
  expireOpenOrders(next, '收官结算，未成交委托自动撤销。')
  const positionIds = Object.keys(next.positions)
  for (const stockId of positionIds) {
    const pos = next.positions[stockId]
    const stock = next.stocks[stockId]
    if (!pos || !stock) continue
    if (pos.qtyShares <= 0) {
      delete next.positions[stockId]
      continue
    }
    const qty = pos.qtyShares
    const price = stock.priceFen
    const amount = qty * price
    const fee = calcFees('sell', amount)
    const costBasis = pos.costBasisFen
    next.cashFen += amount - fee
    next.totalFeesFen += fee
    next.realizedPnlFen += amount - fee - costBasis
    const fill: Fill = {
      id: `fill-${next.nextFillSeq}`,
      orderId: `liquidation-${next.id}`,
      stockId,
      side: 'sell',
      qtyShares: qty,
      priceFen: price,
      amountFen: amount,
      feeFen: fee,
      dayIndex: next.dayIndex,
      tickIndex: next.tickIndex,
      kind: 'liquidation',
    }
    next.nextFillSeq += 1
    next.fills.push(fill)
    stock.volumeShares += qty
    stock.turnoverFen += amount
    delete next.positions[stockId]
  }
  next.phase = 'finished'
  next.autoPlay = false
  next.finishedAt = Date.now()
  next.finishReason = reason
  next.daySummary = next.daySummary ?? buildDailySummary(next)
  maybePrune(next)
  return next
}

function buildDailySummary(run: RunState, previousCloses?: Record<string, number>): DailySummary {
  const dayOrders = run.orders.filter((order) => order.dayIndex === run.dayIndex)
  const dayTrades = run.fills.filter((fill) => fill.dayIndex === run.dayIndex && fill.kind === 'trade')
  const endEquity = equityFen(run)
  const pnl = endEquity - run.dayStartEquityFen
  const fees = run.totalFeesFen - run.dayStartFeesFen
  const realizedToday = run.realizedPnlFen - run.dayRealizedStartFen
  let topGainId: string | undefined
  let topLoseId: string | undefined
  let topGainBps = -Infinity
  let topLoseBps = Infinity
  for (const def of STOCK_DEFS) {
    const stock = run.stocks[def.id]
    const previousClose = previousCloses?.[def.id] ?? stock.prevCloseFen
    if (previousClose <= 0) continue
    const bps = Math.round(((stock.priceFen - previousClose) / previousClose) * 10_000)
    if (bps > topGainBps) {
      topGainBps = bps
      topGainId = def.id
    }
    if (bps < topLoseBps) {
      topLoseBps = bps
      topLoseId = def.id
    }
  }
  const expiredCount = dayOrders.filter((order) => order.status === 'expired').length
  const cancelledCount = dayOrders.filter((order) => order.status === 'cancelled').length
  const notes: string[] = []
  if (dayOrders.length === 0) {
    notes.push('今天一张单都没挂，看戏也是一种仓位。')
  } else {
    notes.push(`今天挂了 ${dayOrders.length} 笔委托，成交 ${dayTrades.length} 笔，交易费用合计 ${formatMoney(fees)}。`)
    if (expiredCount > 0) notes.push(`有 ${expiredCount} 笔委托到收盘也没等到合适的成交机会，按“当日有效”自动失效——没成交不收费。`)
    if (cancelledCount > 0) notes.push(`你主动撤回了 ${cancelledCount} 笔委托，冻结的资金或股票已经归还。`)
  }
  const limitUpStocks = STOCK_IDS.filter((id) => run.stocks[id].priceFen >= run.stocks[id].limitUpFen)
  if (limitUpStocks.length > 0) notes.push(`今天 ${limitUpStocks.map((id) => STOCK_BY_ID[id].name).join('、')} 封在涨停，买到买不到都得看运气和排队。`)
  if (pnl > 0) notes.push('纸面数字先别急着庆祝——没落袋的，都还在市场里吹风。')
  if (pnl < 0) notes.push('绿一点不要紧，先看看是因为规则没摸清，还是手比计划快。')
  if (cashOutAvailable(run) > 0) notes.push('别忘了：已经落袋的盈利，可以点右上角“收手”揣进生活钱包。')
  return {
    dayIndex: run.dayIndex,
    startEquityFen: run.dayStartEquityFen,
    endEquityFen: endEquity,
    pnlFen: pnl,
    pnlPct: run.dayStartEquityFen > 0 ? (pnl / run.dayStartEquityFen) * 100 : 0,
    feesFen: fees,
    realizedTodayFen: realizedToday,
    tradeCount: dayTrades.length,
    orderCount: dayOrders.length,
    expiredCount,
    cancelledCount,
    topGainId,
    topGainPctBps: Number.isFinite(topGainBps) ? topGainBps : undefined,
    topLoseId,
    topLosePctBps: Number.isFinite(topLoseBps) ? topLoseBps : undefined,
    notes,
  }
}

function closeDay(run: RunState): RunState {
  const next = structuredClone(run) as RunState
  next.phase = 'closed'
  next.autoPlay = false
  const previousCloses: Record<string, number> = {}
  for (const def of STOCK_DEFS) previousCloses[def.id] = next.stocks[def.id].prevCloseFen
  for (const def of STOCK_DEFS) {
    const stock = next.stocks[def.id]
    const close = stock.priceFen
    const closes = next.dailyCloses[def.id] ?? []
    closes.push(close)
    if (closes.length > MAX_DAILY_CLOSES) closes.shift()
    next.dailyCloses[def.id] = closes
    stock.prevCloseFen = close
    const rate = limitRateFor(def)
    stock.limitUpFen = Math.max(close + 1, Math.round(close * (1 + rate)))
    stock.limitDownFen = Math.max(1, Math.round(close * (1 - rate)))
  }
  if (next.mode === 'fixed' && next.totalDays !== null && next.dayIndex >= next.totalDays) {
    const finished = finishRun(next, 'season')
    finished.daySummary = buildDailySummary(finished, previousCloses)
    return finished
  }
  next.daySummary = buildDailySummary(next, previousCloses)
  return next
}

export function advanceToNextMorning(run: RunState): RunState {
  if (run.phase !== 'closed') return run
  if (run.mode === 'fixed' && run.totalDays !== null && run.dayIndex >= run.totalDays) return run
  const next = structuredClone(run) as RunState
  next.dayIndex += 1
  next.tickIndex = 0
  next.phase = 'morning'
  next.autoPlay = false
  next.daySummary = null
  next.dayStartEquityFen = equityFen(next)
  next.dayStartFeesFen = next.totalFeesFen
  next.dayRealizedStartFen = next.realizedPnlFen
  // T+1 settles at the start of the next trading day: all shares held overnight become sellable.
  for (const position of Object.values(next.positions)) {
    position.sellableShares = Math.max(0, position.qtyShares - position.frozenShares)
  }
  const { morning, newEvents } = makeMorningForDay(next.seed, next.dayIndex)
  next.morning = morning
  next.activeEvents = [...next.activeEvents, ...newEvents]
  next.researchPoints = 2
  return next
}

export interface ResearchResult {
  run: RunState
  ok: boolean
  error?: string
  content?: string
}

export function useResearch(run: RunState, newsId: string, cardId: string): ResearchResult {
  if (run.phase !== 'morning') return { run, ok: false, error: '开盘之后，研究点要留到明天再用。' }
  const news = run.morning.news.find((item) => item.id === newsId)
  const card = news?.cards.find((item) => item.id === cardId)
  if (!news || !card) return { run, ok: false, error: '没有找到这条研究线索。' }
  const key = cardKey(newsId, cardId)
  if (run.morning.researchUsed.includes(key)) return { run, ok: false, error: '这条你已经看过了。' }
  if (run.researchPoints <= 0) return { run, ok: false, error: '今天的研究点用完了。剩下的，靠常识和仓位。' }
  const next = structuredClone(run) as RunState
  next.researchPoints -= 1
  next.morning.researchUsed.push(key)
  return { run: next, ok: true, content: card.content }
}

export function setAutoPlay(run: RunState, enabled: boolean): RunState {
  if (enabled && (run.phase !== 'trading' || run.tickIndex >= AFTER_HOURS_TICK)) return run
  return { ...run, autoPlay: enabled }
}

export function cashOutAvailable(run: RunState): number {
  return Math.max(0, Math.min(run.cashFen, Math.max(0, run.realizedPnlFen - run.cashedOutFen)))
}

export function maybePrune(run: RunState): void {
  if (run.orders.length > MAX_ORDERS_RETAINED) {
    const open = run.orders.filter(isOpen)
    const closed = run.orders.filter((order) => !isOpen(order))
    run.orders = [...closed.slice(-(MAX_ORDERS_RETAINED - open.length)), ...open]
  }
  if (run.fills.length > MAX_FILLS_RETAINED) run.fills = run.fills.slice(-MAX_FILLS_RETAINED)
}

/** A deterministic preview of the day's shape for tooltips and tests; not shown to players before the close. */
export function describeRiskStyle(style: RiskStyle): string {
  if (style === 'calm') return '温吞水：波动小一点，适合慢慢研究规则。'
  if (style === 'wild') return '风大浪急：故事更夸张，涨跌停也更常见。'
  return '正常营业：有热闹也有冷清，像一杯不烫嘴的茶。'
}

export function ruleSummaryLines(): string[] {
  return [
    '交易单位：买入卖出都以 100 股（1 手）为最小单位。',
    'T+1：今天买入的股票，最早下一个交易日才能卖。',
    '涨跌幅：沪深主板 10%（2026 年 7 月起含主板 ST），创业板 / 科创板 20%。',
    '费用：佣金 0.03%（最低 5 元），过户费 0.001% 双向，印花税 0.05% 仅卖出。',
    '委托：限价单与最优五档市价单都是当日有效；未成交不收费。',
    '盘后：15:05–15:30 可按当日收盘价报盘后固定价格单，游戏内按时间先后撮合。',
  ]
}
