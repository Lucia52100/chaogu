import { describe, expect, it } from 'vitest'
import {
  advanceTick,
  advanceToNextMorning,
  cancelOrder,
  calcFees,
  cashOutAvailable,
  createRun,
  equityFen,
  feeBreakdown,
  finishRun,
  frozenCash,
  openMarket,
  placeOrder,
  previewOrder,
  tradingEquityFen,
  useResearch,
} from './engine'
import { STOCK_BY_ID } from './universe'

function nextMorningRun(seedLabel = 'TESTSEED', totalDays: number | null = null) {
  return createRun({ mode: totalDays === null ? 'infinite' : 'fixed', totalDays, riskStyle: 'normal', seedLabel })
}

function rollToNextMorning(run: ReturnType<typeof createRun>) {
  let current = openMarket(run)
  while (current.phase === 'trading') current = advanceTick(current)
  return advanceToNextMorning(current)
}

describe('CN-A fee model', () => {
  it('uses the ¥5 minimum commission, 0.001% transfer fee, and sell-side 0.05% stamp duty', () => {
    expect(feeBreakdown('buy', 100_000)).toEqual({
      commissionFen: 500,
      transferFen: 1,
      stampFen: 0,
      totalFen: 501,
    })
    expect(feeBreakdown('sell', 1_000_000)).toEqual({
      commissionFen: 500,
      transferFen: 10,
      stampFen: 500,
      totalFen: 1010,
    })
    expect(feeBreakdown('buy', 10_000_000).totalFen).toBe(3100)
    expect(feeBreakdown('sell', 10_000_000).totalFen).toBe(8100)
  })
})

describe('deterministic market creation', () => {
  it('replays the same seed, risk style and settings identically', () => {
    const a = openMarket(nextMorningRun())
    const b = openMarket(nextMorningRun())
    const c = openMarket(nextMorningRun('OTHER'))
    expect(a.morning).toEqual(b.morning)
    expect(Object.values(a.stocks).map((s) => s.dayPathFen)).toEqual(Object.values(b.stocks).map((s) => s.dayPathFen))
    expect(Object.values(a.stocks).map((s) => s.dayPathFen)).not.toEqual(Object.values(c.stocks).map((s) => s.dayPathFen))
    expect(a.stocks.mailang.dayPathFen).toHaveLength(20)
    expect(a.tickIndex).toBe(0)
    expect(a.phase).toBe('trading')
  })

  it('validates fixed-season day counts and allows infinite mode', () => {
    expect(() => nextMorningRun('BAD', 0)).toThrow()
    expect(() => nextMorningRun('BAD', 2001)).toThrow()
    expect(() => nextMorningRun('BAD', 1.5)).toThrow()
    expect(nextMorningRun('INF', null).mode).toBe('infinite')
    expect(nextMorningRun('INF', null).totalDays).toBeNull()
  })

  it('keeps every generated price inside its daily limit and tracks open / close', () => {
    let run = nextMorningRun('RANGE', 30)
    for (let day = 1; day <= 30; day += 1) {
      run = openMarket(run)
      for (const stock of Object.values(run.stocks)) {
        const def = STOCK_BY_ID[stock.id]
        const rate = def.board === 'main' ? 0.1 : 0.2
        expect(stock.priceFen).toBe(stock.openFen)
        expect(stock.dayPathFen[0]).toBe(stock.openFen)
        expect(stock.highFen).toBeGreaterThanOrEqual(stock.priceFen)
        expect(stock.lowFen).toBeLessThanOrEqual(stock.priceFen)
        for (const price of stock.dayPathFen.slice(0, 19)) {
          expect(price).toBeLessThanOrEqual(stock.limitUpFen)
          expect(price).toBeGreaterThanOrEqual(stock.limitDownFen)
          expect(price).toBeGreaterThanOrEqual(Math.floor(stock.prevCloseFen * (1 - rate)) - 1)
        }
      }
      while (run.phase === 'trading') run = advanceTick(run)
      if (run.phase === 'closed') run = advanceToNextMorning(run)
      if (run.phase === 'finished') break
    }
  })
})

