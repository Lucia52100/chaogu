import { useEffect, useState } from 'react'
import {
  advanceTick,
  advanceToNextMorning,
  calcFees,
  cancelOrder,
  cashOutAvailable,
  equityFen,
  frozenCash,
  maxBuyQuantity,
  openMarket,
  placeOrder,
  previewOrder,
  setAutoPlay,
  tickCountdownLabel,
  tradingEquityFen,
  useResearch as applyResearch,
} from '../game/engine'
import { cardKey } from '../game/news'
import type { DailySummary, OrderInput, OrderType, RunState, Side, Speed, StockState } from '../game/types'
import {
  AFTER_HOURS_TICK,
  CLOCK_SLOTS,
  LOT_SIZE,
  STOCK_BY_ID,
  STOCK_DEFS,
  STOCK_IDS,
  boardLabel,
  formatLots,
  formatMoney,
  formatPct,
  formatPctFromBps,
  formatShares,
  limitRateFor,
} from '../game/universe'
import { Icon, Modal, PriceChart, Sparkline, Toast, type IconName, type ToastMessage } from './ui'
import { RulesModal } from './RulesModal'

export interface TradingScreenProps {
  run: RunState
  walletFen: number
  onUpdateRun: (run: RunState) => void
  onCashOut: () => void
  onOpenRules: () => void
  onGoHome: () => void
  onGoLife: () => void
  onRestart: () => void
  onFinish: () => void
}

const SPEED_OPTIONS: Speed[] = [1, 2, 4]
type TradeTab = 'market' | 'positions' | 'news'

function phaseText(run: RunState): string {
  if (run.phase === 'morning') return '盘前读报'
  if (run.phase === 'trading') {
    if (run.tickIndex < 18) return '连续竞价'
    if (run.tickIndex === 18) return '已收盘'
    return '盘后固定价'
  }
  if (run.phase === 'closed') return '今日打烊'
  return '本局已完结'
}

function nowSlot(run: RunState) {
  return CLOCK_SLOTS[Math.max(0, Math.min(run.tickIndex, CLOCK_SLOTS.length - 1))]
}

function finishReasonText(run: RunState): string {
  if (run.finishReason === 'season') return '赛季自然收官'
  if (run.finishReason === 'restart') return '为下一局腾了位置'
  return '你选择在这一刻收手'
}

export function TradingScreen({ run, walletFen, onUpdateRun, onCashOut, onOpenRules, onGoHome, onGoLife, onRestart, onFinish }: TradingScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false)
  const [cashOpen, setCashOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const available = cashOutAvailable(run)
  const finished = run.phase === 'finished'

  const pauseForDialog = () => {
    if (run.autoPlay && run.phase === 'trading') onUpdateRun(setAutoPlay(run, false))
  }

  const openCash = () => {
    pauseForDialog()
    setCashOpen(true)
  }

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [run.phase])

  return (
    <div className="desk-shell">
      <header className="desk-topbar">
        <div className="desk-brand">
          <span className="brand-mark small">
            <Icon name="leaf" size={18} />
          </span>
          <div>
            <strong>红绿之间</strong>
            <span>A 股模拟</span>
          </div>
        </div>
        <div className="desk-topbar-meta">
          <span className="desk-run-tag">第 {run.dayIndex} 天</span>
          <span className="desk-run-tag">{run.mode === 'fixed' ? `有期 ${run.totalDays} 天` : '无限模式'}</span>
          <span className="desk-run-tag soft">{phaseText(run)}</span>
        </div>
        <div className="desk-topbar-actions">
          <button type="button" className="desk-top-btn" onClick={onGoHome}>
            <Icon name="home" size={15} /> <span>主页</span>
          </button>
          <button type="button" className="desk-top-btn" onClick={onGoLife}>
            <Icon name="shop" size={15} /> <span>小屋</span>
          </button>
          <button
            type="button"
            className="desk-top-btn"
            onClick={() => {
              pauseForDialog()
              setRulesOpen(true)
            }}
          >
            <Icon name="book" size={15} /> <span>规则</span>
          </button>
          {!finished && (
            <>
              <button
                type="button"
                className="desk-top-btn"
                onClick={() => {
                  pauseForDialog()
                  setMenuOpen(true)
                }}
              >
                <Icon name="refresh" size={15} /> <span>重开 / 结束</span>
              </button>
              <button type="button" className="btn btn-primary btn-sm cashout-top-btn" onClick={openCash}>
                <Icon name="wallet" size={15} /> 收手 {available > 0 ? formatMoney(available) : ''}
              </button>
            </>
          )}
        </div>
      </header>

      {run.phase === 'morning' && <MorningBody run={run} onUpdateRun={onUpdateRun} onOpenRules={onOpenRules} />}
      {run.phase === 'trading' && <DeskBody run={run} onUpdateRun={onUpdateRun} />}
      {run.phase === 'closed' && (
        <ClosedBody
          run={run}
          onUpdateRun={onUpdateRun}
          onNextDay={() => onUpdateRun(advanceToNextMorning(run))}
        />
      )}
      {finished && <FinishedRunCard run={run} onFinish={onFinish} onRestart={onRestart} onGoHome={onGoHome} />}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} variant="trading" />
      <CashOutModal
        open={cashOpen}
        onClose={() => setCashOpen(false)}
        run={run}
        walletFen={walletFen}
        onConfirm={() => {
          onCashOut()
          setCashOpen(false)
        }}
      />
      <RunMenuModal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        run={run}
        onFinish={() => {
          setMenuOpen(false)
          onFinish()
        }}
        onRestart={() => {
          setMenuOpen(false)
          onRestart()
        }}
      />
    </div>
  )
}

function useLocalToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(timer)
  }, [toast])
  return {
    toast,
    notify: (kind: ToastMessage['kind'], text: string) => setToast({ id: Date.now(), kind, text }),
    clear: () => setToast(null),
  }
}

/* -------------------------------------------------------------------------- */
/*                                  晨报阶段                                   */
/* -------------------------------------------------------------------------- */

function MorningBody({
  run,
  onUpdateRun,
}: {
  run: RunState
  onUpdateRun: (run: RunState) => void
  onOpenRules: () => void
}) {
  const [activeId, setActiveId] = useState(run.morning.news[0]?.id ?? '')
  const { toast, notify, clear } = useLocalToast()
  const active = run.morning.news.find((item) => item.id === activeId) ?? run.morning.news[0]
  const usedCount = run.morning.researchUsed.length

  const research = (newsId: string, cardId: string) => {
    const result = applyResearch(run, newsId, cardId)
    if (!result.ok) {
      notify('error', result.error ?? '这张研究卡现在打不开。')
      return
    }
    onUpdateRun(result.run)
    notify('success', '研究卡已翻开：这页情报记在今天，不带到明天。')
  }

  const startTrading = () => {
    onUpdateRun(openMarket(run))
  }

  return (
    <main className="desk-main morning-main">
      <section className="morning-hero">
        <div className="morning-hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            MORNING BRIEF · 第 {run.dayIndex} 天 · {run.mode === 'fixed' ? `共 ${run.totalDays} 天` : '无限模式'}
          </div>
          <h1>先读报，再开门。</h1>
          <p className="morning-market-note">{run.morning.marketNote}</p>
          <p className="morning-quip">“{run.morning.quip}”</p>
        </div>
        <div className="morning-hero-side">
          <div className="research-token-box">
            <div className="research-token-head">
              <span className="token-star">
                <Icon name="sparkles" size={20} />
              </span>
              <div>
                <span>今日研究点</span>
                <strong>
                  {run.researchPoints} <small>/ 2 剩余</small>
                </strong>
              </div>
            </div>
            <div className="research-token-dots">
              {[0, 1].map((index) => (
                <span key={index} className={index < run.researchPoints ? 'active' : ''} />
              ))}
            </div>
            <p>每张研究卡花 1 点，当天有效。用不完不会留到明天。</p>
          </div>
          <button type="button" className="btn btn-primary btn-lg morning-start-btn" onClick={startTrading}>
            <Icon name="bell" size={18} />
            读完了，开盘
            <Icon name="arrowRight" size={17} />
          </button>
        </div>
      </section>

      <div className="morning-layout">
        <aside className="panel news-rail">
          <div className="rail-head">
            <div>
              <div className="section-kicker">DAILY PAPERS</div>
              <h2>今天的小道消息与正经公告</h2>
            </div>
            <span className="count-badge">{run.morning.news.length} 则</span>
          </div>
          <div className="news-list">
            {run.morning.news.map((news) => {
              const isActive = active?.id === news.id
              return (
                <button
                  type="button"
                  key={news.id}
                  className={`news-list-item tone-${news.tone} ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveId(news.id)}
                >
                  <div className="news-list-meta">
                    <span className={`news-tag tone-${news.tone}`}>{news.tag}</span>
                    <span className="news-time">{news.time}</span>
                  </div>
                  <strong>{news.headline}</strong>
                  <div className="news-list-foot">
                    <span>{news.stockIds.map((id) => STOCK_BY_ID[id]?.name).filter(Boolean).join(' · ')}</span>
                    <Icon name="chevronRight" size={15} />
                  </div>
                </button>
              )
            })}
          </div>
          <div className="rail-tip">
            <span className="rail-tip-icon">🍃</span>
            <p>
              传闻写得越真，越要看看来源和同行。利好不一定涨，利空也不一定跌，市场看的是“和预期比怎么样”。
            </p>
          </div>
        </aside>

        {active && (
          <article className="panel news-reader">
            <header className="news-reader-head">
              <div className="news-reader-meta">
                <span className={`news-tag tone-${active.tone}`}>{active.tag}</span>
                <span className="news-time">{active.time}</span>
                <span className="news-source">来源：{active.source}</span>
              </div>
              <h2>{active.headline}</h2>
              <p className="news-summary">{active.summary}</p>
              <div className="news-stock-chips">
                {active.stockIds.map((id) => {
                  const def = STOCK_BY_ID[id]
                  const stock = run.stocks[id]
                  if (!def || !stock) return null
                  const pct = stock.prevCloseFen > 0 ? ((stock.priceFen - stock.prevCloseFen) / stock.prevCloseFen) * 100 : 0
                  return (
                    <span className="news-stock-chip" key={id}>
                      <strong>{def.name}</strong>
                      <small>{def.code}</small>
                      <em>昨收 {formatMoney(stock.prevCloseFen)}</em>
                      <b className={pct >= 0 ? 'num-up' : 'num-down'}>{formatPct(pct)}</b>
                    </span>
                  )
                })}
              </div>
            </header>

            <div className="research-head">
              <div>
                <div className="section-kicker">DIG A LITTLE DEEPER</div>
                <h3>翻开研究卡，看看字缝里写了什么</h3>
              </div>
              <span className="research-count">
                已翻开 {usedCount} 张 · 今日还剩 {run.researchPoints} 点
              </span>
            </div>
            <div className="research-grid">
              {active.cards.map((card) => {
                const key = cardKey(active.id, card.id)
                const unlocked = run.morning.researchUsed.includes(key)
                const cardIcons: Record<string, IconName> = { original: 'book', peers: 'chart', heat: 'sparkles' }
                return (
                  <div className={`research-card ${unlocked ? 'unlocked' : ''}`} key={card.id}>
                    <div className="research-card-head">
                      <span className="research-card-icon">
                        <Icon name={cardIcons[card.id] ?? 'sparkles'} size={19} />
                      </span>
                      <div>
                        <strong>{card.label}</strong>
                        <span>{unlocked ? '已解锁' : '1 研究点'}</span>
                      </div>
                    </div>
                    {unlocked ? (
                      <p className="research-text">{card.content}</p>
                    ) : (
                      <>
                        <div className="research-locked-lines" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                        </div>
                        <p className="research-locked-hint">这张卡片能帮你核实公告原文、比一比同行，或者看看大家是不是已经太上头。</p>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm research-open-btn"
                          disabled={run.researchPoints <= 0}
                          onClick={() => research(active.id, card.id)}
                        >
                          <Icon name="sparkles" size={15} />
                          {run.researchPoints > 0 ? '花 1 点翻开' : '研究点用完了'}
                        </button>
                      </>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="morning-reader-foot">
              <span>
                <Icon name="info" size={15} /> 研究点只在盘前可用；开盘后晨报仍可回看。
              </span>
              <button type="button" className="btn btn-primary" onClick={startTrading}>
                带着这些信息开盘 <Icon name="arrowRight" size={16} />
              </button>
            </div>
          </article>
        )}
      </div>
      <Toast toast={toast} onClose={clear} />
    </main>
  )
}

/* -------------------------------------------------------------------------- */
/*                                   盘中阶段                                  */
/* -------------------------------------------------------------------------- */

function DeskBody({ run, onUpdateRun }: { run: RunState; onUpdateRun: (run: RunState) => void }) {
  const [selectedId, setSelectedId] = useState('mailang')
  const [tab, setTab] = useState<TradeTab>('market')
  const [side, setSide] = useState<Side>('buy')
  const [orderType, setOrderType] = useState<OrderType>(run.tickIndex >= AFTER_HOURS_TICK ? 'afterHours' : 'limit')
  const [priceInput, setPriceInput] = useState(() => (run.stocks[selectedId].priceFen / 100).toFixed(2))
  const [qtyInput, setQtyInput] = useState(String(LOT_SIZE))
  const [error, setError] = useState<string | null>(null)
  const { toast, notify, clear } = useLocalToast()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  const stock = run.stocks[selectedId]
  const def = STOCK_BY_ID[selectedId]
  const pos = run.positions[selectedId]
  const slot = nowSlot(run)
  const isAfterHours = run.tickIndex === AFTER_HOURS_TICK
  const canAutoPlay = run.phase === 'trading' && run.tickIndex < AFTER_HOURS_TICK
  const changeFen = stock.priceFen - stock.prevCloseFen
  const changePct = stock.prevCloseFen > 0 ? (changeFen / stock.prevCloseFen) * 100 : 0
  const stockChartPath = stock.dayPathFen.length > 1 ? stock.dayPathFen : [stock.prevCloseFen, stock.priceFen]
  const priceFen = priceInput.trim() !== '' && Number.isFinite(Number(priceInput)) ? Math.round(Number(priceInput) * 100) : null
  const qtyShares = Number(qtyInput)
  const openOrders = run.orders.filter((order) => order.status === 'pending' || order.status === 'partial')
  const positionsList = STOCK_IDS.map((id) => run.positions[id]).filter((position) => position && position.qtyShares > 0)
  const dayOrders = run.orders.filter((order) => order.dayIndex === run.dayIndex).slice().reverse()
  const recentFills = run.fills.slice(-8).reverse()
  const orderInputValid =
    qtyShares > 0 &&
    Number.isInteger(qtyShares) &&
    qtyShares % LOT_SIZE === 0 &&
    (orderType !== 'limit' || (priceFen !== null && priceFen > 0))
  const orderInput: OrderInput = {
    stockId: selectedId,
    side,
    type: orderType,
    priceFen: orderType === 'limit' ? priceFen : null,
    qtyShares: Number.isFinite(qtyShares) ? qtyShares : 0,
  }
  const maxSellShares = pos?.sellableShares ?? 0
  const sellableShortfall = side === 'sell' && orderInputValid && qtyShares > maxSellShares
  const preview = orderInputValid && !sellableShortfall ? previewOrder(run, orderInput) : null
  const maxBuyShares = maxBuyQuantity(run, selectedId, orderType, orderType === 'limit' ? priceFen : null)
  let estimatedReserveFen = preview?.netAmountFen ?? 0
  if (side === 'buy' && (orderType === 'limit' || orderType === 'afterHours') && orderInputValid) {
    const unit = orderType === 'limit' ? priceFen : stock.priceFen
    if (unit) estimatedReserveFen = unit * qtyShares + calcFees('buy', unit * qtyShares)
  }

  useEffect(() => {
    const nextStock = run.stocks[selectedId]
    setPriceInput((nextStock.priceFen / 100).toFixed(2))
    setQtyInput(String(LOT_SIZE))
    setError(null)
  }, [selectedId])

  useEffect(() => {
    const nextStock = run.stocks[selectedId]
    if (orderType === 'limit') setPriceInput((nextStock.priceFen / 100).toFixed(2))
    setError(null)
  }, [orderType, selectedId])

  useEffect(() => {
    if (run.phase !== 'trading') return
    if (run.tickIndex >= AFTER_HOURS_TICK && orderType !== 'afterHours') setOrderType('afterHours')
    if (run.tickIndex < AFTER_HOURS_TICK && orderType === 'afterHours') setOrderType('limit')
  }, [run.phase, run.tickIndex])

  useEffect(() => {
    if (!run.autoPlay || !canAutoPlay) return
    const delay = Math.max(300, Math.round(1150 / run.speed))
    const timer = window.setInterval(() => {
      onUpdateRun(advanceTick(run))
    }, delay)
    return () => window.clearInterval(timer)
  }, [run.autoPlay, run.phase, run.tickIndex, run.speed])

  const advance = () => {
    onUpdateRun(advanceTick(run))
  }

  const toggleAuto = () => {
    onUpdateRun(setAutoPlay(run, !run.autoPlay))
  }

  const changeSpeed = (speed: Speed) => {
    onUpdateRun({ ...run, speed })
  }

  const chooseSide = (nextSide: Side) => {
    setSide(nextSide)
    setError(null)
    setQtyInput(String(LOT_SIZE))
  }

  const chooseOrderType = (nextType: OrderType) => {
    if (isAfterHours && nextType !== 'afterHours') return
    if (!isAfterHours && nextType === 'afterHours') return
    setOrderType(nextType)
  }

  const setClampedPrice = (fen: number) => {
    const clamped = Math.min(stock.limitUpFen, Math.max(stock.limitDownFen, Math.round(fen)))
    setPriceInput((clamped / 100).toFixed(2))
    setError(null)
  }

  const priceByPercent = (pct: number) => {
    setClampedPrice(stock.priceFen * (1 + pct / 100))
  }

  const quickQty = (shares: number) => {
    if (shares <= 0) return
    setQtyInput(String(Math.min(1_000_000, shares)))
    setError(null)
  }

  const submitOrder = () => {
    setError(null)
    if (!orderInputValid) {
      if (!Number.isInteger(qtyShares) || qtyShares <= 0) setError('委托数量要填正整数。')
      else if (qtyShares % LOT_SIZE !== 0) setError('A 股一手 100 股，数量要是 100 的整数倍。')
      else if (orderType === 'limit' && (!priceFen || priceFen <= 0)) setError('限价单要先填一个有效价格。')
      return
    }
    if (side === 'sell' && qtyShares > maxSellShares) {
      setError(`目前最多可卖 ${formatShares(maxSellShares)}，把数量调小一些，或等可卖数量回来再挂。`)
      return
    }
    const result = placeOrder(run, orderInput)
    if (!result.ok) {
      setError(result.error ?? '这笔委托暂时没有排上队。')
      return
    }
    onUpdateRun(result.run)
    notify('success', result.message ?? '委托已提交。')
  }

  const withdrawOrder = (orderId: string) => {
    const result = cancelOrder(run, orderId)
    if (!result.ok) {
      notify('error', result.error ?? '撤单没有成功。')
      return
    }
    onUpdateRun(result.run)
    notify('success', result.message ?? '已撤单。')
  }

  const selectStock = (id: string) => {
    setSelectedId(id)
    setTab('market')
  }

  const advanceLabel = run.tickIndex < 18 ? '推进一刻' : run.tickIndex === 18 ? '进入盘后' : '收盘结算'
  const advanceHint =
    run.tickIndex < 18
      ? '下一分钟，盘口会重新撮合一次'
      : run.tickIndex === 18
        ? '15:00 已收盘，未成交的限价/市价单会失效；进入盘后固定价窗口'
        : '按收盘价结算盘后委托，并生成今日小结'

  return (
    <>
      <main className="desk-main">
        <section className="desk-status-strip">
          <div className="status-day-block">
            <span className="day-seal">第 {run.dayIndex} 天</span>
            <div>
              <strong>
                {slot.label} <small>{slot.hint}</small>
              </strong>
              <span>
                {tickCountdownLabel(run)} · {run.mode === 'fixed' ? `共 ${run.totalDays} 天` : '无限模式'} · {run.tickIndex + 1}/20
              </span>
            </div>
            <div className="day-progress">
              {Array.from({ length: 20 }).map((_, index) => (
                <i key={index} className={index < run.tickIndex ? 'past' : index === run.tickIndex ? 'now' : ''} />
              ))}
            </div>
          </div>
          <div className="status-equity-block">
            <div>
              <span>交易账户资产</span>
              <strong>{formatMoney(tradingEquityFen(run))}</strong>
              <small>比日初 {formatMoney(tradingEquityFen(run) - run.dayStartEquityFen, { sign: true })}</small>
            </div>
            <div>
              <span>可用现金</span>
              <strong>{formatMoney(run.cashFen)}</strong>
              <small>挂单冻结 {formatMoney(frozenCash(run))}</small>
            </div>
            <div>
              <span>本局总财富</span>
              <strong>{formatMoney(equityFen(run))}</strong>
              <small>已收手 {formatMoney(run.cashedOutFen)}</small>
            </div>
          </div>
          {run.phase === 'trading' ? (
            <div className="status-controls">
              <div className="speed-group" aria-label="自动播放速度">
                {SPEED_OPTIONS.map((speed) => (
                  <button
                    type="button"
                    key={speed}
                    className={run.speed === speed ? 'active' : ''}
                    onClick={() => changeSpeed(speed)}
                    title={`${speed} 倍速`}
                  >
                    {speed}×
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`btn ${run.autoPlay ? 'btn-secondary' : 'btn-ghost'} btn-sm auto-btn`}
                onClick={toggleAuto}
                disabled={!canAutoPlay}
              >
                <Icon name={run.autoPlay ? 'pause' : 'play'} size={15} />
                {run.autoPlay ? '暂停' : isAfterHours ? '盘后手动' : '自动'}
              </button>
              <button type="button" className="btn btn-primary btn-sm advance-btn" onClick={advance} title={advanceHint}>
                <Icon name="step" size={16} />
                {advanceLabel}
              </button>
            </div>
          ) : (
            <div className="status-closed-ribbon">
              <Icon name="sun" size={16} /> 今日已收盘，正在整理小结
            </div>
          )}
        </section>

        {run.phase === 'closed' ? (
          <ClosedLayout run={run} onUpdateRun={onUpdateRun} onNextDay={() => onUpdateRun(advanceToNextMorning(run))} />
        ) : (
          <>
            <div className="ticker-ribbon" aria-label="全部股票行情">
              {STOCK_DEFS.map((item) => {
                const quote = run.stocks[item.id]
                const pct = quote.prevCloseFen > 0 ? ((quote.priceFen - quote.prevCloseFen) / quote.prevCloseFen) * 100 : 0
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`ticker-cell ${selectedId === item.id ? 'active' : ''} ${pct >= 0 ? 'up' : 'down'}`}
                    onClick={() => setSelectedId(item.id)}
                    title={item.name}
                  >
                    <span className="ticker-name">{item.name}</span>
                    <strong>{formatMoney(quote.priceFen)}</strong>
                    <small>{formatPct(pct)}</small>
                  </button>
                )
              })}
            </div>

            <div className="trade-layout">
              <aside className="panel watchlist-panel">
                <div className="rail-head compact">
                  <div>
                    <div className="section-kicker">WATCHLIST</div>
                    <h2>自选篮子</h2>
                  </div>
                  <span className="count-badge">{STOCK_DEFS.length} 只</span>
                </div>
                <div className="watchlist">
                  {STOCK_DEFS.map((item) => {
                    const quote = run.stocks[item.id]
                    const pct = quote.prevCloseFen > 0 ? ((quote.priceFen - quote.prevCloseFen) / quote.prevCloseFen) * 100 : 0
                    const series = quote.dayPathFen.length > 1 ? quote.dayPathFen : [quote.prevCloseFen, quote.priceFen]
                    const held = (run.positions[item.id]?.qtyShares ?? 0) > 0
                    return (
                      <button
                        type="button"
                        key={item.id}
                        className={`watch-row ${selectedId === item.id ? 'active' : ''}`}
                        onClick={() => selectStock(item.id)}
                      >
                        <span className="watch-main">
                          <strong>
                            {item.name}
                            {item.riskWarning && <em className="st-tag">风险警示</em>}
                          </strong>
                          <small>
                            {item.code} · {item.sector}
                            {held && <em className="held-dot">持有</em>}
                          </small>
                        </span>
                        <Sparkline values={series} up={pct >= 0} width={54} height={24} />
                        <span className="watch-price">
                          <strong>{formatMoney(quote.priceFen)}</strong>
                          <small className={pct > 0 ? 'num-up' : pct < 0 ? 'num-down' : ''}>{formatPct(pct)}</small>
                        </span>
                      </button>
                    )
                  })}
                </div>
                <div className="watchlist-foot">
                  <span>
                    <Icon name="info" size={14} /> 今日研究点余额 <b>{run.researchPoints}</b>
                  </span>
                  <small>全部公司与行情均为虚构</small>
                </div>
              </aside>

              <section className="panel trade-main-panel">
                <div className="trade-tabs" role="tablist" aria-label="交易工作区">
                  <button type="button" role="tab" aria-selected={tab === 'market'} className={tab === 'market' ? 'active' : ''} onClick={() => setTab('market')}>
                    <Icon name="chart" size={16} /> 行情与五档
                  </button>
                  <button type="button" role="tab" aria-selected={tab === 'positions'} className={tab === 'positions' ? 'active' : ''} onClick={() => setTab('positions')}>
                    <Icon name="wallet" size={16} /> 持仓与委托
                    {openOrders.length > 0 && <span className="tab-count">{openOrders.length}</span>}
                  </button>
                  <button type="button" role="tab" aria-selected={tab === 'news'} className={tab === 'news' ? 'active' : ''} onClick={() => setTab('news')}>
                    <Icon name="book" size={16} /> 今日晨报
                  </button>
                </div>

                {tab === 'market' && (
                  <div className="trade-tab-body">
                    <div className="stock-head">
                      <div className="stock-title">
                        <div className="stock-name-line">
                          <h2>{def.name}</h2>
                          <span>{def.code}</span>
                          <em>{boardLabel(def.board)}</em>
                          <em>{def.sector}</em>
                          {def.riskWarning && <em className="warning-badge">风险警示 · 涨跌幅 10%</em>}
                        </div>
                        <p>{def.blurb}</p>
                      </div>
                      <div className={`stock-quote ${changeFen >= 0 ? 'quote-up' : 'quote-down'}`}>
                        <strong>{formatMoney(stock.priceFen)}</strong>
                        <span>
                          {changeFen >= 0 ? '+' : ''}
                          {formatMoney(changeFen)} · {formatPct(changePct)}
                        </span>
                      </div>
                    </div>

                    <div className="chart-wrap">
                      <div className="chart-head">
                        <div>
                          <span>今日分时 · 虚构</span>
                          <small>
                            昨收 {formatMoney(stock.prevCloseFen)} · 涨跌停 {formatMoney(stock.limitDownFen)} / {formatMoney(stock.limitUpFen)}（±{Math.round(limitRateFor(def) * 100)}%）
                          </small>
                        </div>
                        <div className="quote-mini-stats">
                          <span>今开 <b>{formatMoney(stock.openFen)}</b></span>
                          <span>最高 <b className="num-up">{formatMoney(stock.highFen)}</b></span>
                          <span>最低 <b className="num-down">{formatMoney(stock.lowFen)}</b></span>
                        </div>
                      </div>
                      <PriceChart
                        path={stockChartPath}
                        prevCloseFen={stock.prevCloseFen}
                        currentIndex={Math.min(run.tickIndex, 18, stockChartPath.length - 1)}
                        phase={run.phase}
                        height={218}
                      />
                    </div>

                    <div className="market-subgrid">
                      <div className="book-panel">
                        <div className="subpanel-head">
                          <div>
                            <strong>五档盘口</strong>
                            <span>{isAfterHours ? '盘后固定价窗口 · 盘口已收起' : '卖盘在上，买盘在下'}</span>
                          </div>
                          <small>{isAfterHours ? '按收盘价申报，按时间排队' : '一分钟刷新一次 · 数量单位：手'}</small>
                        </div>
                        {isAfterHours ? (
                          <div className="afterhours-book">
                            <div className="afterhours-price">
                              <span>今日收盘价 · 盘后固定价</span>
                              <strong>{formatMoney(stock.priceFen)}</strong>
                            </div>
                            <div className="afterhours-pools">
                              <div>
                                <span>其他买家挂出的股数</span>
                                <strong>{formatLots(stock.afterHours.buyShares)}</strong>
                                <small>你是卖方时可以从这里成交</small>
                              </div>
                              <div>
                                <span>其他卖家挂出的股数</span>
                                <strong>{formatLots(stock.afterHours.sellShares)}</strong>
                                <small>你是买方时可以从这里成交</small>
                              </div>
                            </div>
                            <p className="book-note">盘后固定价单只在本次窗口结束时统一按时间先后撮合；对手盘不够的部分自动失效，未成交不收费。</p>
                          </div>
                        ) : (
                          <OrderBookLadder stock={stock} prevCloseFen={stock.prevCloseFen} />
                        )}
                      </div>

                      <div className="stock-info-panel">
                        <div className="subpanel-head">
                          <div>
                            <strong>公司小档案</strong>
                            <span>认真编的，但真的是假的</span>
                          </div>
                        </div>
                        <p className="company-fact">{def.funFact}</p>
                        <div className="stock-meta-table">
                          <div><span>上市板块</span><strong>{boardLabel(def.board)}</strong></div>
                          <div><span>所属行业</span><strong>{def.sector}</strong></div>
                          <div><span>今日涨跌幅限制</span><strong>±{Math.round(limitRateFor(def) * 100)}%</strong></div>
                          <div><span>代码</span><strong>{def.code}</strong></div>
                        </div>
                        {pos && pos.qtyShares > 0 ? (
                          <div className="holding-mini-card">
                            <div className="holding-mini-head">
                              <span>你在这家公司有 {formatLots(pos.qtyShares)}持仓</span>
                              <button type="button" onClick={() => setTab('positions')}>
                                去持仓页 <Icon name="chevronRight" size={13} />
                              </button>
                            </div>
                            <div className="holding-mini-grid">
                              <span>成本价 <strong>{formatMoney(Math.round(pos.costBasisFen / pos.qtyShares))}</strong></span>
                              <span>可卖 <strong>{formatShares(pos.sellableShares)}</strong></span>
                              <span>今日买入 <strong>{formatShares(pos.qtyShares - pos.sellableShares - pos.frozenShares)}</strong></span>
                            </div>
                          </div>
                        ) : (
                          <div className="no-holding-note">
                            <Icon name="leaf" size={16} />
                            <span>目前没有持有 {def.name}。买不买由你，先看看右上方的开盘价和下方的研究也不迟。</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'positions' && (
                  <PositionsPanel
                    run={run}
                    positionsList={positionsList}
                    openOrders={openOrders}
                    dayOrders={dayOrders}
                    recentFills={recentFills}
                    onCancel={withdrawOrder}
                    onSelectStock={(id) => {
                      setSelectedId(id)
                      setTab('market')
                    }}
                  />
                )}

                {tab === 'news' && <NewsRecap run={run} />}
              </section>

              <aside className="order-ticket-panel" id="order-ticket">
                <div className="panel ticket-head">
                  <div className="ticket-title-row">
                    <div>
                      <div className="section-kicker">ORDER TICKET</div>
                      <h2>下单</h2>
                    </div>
                    <span className={`ticket-stock-badge ${changeFen >= 0 ? 'up' : 'down'}`}>
                      {def.name}
                      <small>{formatMoney(stock.priceFen)}</small>
                    </span>
                  </div>
                  <div className="side-switch" role="group" aria-label="买卖方向">
                    <button type="button" className={`side-buy ${side === 'buy' ? 'active' : ''}`} onClick={() => chooseSide('buy')} aria-pressed={side === 'buy'}>
                      买入
                    </button>
                    <button type="button" className={`side-sell ${side === 'sell' ? 'active' : ''}`} onClick={() => chooseSide('sell')} aria-pressed={side === 'sell'}>
                      卖出
                    </button>
                  </div>
                  <div className="order-type-tabs" role="group" aria-label="委托类型">
                    <button type="button" className={orderType === 'limit' ? 'active' : ''} disabled={isAfterHours} onClick={() => chooseOrderType('limit')}>
                      限价单
                    </button>
                    <button type="button" className={orderType === 'market' ? 'active' : ''} disabled={isAfterHours} onClick={() => chooseOrderType('market')}>
                      五档市价
                    </button>
                    <button type="button" className={orderType === 'afterHours' ? 'active' : ''} disabled={!isAfterHours} onClick={() => chooseOrderType('afterHours')}>
                      盘后固定价
                    </button>
                  </div>
                </div>

                <div className="panel ticket-body">
                  {orderType === 'market' && (
                    <div className="ticket-market-note">
                      <Icon name="info" size={15} />
                      <span>
                        {side === 'buy' ? '按卖盘五档从优到次吃进' : '按买盘五档从优到次卖出'}，五档不够的部分自动撤销。
                      </span>
                    </div>
                  )}
                  {orderType === 'afterHours' && (
                    <div className="ticket-market-note afterhours">
                      <Icon name="clock" size={15} />
                      <span>15:05–15:30 盘后固定价窗口：只能按今日收盘价 {formatMoney(stock.priceFen)} 申报，结束时按申报先后撮合。</span>
                    </div>
                  )}

                  {orderType !== 'market' && (
                    <div className="ticket-field">
                      <div className="ticket-field-label">
                        <label htmlFor="order-price">{orderType === 'afterHours' ? '盘后固定价' : '委托价格'}</label>
                        <span>涨停 {formatMoney(stock.limitUpFen)} / 跌停 {formatMoney(stock.limitDownFen)}</span>
                      </div>
                      <div className={`price-input-box ${orderType === 'afterHours' ? 'locked' : ''}`}>
                        <span>¥</span>
                        <input
                          id="order-price"
                          inputMode="decimal"
                          value={orderType === 'afterHours' ? (stock.priceFen / 100).toFixed(2) : priceInput}
                          readOnly={orderType === 'afterHours'}
                          onChange={(event) => {
                            const value = event.target.value
                            if (/^\d*\.?\d{0,2}$/.test(value)) {
                              setPriceInput(value)
                              setError(null)
                            }
                          }}
                          aria-label="委托价格"
                        />
                        {orderType === 'limit' && <em>元</em>}
                      </div>
                      {orderType === 'limit' && (
                        <div className="price-preset-row">
                          <button type="button" className="price-chip down-chip" onClick={() => setClampedPrice(stock.limitDownFen)}>
                            跌停
                          </button>
                          <button type="button" className="price-chip" onClick={() => priceByPercent(-1)}>
                            -1%
                          </button>
                          <button type="button" className="price-chip current-chip" onClick={() => setClampedPrice(stock.priceFen)}>
                            现价
                          </button>
                          <button type="button" className="price-chip" onClick={() => priceByPercent(1)}>
                            +1%
                          </button>
                          <button type="button" className="price-chip up-chip" onClick={() => setClampedPrice(stock.limitUpFen)}>
                            涨停
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="ticket-field">
                    <div className="ticket-field-label">
                      <label htmlFor="order-qty">委托数量</label>
                      <span>{side === 'buy' ? `最多可买 ${formatLots(maxBuyShares)}` : `可卖 ${formatShares(maxSellShares)}`}</span>
                    </div>
                    <div className="qty-input-box">
                      <button type="button" aria-label="减少一手" onClick={() => quickQty(Math.max(0, (Number.isFinite(qtyShares) ? qtyShares : 0) - LOT_SIZE))}>
                        <Icon name="minus" size={15} />
                      </button>
                      <input
                        id="order-qty"
                        inputMode="numeric"
                        value={qtyInput}
                        onChange={(event) => {
                          setQtyInput(event.target.value.replace(/[^\d]/g, ''))
                          setError(null)
                        }}
                        aria-label="委托股数"
                      />
                      <span>股</span>
                      <button type="button" aria-label="增加一手" onClick={() => quickQty((Number.isFinite(qtyShares) ? qtyShares : 0) + LOT_SIZE)}>
                        <Icon name="plus" size={15} />
                      </button>
                    </div>
                    <div className="qty-preset-row">
                      <button type="button" onClick={() => quickQty(LOT_SIZE)} disabled={side === 'buy' ? maxBuyShares < LOT_SIZE : maxSellShares < LOT_SIZE}>
                        1 手
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          quickQty(
                            Math.floor((side === 'buy' ? maxBuyShares : maxSellShares) / LOT_SIZE / 2) * LOT_SIZE,
                          )
                        }
                        disabled={(side === 'buy' ? maxBuyShares : maxSellShares) < 2 * LOT_SIZE}
                      >
                        半仓
                      </button>
                      <button type="button" onClick={() => quickQty(side === 'buy' ? maxBuyShares : maxSellShares)} disabled={(side === 'buy' ? maxBuyShares : maxSellShares) < LOT_SIZE}>
                        全部{side === 'buy' ? '可买' : '可卖'}
                      </button>
                      <span>{qtyShares > 0 && qtyShares % LOT_SIZE === 0 ? `${formatLots(qtyShares)}` : '100 股的整数倍'}</span>
                    </div>
                  </div>

                  <div className="order-preview-box">
                    {preview ? (
                      <>
                        <div className="preview-row">
                          <span>预计立即成交</span>
                          <strong>
                            {formatShares(preview.fillQty)}
                            {preview.fillQty > 0 && <small> 均价 {formatMoney(preview.avgFillPriceFen)}</small>}
                          </strong>
                        </div>
                        {preview.fillQty > 0 && (
                          <>
                            <div className="preview-row">
                              <span>成交金额</span>
                              <strong>{formatMoney(preview.grossAmountFen)}</strong>
                            </div>
                            <div className="preview-row">
                              <span>预估费用</span>
                              <strong>{formatMoney(preview.feeFen)}</strong>
                            </div>
                          </>
                        )}
                        <div className="preview-divider" />
                        {side === 'buy' ? (
                          <div className="preview-row total">
                            <span>{orderType === 'limit' || orderType === 'afterHours' ? '预计先冻结（多退少补）' : '预计支出'}</span>
                            <strong>{formatMoney(estimatedReserveFen)}</strong>
                          </div>
                        ) : (
                          <div className="preview-row total">
                            <span>预计到手（已扣费）</span>
                            <strong>{formatMoney(preview.netAmountFen)}</strong>
                          </div>
                        )}
                        {preview.fillQty === 0 && (
                          <p className="preview-hint">
                            <Icon name="clock" size={13} />
                            {orderType === 'afterHours'
                              ? '当前看不到可成交对手盘，申报后要等到窗口结束才知道能否轮到。'
                              : '这个价格暂时排不到，委托会先排队；未成交不收费，收盘自动失效。'}
                          </p>
                        )}
                        {orderType === 'market' && preview.fillQty > 0 && preview.fillQty < qtyShares && (
                          <p className="preview-hint warn">
                            <Icon name="alert" size={13} /> 五档只有 {formatShares(preview.fillQty)} 可成交，剩余 {formatShares(qtyShares - preview.fillQty)} 会自动撤销。
                          </p>
                        )}
                        {orderType === 'afterHours' && preview.fillQty < qtyShares && (
                          <p className="preview-hint">
                            <Icon name="alert" size={13} /> 对手盘只有 {formatShares(preview.fillQty)}，其余不保证成交，未成交不收费。
                          </p>
                        )}
                        {orderType === 'limit' && preview.fillQty > 0 && preview.fillQty < qtyShares && (
                          <p className="preview-hint">
                            <Icon name="info" size={13} /> 当场可成交 {formatShares(preview.fillQty)}，剩余 {formatShares(qtyShares - preview.fillQty)} 会继续排队。
                          </p>
                        )}
                      </>
                    ) : sellableShortfall ? (
                      <p className="preview-empty">
                        目前最多可卖 {formatShares(maxSellShares)}。{maxSellShares === 0 ? '今天先不急着卖，等可卖数量回来再看。' : '把数量调小到可卖范围内，就能继续。'}
                      </p>
                    ) : (
                      <p className="preview-empty">填好价格和 100 股整数倍的数量，这里会帮你先算一笔账。</p>
                    )}
                  </div>

                  {error && (
                    <div className="ticket-error" role="alert">
                      <Icon name="alert" size={15} />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    className={`btn btn-lg btn-block place-order-btn ${side === 'buy' ? 'place-buy' : 'place-sell'}`}
                    onClick={submitOrder}
                    disabled={!orderInputValid || sellableShortfall}
                  >
                    {side === 'buy' ? <Icon name="arrowUp" size={17} /> : <Icon name="arrowDown" size={17} />}
                    {orderType === 'afterHours' ? '报盘后固定价' : side === 'buy' ? '买入下单' : '卖出下单'}
                    {qtyShares > 0 && orderInputValid ? ` · ${formatLots(qtyShares)}` : ''}
                  </button>
                  <p className="ticket-footnote">
                    <Icon name="shield" size={13} />
                    {orderType === 'afterHours'
                      ? '盘后单当日有效，窗口结束时未成交部分自动失效。'
                      : side === 'buy'
                        ? `今天买入的股票最早明天可卖（T+1）。可用现金 ${formatMoney(run.cashFen)}。`
                        : '今天买入的股票今天不可卖；冻结中的股票也不能重复卖。'}
                  </p>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>
      <Toast toast={toast} onClose={clear} />
    </>
  )
}

/* -------------------------------------------------------------------------- */
/*                                 盘口与持仓                                  */
/* -------------------------------------------------------------------------- */

function OrderBookLadder({ stock, prevCloseFen }: { stock: StockState; prevCloseFen: number }) {
  const maxQty = Math.max(1, ...stock.book.asks.map((level) => level.qtyShares), ...stock.book.bids.map((level) => level.qtyShares))
  return (
    <div className="book-ladder">
      <div className="book-ladder-head">
        <span>档位</span>
        <span>价格</span>
        <span>数量</span>
        <span>累计</span>
      </div>
      <div className="book-side asks">
        {stock.book.asks.length === 0 ? (
          <div className="book-empty">涨停封板 · 上方暂时没有卖盘</div>
        ) : (
          [...stock.book.asks]
            .slice(0, 5)
            .reverse()
            .map((level, index) => (
              <BookRow key={`ask-${level.priceFen}-${index}`} side="ask" label={`卖${Math.min(5, stock.book.asks.length) - index}`} priceFen={level.priceFen} qtyShares={level.qtyShares} prevCloseFen={prevCloseFen} depthPct={(level.qtyShares / maxQty) * 100} />
            ))
        )}
      </div>
      <div className="book-midline">
        <div>
          <span>昨收</span>
          <strong>{formatMoney(prevCloseFen)}</strong>
        </div>
        <div className="book-midline-arrow">按价格优先 · 时间优先撮合</div>
        <div>
          <span>最新</span>
          <strong className={stock.priceFen >= prevCloseFen ? 'num-up' : 'num-down'}>{formatMoney(stock.priceFen)}</strong>
        </div>
      </div>
      <div className="book-side bids">
        {stock.book.bids.length === 0 ? (
          <div className="book-empty">跌停封板 · 下方暂时没有买盘</div>
        ) : (
          stock.book.bids.slice(0, 5).map((level, index) => (
            <BookRow key={`bid-${level.priceFen}-${index}`} side="bid" label={`买${index + 1}`} priceFen={level.priceFen} qtyShares={level.qtyShares} prevCloseFen={prevCloseFen} depthPct={(level.qtyShares / maxQty) * 100} />
          ))
        )}
      </div>
    </div>
  )
}

function BookRow({
  side,
  label,
  priceFen,
  qtyShares,
  prevCloseFen,
  depthPct,
}: {
  side: 'ask' | 'bid'
  label: string
  priceFen: number
  qtyShares: number
  prevCloseFen: number
  depthPct: number
}) {
  const pctColor = priceFen > prevCloseFen ? 'num-up' : priceFen < prevCloseFen ? 'num-down' : ''
  return (
    <div className="book-row">
      <span className="book-label">{label}</span>
      <strong className={`book-price ${pctColor}`}>{formatMoney(priceFen)}</strong>
      <span className="book-qty">{formatLots(qtyShares)}</span>
      <span className="book-depth">
        <i className={`depth-fill ${side}`} style={{ width: `${Math.max(8, Math.min(100, depthPct))}%` }} />
      </span>
    </div>
  )
}

function PositionsPanel({
  run,
  positionsList,
  openOrders,
  dayOrders,
  recentFills,
  onCancel,
  onSelectStock,
}: {
  run: RunState
  positionsList: RunState['positions'][string][]
  openOrders: RunState['orders']
  dayOrders: RunState['orders']
  recentFills: RunState['fills']
  onCancel: (orderId: string) => void
  onSelectStock: (stockId: string) => void
}) {
  let totalMarketValue = 0
  let totalCost = 0
  for (const pos of positionsList) {
    const stock = run.stocks[pos.stockId]
    totalMarketValue += stock.priceFen * pos.qtyShares
    totalCost += pos.costBasisFen
  }
  const floatingPnl = totalMarketValue - totalCost
  const realizedToday = run.realizedPnlFen - run.dayRealizedStartFen
  return (
    <div className="trade-tab-body positions-tab">
      <div className="positions-summary-row">
        <div>
          <span>持仓市值</span>
          <strong>{formatMoney(totalMarketValue)}</strong>
        </div>
        <div>
          <span>持仓浮动盈亏</span>
          <strong className={floatingPnl > 0 ? 'num-up' : floatingPnl < 0 ? 'num-down' : ''}>{formatMoney(floatingPnl, { sign: true })}</strong>
        </div>
        <div>
          <span>今日已实现盈亏</span>
          <strong className={realizedToday > 0 ? 'num-up' : realizedToday < 0 ? 'num-down' : ''}>{formatMoney(realizedToday, { sign: true })}</strong>
        </div>
        <div>
          <span>累计交易费用</span>
          <strong>{formatMoney(run.totalFeesFen)}</strong>
        </div>
      </div>

      <div className="panel-section">
        <div className="subpanel-head">
          <div>
            <strong>我的持仓</strong>
            <span>{positionsList.length > 0 ? '点一行可以回到它的行情页' : '今天还空着手，也是可以的'}</span>
          </div>
        </div>
        {positionsList.length === 0 ? (
          <div className="empty-table">
            <span className="empty-stamp">空仓</span>
            <p>手里没有股票，账上就全是现金。等看懂了再买，市场不会关门。</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>股票</th>
                  <th>持仓</th>
                  <th>可卖</th>
                  <th>成本价</th>
                  <th>现价</th>
                  <th>市值</th>
                  <th>浮动盈亏</th>
                </tr>
              </thead>
              <tbody>
                {positionsList.map((pos) => {
                  const item = STOCK_BY_ID[pos.stockId]
                  const quote = run.stocks[pos.stockId]
                  const marketValue = quote.priceFen * pos.qtyShares
                  const pnl = marketValue - pos.costBasisFen
                  const pnlPct = pos.costBasisFen > 0 ? (pnl / pos.costBasisFen) * 100 : 0
                  return (
                    <tr key={pos.stockId} onClick={() => onSelectStock(pos.stockId)}>
                      <td>
                        <strong>{item.name}</strong>
                        <small>{item.code}</small>
                      </td>
                      <td>{formatShares(pos.qtyShares)}</td>
                      <td>
                        {formatShares(pos.sellableShares)}
                        {pos.frozenShares > 0 && <small> 冻结 {formatShares(pos.frozenShares)}</small>}
                      </td>
                      <td>{formatMoney(Math.round(pos.costBasisFen / pos.qtyShares))}</td>
                      <td>{formatMoney(quote.priceFen)}</td>
                      <td>{formatMoney(marketValue)}</td>
                      <td className={pnl > 0 ? 'num-up' : pnl < 0 ? 'num-down' : ''}>
                        <strong>{formatMoney(pnl, { sign: true })}</strong>
                        <small> {formatPct(pnlPct)}</small>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel-section">
        <div className="subpanel-head">
          <div>
            <strong>未成交委托</strong>
            <span>{openOrders.length > 0 ? '挂着等价格时，也可以在这里撤回' : '现在没有排队中的委托'}</span>
          </div>
          <span className="count-badge">{openOrders.length} 笔排队</span>
        </div>
        {openOrders.length > 0 ? (
          <div className="order-cards">
            {openOrders.map((order) => (
              <OrderCard key={order.id} order={order} stock={run.stocks[order.stockId]} onCancel={() => onCancel(order.id)} />
            ))}
          </div>
        ) : (
          <p className="muted-block">委托都是当日有效。挂了没成交不用付费，它们在收盘或集合竞价规则到期时会自己退回来。</p>
        )}
      </div>

      <div className="panel-section">
        <div className="subpanel-head">
          <div>
            <strong>今日委托记录</strong>
            <span>最新挂出的在最上面</span>
          </div>
          <span className="count-badge">{dayOrders.length} 笔</span>
        </div>
        {dayOrders.length > 0 ? (
          <div className="table-scroll order-history-scroll">
            <table className="data-table compact-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>股票</th>
                  <th>方向 / 类型</th>
                  <th>价格</th>
                  <th>已成交 / 委托</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {dayOrders.map((order) => {
                  const item = STOCK_BY_ID[order.stockId]
                  return (
                    <tr key={order.id}>
                      <td>{CLOCK_SLOTS[Math.min(19, order.createdAtTick)]?.label}</td>
                      <td>{item.name}</td>
                      <td className={order.side === 'buy' ? 'num-up' : 'num-down'}>
                        {order.side === 'buy' ? '买入' : '卖出'} · {orderTypeLabel(order.type)}
                      </td>
                      <td>{order.type === 'market' ? '五档市价' : formatMoney(order.priceFen ?? 0)}</td>
                      <td>
                        {formatShares(order.filledQty)} / {formatShares(order.qtyShares)}
                      </td>
                      <td title={order.statusReason}>
                        <span className={`order-status status-${order.status}`}>{orderStatusLabel(order.status)}</span>
                        {order.statusReason && <small className="status-reason">{order.statusReason}</small>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted-block">今天还没有委托。想试试手，可以在右侧填价格、数量，系统会先帮你算好能成交多少。</p>
        )}
      </div>

      {recentFills.length > 0 && (
        <div className="panel-section">
          <div className="subpanel-head">
            <div>
              <strong>最近成交</strong>
              <span>成交价、数量与当笔费用</span>
            </div>
          </div>
          <div className="fill-list">
            {recentFills.map((fill) => (
              <div className="fill-row" key={fill.id}>
                <span className={`fill-side ${fill.side}`}>{fill.side === 'buy' ? '买' : '卖'}</span>
                <span className="fill-name">
                  <strong>{STOCK_BY_ID[fill.stockId]?.name}</strong>
                  <small>第 {fill.dayIndex} 天 · {fill.kind === 'liquidation' ? '收官清算' : CLOCK_SLOTS[Math.min(19, fill.tickIndex)]?.label}</small>
                </span>
                <span>{formatShares(fill.qtyShares)} @ {formatMoney(fill.priceFen)}</span>
                <span>费用 {formatMoney(fill.feeFen)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function OrderCard({ order, stock, onCancel }: { order: RunState['orders'][number]; stock: StockState; onCancel: () => void }) {
  const item = STOCK_BY_ID[order.stockId]
  const remaining = order.qtyShares - order.filledQty
  return (
    <div className="order-card">
      <span className={`order-side-tag ${order.side}`}>{order.side === 'buy' ? '买入' : '卖出'}</span>
      <div className="order-card-main">
        <strong>
          {item.name} <small>{orderTypeLabel(order.type)}</small>
        </strong>
        <span>
          {order.type === 'market' ? '五档市价' : formatMoney(order.priceFen ?? stock.priceFen)} · 已成交 {formatShares(order.filledQty)} · 还剩 {formatShares(remaining)}
        </span>
      </div>
      <button type="button" className="btn btn-ghost btn-sm cancel-order-btn" onClick={onCancel}>
        撤单
      </button>
    </div>
  )
}

function orderTypeLabel(type: OrderInput['type']): string {
  if (type === 'market') return '五档市价'
  if (type === 'afterHours') return '盘后固定价'
  return '限价'
}

function orderStatusLabel(status: RunState['orders'][number]['status']): string {
  if (status === 'pending') return '排队中'
  if (status === 'partial') return '部分成交'
  if (status === 'filled') return '已成交'
  if (status === 'cancelled') return '已撤销'
  return '已失效'
}

function NewsRecap({ run }: { run: RunState }) {
  const [openId, setOpenId] = useState<string | null>(run.morning.news[0]?.id ?? null)
  return (
    <div className="trade-tab-body news-recap">
      <div className="recap-head">
        <div>
          <div className="section-kicker">MORNING BRIEF · 回看</div>
          <h2>开盘前读过的报，盘中再翻翻</h2>
        </div>
        <span className="recap-note">研究点余额 {run.researchPoints} · 研究卡已移到明天清晨</span>
      </div>
      {run.morning.news.map((news) => {
        const open = openId === news.id
        return (
          <article className={`recap-card tone-${news.tone} ${open ? 'is-open' : ''}`} key={news.id}>
            <button
              type="button"
              className="recap-toggle"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : news.id)}
            >
              <div className="recap-card-head">
                <span className={`news-tag tone-${news.tone}`}>{news.tag}</span>
                <span className="news-time">{news.time}</span>
                <span className="news-source">{news.source}</span>
              </div>
              <h3>{news.headline}</h3>
              <span className="recap-toggle-label">{open ? '收起' : '展开'}</span>
            </button>
            {open && (
              <>
                <p>{news.summary}</p>
                <div className="recap-stocks">
                  {news.stockIds.map((id) => {
                    const def = STOCK_BY_ID[id]
                    const stock = run.stocks[id]
                    if (!def || !stock) return null
                    const pct = stock.prevCloseFen > 0 ? ((stock.priceFen - stock.prevCloseFen) / stock.prevCloseFen) * 100 : 0
                    return (
                      <span key={id}>
                        {def.name} <b className={pct >= 0 ? 'num-up' : 'num-down'}>{formatPct(pct)}</b>
                      </span>
                    )
                  })}
                </div>
                <div className="recap-cards">
                  {news.cards.map((card) => {
                    const unlocked = run.morning.researchUsed.includes(cardKey(news.id, card.id))
                    return (
                      <div key={card.id} className={`recap-research ${unlocked ? 'unlocked' : ''}`}>
                        <strong>
                          <Icon name={unlocked ? 'check' : 'lock'} size={14} /> {card.label}
                        </strong>
                        {unlocked ? <p>{card.content}</p> : <p>这张卡在这局开盘前没有被翻开。现在只能看到它的标题，明天会有新的晨报与研究机会。</p>}
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </article>
        )
      })}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                                  收盘与总结                                 */
/* -------------------------------------------------------------------------- */

function ClosedLayout({ run, onUpdateRun, onNextDay }: { run: RunState; onUpdateRun: (run: RunState) => void; onNextDay: () => void }) {
  const summary = run.daySummary
  const available = cashOutAvailable(run)
  return (
    <div className="closed-layout">
      {summary ? <DailySummaryCard summary={summary} run={run} /> : <p>今天的小结还在整理。</p>}
      <aside className="closed-side">
        <div className="panel closed-next-card">
          <span className="closed-sun">🌤️</span>
          <div className="section-kicker">AFTER THE BELL</div>
          <h2>今天打烊了。</h2>
          <p>
            {run.mode === 'fixed'
              ? run.dayIndex >= (run.totalDays ?? 0)
                ? '这是赛季的最后一天，正在为你结清持仓并准备战报。'
                : `还有 ${Math.max(0, (run.totalDays ?? 0) - run.dayIndex)} 个交易日在前面。今天不急着翻篇，先看看做对了什么。`
              : '无限模式没有终场哨。想让今天翻篇，就去看明天的晨报；想停在这里，也没关系。'}
          </p>
          <div className="closed-wallet-line">
            <span>现在可收手</span>
            <strong>{formatMoney(available)}</strong>
          </div>
          <button type="button" className="btn btn-primary btn-block btn-lg" onClick={onNextDay} disabled={run.mode === 'fixed' && run.dayIndex >= (run.totalDays ?? 0)}>
            {run.mode === 'fixed' && run.dayIndex >= (run.totalDays ?? 0) ? '等待赛季收官' : '睡一觉，看明天晨报'}
            <Icon name="arrowRight" size={17} />
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => onUpdateRun(run)}>
            留在今天，再想想
          </button>
        </div>
        <div className="panel closed-tips-card">
          <div className="section-kicker">SLOW DOWN</div>
          <h3>打烊后的三问</h3>
          <ul>
            <li><span>01</span>今天的交易，是按研究做的，还是被涨跌带着走的？</li>
            <li><span>02</span>那笔亏得最难受的单，规则上哪里可以再慢一点？</li>
            <li><span>03</span>如果今天已经落袋了一笔利润，愿意分多少去生活？</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}

function ClosedBody({ run, onUpdateRun, onNextDay }: { run: RunState; onUpdateRun: (run: RunState) => void; onNextDay: () => void }) {
  return (
    <main className="desk-main closed-main">
      <section className="desk-status-strip closed-strip">
        <div className="status-day-block">
          <span className="day-seal closed">已打烊</span>
          <div>
            <strong>第 {run.dayIndex} 天 · 15:00 收盘</strong>
            <span>{run.mode === 'fixed' ? `有期 ${run.totalDays} 天` : '无限模式'} · 今日小结已出炉</span>
          </div>
        </div>
        <div className="status-closed-ribbon">
          <Icon name="sun" size={16} /> 今天的市场已经结束，看看自己做得怎么样
        </div>
      </section>
      <ClosedLayout run={run} onUpdateRun={onUpdateRun} onNextDay={onNextDay} />
    </main>
  )
}

function DailySummaryCard({ summary, run }: { summary: DailySummary; run: RunState }) {
  const pnlUp = summary.pnlFen > 0
  const pnlDown = summary.pnlFen < 0
  const gain = summary.topGainId ? STOCK_BY_ID[summary.topGainId] : null
  const lose = summary.topLoseId ? STOCK_BY_ID[summary.topLoseId] : null
  return (
    <section className="panel daily-summary-card">
      <div className="daily-summary-head">
        <div>
          <div className="section-kicker">DAY {run.dayIndex} · CLOSING BELL</div>
          <h1>今日小结</h1>
          <p>把今天的每一次心动与忍耐，收进一张薄薄的结算单。</p>
        </div>
        <div className={`daily-pnl-big ${pnlUp ? 'num-up' : pnlDown ? 'num-down' : ''}`}>
          <span>交易账户今日变动</span>
          <strong>{formatMoney(summary.pnlFen, { sign: true })}</strong>
          <small>{formatPct(summary.pnlPct)}</small>
        </div>
      </div>
      <div className="daily-summary-grid">
        <div>
          <span>日初账户资产</span>
          <strong>{formatMoney(summary.startEquityFen)}</strong>
        </div>
        <div>
          <span>日终账户资产</span>
          <strong>{formatMoney(summary.endEquityFen)}</strong>
        </div>
        <div>
          <span>今日交易费用</span>
          <strong>{formatMoney(summary.feesFen)}</strong>
        </div>
        <div>
          <span>今日已实现盈亏</span>
          <strong className={summary.realizedTodayFen > 0 ? 'num-up' : summary.realizedTodayFen < 0 ? 'num-down' : ''}>{formatMoney(summary.realizedTodayFen, { sign: true })}</strong>
        </div>
        <div>
          <span>委托 / 成交</span>
          <strong>{summary.orderCount} 笔 / {summary.tradeCount} 笔</strong>
        </div>
        <div>
          <span>自动失效 / 主动撤单</span>
          <strong>{summary.expiredCount} / {summary.cancelledCount}</strong>
        </div>
      </div>
      {gain && lose && (
        <div className="top-movers">
          <div className="mover-card up">
            <span>今日最精神</span>
            <strong>{gain.name}</strong>
            <em>{formatPctFromBps(summary.topGainPctBps ?? 0)}</em>
          </div>
          <div className="mover-card down">
            <span>今日最需要热茶</span>
            <strong>{lose.name}</strong>
            <em>{formatPctFromBps(summary.topLosePctBps ?? 0)}</em>
          </div>
        </div>
      )}
      <div className="daily-notes">
        <div className="section-kicker">TODAY'S LITTLE NOTES</div>
        {summary.notes.map((note) => (
          <p key={note}>
            <span>·</span>
            {note}
          </p>
        ))}
      </div>
    </section>
  )
}

function FinishedRunCard({ run, onFinish, onRestart, onGoHome }: { run: RunState; onFinish: () => void; onRestart: () => void; onGoHome: () => void }) {
  const totalReturn = run.initialCapitalFen > 0 ? ((equityFen(run) - run.initialCapitalFen) / run.initialCapitalFen) * 100 : 0
  return (
    <main className="desk-main finished-run-main">
      <section className="panel finished-run-card">
        <span className="finished-stamp">本局完卷</span>
        <div className="eyebrow">
          <span className="eyebrow-line" />
          {run.mode === 'fixed' ? `FIXED RUN · ${run.totalDays} DAYS` : 'INFINITE RUN · 你自己决定停下的地方'}
        </div>
        <h1>这一局，写完了。</h1>
        <p className="finished-sub">「{finishReasonText(run)}」</p>
        <div className="finished-stats">
          <div>
            <span>本局总财富</span>
            <strong>{formatMoney(equityFen(run))}</strong>
          </div>
          <div>
            <span>整局回报</span>
            <strong className={totalReturn > 0 ? 'num-up' : totalReturn < 0 ? 'num-down' : ''}>{formatPct(totalReturn)}</strong>
          </div>
          <div>
            <span>累计已收手</span>
            <strong>{formatMoney(run.cashedOutFen)}</strong>
          </div>
          <div>
            <span>走过交易日</span>
            <strong>{run.dayIndex} 天</strong>
          </div>
        </div>
        <p className="finished-note">
          持仓已经按最后一个价格结清，未成交委托全部撤销。接下来把你的小日子存折结个账，看看这一局留下了什么。
        </p>
        <div className="finished-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={onFinish}>
            <Icon name="receipt" size={18} /> 结账，看我的战报 <Icon name="arrowRight" size={17} />
          </button>
          <button type="button" className="btn btn-secondary" onClick={onGoHome}>
            先回主页缓缓
          </button>
          <button type="button" className="btn btn-ghost" onClick={onRestart}>
            <Icon name="refresh" size={15} /> 重开一局
          </button>
        </div>
      </section>
    </main>
  )
}

/* -------------------------------------------------------------------------- */
/*                                   弹层与辅助                                */
/* -------------------------------------------------------------------------- */

export function CashOutModal({
  open,
  onClose,
  run,
  walletFen,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  run: RunState
  walletFen: number
  onConfirm: () => void
}) {
  const available = cashOutAvailable(run)
  const eligibleProfit = Math.max(0, run.realizedPnlFen - run.cashedOutFen)
  const limitedByCash = Math.max(0, run.realizedPnlFen - run.cashedOutFen) > run.cashFen
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="把落袋的盈利，收进小日子"
      eyebrow="CASH OUT · 收手不是清仓"
      icon="wallet"
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            再想想
          </button>
          <button type="button" className="btn btn-primary" disabled={available <= 0} onClick={onConfirm}>
            <Icon name="wallet" size={16} /> {available > 0 ? `收手 ${formatMoney(available)}` : '暂无可收手金额'}
          </button>
        </>
      }
    >
      <div className="cashout-modal-body">
        <div className="cashout-calculation">
          <div>
            <span>累计已实现净盈利</span>
            <strong>{formatMoney(Math.max(0, run.realizedPnlFen))}</strong>
          </div>
          <span className="cashout-op">−</span>
          <div>
            <span>之前已经收手</span>
            <strong>{formatMoney(run.cashedOutFen)}</strong>
          </div>
          <span className="cashout-op">=</span>
          <div className="cashout-result">
            <span>{limitedByCash ? '受可用现金限制，本次可收手' : '现在可以收手'}</span>
            <strong>{formatMoney(available)}</strong>
          </div>
        </div>
        <p className="cashout-explain">
          收手只会把<strong>已经卖出、扣过费用、现在躺在可用现金里</strong>的净盈利转入生活钱包。你的持仓、排队中的委托和本局进度都保持不变，可以继续玩，也可以以后再收手。
        </p>
        {eligibleProfit > 0 && limitedByCash && (
          <div className="callout callout-ochre compact-callout">
            <Icon name="info" size={16} />
            <p>已实现盈利比可用现金多，是因为还有一部分钱在持仓或挂单里。本次先收走现金里能拿出的 {formatMoney(available)}。</p>
          </div>
        )}
        {available <= 0 && (
          <div className="callout callout-paper compact-callout">
            <Icon name="leaf" size={16} />
            <p>现在还没有可收手的已实现净盈利。浮盈要等卖出、扣费之后才算数；不急，市场明天还开门。</p>
          </div>
        )}
        <div className="cashout-where">
          <span>收手去向</span>
          <strong>生活钱包 · 目前 {formatMoney(walletFen)}</strong>
          <small>可在“小日子”里买热茶、香薰、游戏机和周末，买了就是你的。</small>
        </div>
      </div>
    </Modal>
  )
}

function RunMenuModal({
  open,
  onClose,
  run,
  onFinish,
  onRestart,
}: {
  open: boolean
  onClose: () => void
  run: RunState
  onFinish: () => void
  onRestart: () => void
}) {
  const available = cashOutAvailable(run)
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="这一局，接下来怎么过？"
      eyebrow="RUN OPTIONS · 随时由你决定"
      icon="refresh"
      size="md"
    >
      <div className="run-menu-body">
        <p className="run-menu-intro">
          现在是第 {run.dayIndex} 天，本局总财富 {formatMoney(equityFen(run))}。已经买到手的小日子不会因为下面的选择而消失。
        </p>
        <button type="button" className="run-option" onClick={onRestart}>
          <span className="run-option-icon"><Icon name="refresh" size={20} /></span>
          <span className="run-option-text">
            <strong>重开新的一局</strong>
            <small>进入新局设置页。开始新局时会按当前价结清这一局、撤销全部委托，并把它记入存折；{available > 0 ? `可收手的 ${formatMoney(available)} 也会转入生活钱包` : '当前没有可收手盈利'}。</small>
          </span>
          <Icon name="chevronRight" size={18} />
        </button>
        <button type="button" className="run-option" onClick={onFinish}>
          <span className="run-option-icon"><Icon name="receipt" size={20} /></span>
          <span className="run-option-text">
            <strong>主动结束本局，查看战报</strong>
            <small>按当前价结清全部持仓与费用，生成最终回报和生活小日子战报。{available > 0 ? `剩余的 ${formatMoney(available)} 可收手盈利会一并进入生活钱包。` : ''}</small>
          </span>
          <Icon name="chevronRight" size={18} />
        </button>
        <button type="button" className="run-option" onClick={onClose}>
          <span className="run-option-icon"><Icon name="play" size={20} /></span>
          <span className="run-option-text">
            <strong>继续这一局</strong>
            <small>回到行情，把还没写完的交易日慢慢过完。</small>
          </span>
          <Icon name="chevronRight" size={18} />
        </button>
      </div>
    </Modal>
  )
}