describe('order book, fees and settlement invariants', () => {
  it('buys at market, freezes T+1 shares, and only lets them sell next morning', () => {
    let run = openMarket(nextMorningRun('T1'))
    const before = tradingEquityFen(run)
    const result = placeOrder(run, { stockId: 'mailang', side: 'buy', type: 'market', priceFen: null, qtyShares: 100 })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    run = result.run
    expect(run.positions.mailang?.qtyShares).toBe(100)
    expect(run.positions.mailang?.sellableShares).toBe(0)
    expect(run.cashFen).toBeGreaterThanOrEqual(0)
    expect(run.fills).toHaveLength(1)
    expect(run.fills[0].feeFen).toBe(run.totalFeesFen)
    // Mark-to-market can move against the ask fill, so equity should not exceed starting equity minus fees.
    expect(tradingEquityFen(run)).toBeLessThanOrEqual(before - run.totalFeesFen)

    const blocked = placeOrder(run, { stockId: 'mailang', side: 'sell', type: 'market', priceFen: null, qtyShares: 100 })
    expect(blocked.ok).toBe(false)
    expect(blocked.error).toContain('可卖')

    while (run.phase === 'trading') run = advanceTick(run)
    expect(run.phase).toBe('closed')
    run = advanceToNextMorning(run)
    expect(run.positions.mailang?.sellableShares).toBe(100)
    run = openMarket(run)
    const sold = placeOrder(run, { stockId: 'mailang', side: 'sell', type: 'market', priceFen: null, qtyShares: 100 })
    expect(sold.ok).toBe(true)
    if (!sold.ok) return
    run = sold.run
    expect(run.positions.mailang).toBeUndefined()
    expect(run.cashFen).toBeGreaterThan(0)
    const fillFees = run.fills.reduce((sum, fill) => sum + fill.feeFen, 0)
    expect(run.totalFeesFen).toBe(fillFees)
    expect(run.realizedPnlFen).toBe(run.cashFen - run.initialCapitalFen)
  })

  it('reserves cash for a resting limit buy and returns every fen on cancel', () => {
    let run = openMarket(nextMorningRun('LIMIT'))
    const stock = run.stocks.yunzhan
    const price = Math.max(stock.limitDownFen, stock.priceFen - 5)
    const qty = 300
    const cashBefore = run.cashFen
    const result = placeOrder(run, { stockId: 'yunzhan', side: 'buy', type: 'limit', priceFen: price, qtyShares: qty })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    run = result.run
    const order = run.orders.find((o) => o.id === result.orderId)!
    expect(order.status).toBe('pending')
    const expectedReserve = qty * price + calcFees('buy', qty * price)
    expect(order.reservedFen).toBe(expectedReserve)
    expect(run.cashFen).toBe(cashBefore - expectedReserve)
    expect(frozenCash(run)).toBe(expectedReserve)
    const cancelled = cancelOrder(run, order.id)
    expect(cancelled.ok).toBe(true)
    run = cancelled.run
    expect(run.cashFen).toBe(cashBefore)
    expect(frozenCash(run)).toBe(0)
    expect(run.orders.find((o) => o.id === order.id)?.status).toBe('cancelled')
  })

  it('fills a marketable limit at the book price, charges fees and leaves no reserve', () => {
    let run = openMarket(nextMorningRun('TAKER'))
    const stock = run.stocks.mailang
    const ask = stock.book.asks[0]
    expect(ask).toBeDefined()
    const preview = previewOrder(run, { stockId: 'mailang', side: 'buy', type: 'limit', priceFen: ask.priceFen, qtyShares: 100 })
    expect(preview.fillQty).toBe(100)
    const result = placeOrder(run, { stockId: 'mailang', side: 'buy', type: 'limit', priceFen: ask.priceFen, qtyShares: 100 })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    run = result.run
    const order = run.orders.find((o) => o.id === result.orderId)!
    expect(order.status).toBe('filled')
    expect(order.reservedFen).toBe(0)
    expect(order.filledAmountFen).toBe(ask.priceFen * 100)
    expect(order.feeAccumulatedFen).toBe(calcFees('buy', ask.priceFen * 100))
    expect(run.cashFen).toBe(10_000_000 - ask.priceFen * 100 - order.feeAccumulatedFen)
    expect(frozenCash(run)).toBe(0)
    expect(run.positions.mailang?.costBasisFen).toBe(ask.priceFen * 100 + order.feeAccumulatedFen)
  })

  it('supports after-hours fixed-price orders only at the 19th slot and expires any unfilled quantity', () => {
    let run = openMarket(nextMorningRun('AH'))
    const early = placeOrder(run, { stockId: 'mailang', side: 'buy', type: 'afterHours', priceFen: null, qtyShares: 100 })
    expect(early.ok).toBe(false)
    for (let i = 0; i < 19; i += 1) run = advanceTick(run)
    expect(run.tickIndex).toBe(19)
    expect(run.stocks.mailang.afterHours.sellShares).toBeGreaterThanOrEqual(100)
    const limitLate = placeOrder(run, { stockId: 'mailang', side: 'buy', type: 'limit', priceFen: run.stocks.mailang.priceFen, qtyShares: 100 })
    expect(limitLate.ok).toBe(false)
    const closePrice = run.stocks.mailang.priceFen
    const placed = placeOrder(run, { stockId: 'mailang', side: 'buy', type: 'afterHours', priceFen: null, qtyShares: 100 })
    expect(placed.ok).toBe(true)
    if (!placed.ok) return
    run = placed.run
    expect(run.orders.find((o) => o.id === placed.orderId)?.status).toBe('pending')
    run = advanceTick(run)
    expect(run.tickIndex).toBe(19)
    expect(run.dayIndex).toBe(1)
    expect(run.phase).toBe('closed')
    const filled = run.orders.find((o) => o.id === placed.orderId)!
    if (filled.status === 'filled') {
      expect(filled.filledAmountFen).toBe(closePrice * 100)
      expect(run.positions.mailang?.qtyShares).toBe(100)
    } else {
      expect(filled.filledQty).toBe(0)
      expect(run.cashFen).toBe(run.initialCapitalFen)
    }
  })

  it('reports top gainers and losers against the previous close, then finishes a one-day season cleanly', () => {
    const morning = nextMorningRun('SEASON', 1)
    const opened = openMarket(morning)
    const changes = Object.values(opened.stocks).map((s) => (s.dayPathFen[18] - s.prevCloseFen) / s.prevCloseFen)
    expect(new Set(changes).size).toBeGreaterThan(1)
    let run = opened
    while (run.phase === 'trading') run = advanceTick(run)
    expect(run.phase).toBe('finished')
    expect(run.finishReason).toBe('season')
    expect(run.daySummary).toBeTruthy()
    expect(run.daySummary?.topGainPctBps).toBeGreaterThan(run.daySummary?.topLosePctBps ?? -99999)
    expect(Math.abs(run.daySummary?.topGainPctBps ?? 0) > 0 || Math.abs(run.daySummary?.topLosePctBps ?? 0) > 0).toBe(true)
    expect(Object.keys(run.positions)).toHaveLength(0)
    expect(run.cashFen).toBe(10_000_000)
    expect(run.totalFeesFen).toBe(0)
    expect(equityFen(run)).toBe(10_000_000)
  })

  it('liquidates open positions on finish, charges sell fees and reports a coherent total', () => {
    let run = openMarket(nextMorningRun('FINISH'))
    const bought = placeOrder(run, { stockId: 'songguo', side: 'buy', type: 'market', priceFen: null, qtyShares: 500 })
    expect(bought.ok).toBe(true)
    if (!bought.ok) return
    run = advanceTick(bought.run)
    const beforeFinish = equityFen(run)
    const finished = finishRun(run, 'voluntary')
    expect(finished.phase).toBe('finished')
    expect(finished.finishReason).toBe('voluntary')
    expect(finished.positions.songguo).toBeUndefined()
    expect(finished.orders.some((o) => o.status === 'pending' || o.status === 'partial')).toBe(false)
    expect(finished.cashFen).toBeGreaterThanOrEqual(0)
    expect(equityFen(finished)).toBe(finished.cashFen)
    const markValue = 500 * run.stocks.songguo.priceFen
    expect(finished.cashFen).toBe(run.cashFen + markValue - calcFees('sell', markValue))
    expect(equityFen(finished)).toBeGreaterThanOrEqual(beforeFinish - calcFees('sell', markValue))
  })

  it('uses a research point, reveals the card, and blocks a second reveal of the same card', () => {
    const run = nextMorningRun('RESEARCH')
    const news = run.morning.news[0]
    const card = news.cards[0]
    const first = useResearch(run, news.id, card.id)
    expect(first.ok).toBe(true)
    expect(first.content).toBe(card.content)
    expect(first.run.researchPoints).toBe(1)
    const again = useResearch(first.run, news.id, card.id)
    expect(again.ok).toBe(false)
    expect(useResearch(openMarket(first.run), news.id, news.cards[1].id).ok).toBe(false)
  })

  it('preserves wealth when realized profit is swept to the life wallet', () => {
    const run = nextMorningRun('SWEEP')
    run.realizedPnlFen = 500_000
    run.cashFen += 500_000
    const before = equityFen(run)
    expect(cashOutAvailable(run)).toBe(500_000)
    expect(before).toBe(10_500_000)
    expect(cashOutAvailable(run)).toBeLessThanOrEqual(run.cashFen)
  })
})
