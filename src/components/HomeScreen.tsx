import type { AccountData, RunHistoryItem, RunState } from '../game/types'
import { cashOutAvailable, equityFen, tradingEquityFen } from '../game/engine'
import { LIFE_ITEMS, gradeForReturn, lifeOverview } from '../game/life'
import { STOCK_BY_ID, formatMoney, formatPct, formatPctFromBps } from '../game/universe'
import { Icon, Sparkline, type IconName } from './ui'

interface HomeScreenProps {
  account: AccountData
  onContinue: () => void
  onStartNew: () => void
  onRestart: () => void
  onCashOut: () => void
  onGoLife: () => void
  onOpenRules: () => void
}

export function runStatusLabel(run: RunState): string {
  if (run.phase === 'morning') return '待开盘'
  if (run.phase === 'trading') return run.tickIndex === 19 ? '盘后撮合' : run.tickIndex === 18 ? '已收盘' : '盘中'
  if (run.phase === 'closed') return '今日已收盘'
  return run.finishReason === 'season' ? '赛季收官' : '已结束'
}

export function runModeLabel(run: Pick<RunState, 'mode' | 'totalDays'>): string {
  return run.mode === 'fixed' ? `有期 · ${run.totalDays} 个交易日` : '无限模式 · 没有终场哨'
}

export function riskLabel(risk: RunState['riskStyle']): string {
  if (risk === 'calm') return '温吞水'
  if (risk === 'wild') return '风大浪急'
  return '正常营业'
}

function stockSeries(run: RunState, stockId: string): number[] {
  const stock = run.stocks[stockId]
  if (stock.dayPathFen.length > 1) {
    const end = run.phase === 'trading' ? Math.max(1, Math.min(run.tickIndex, 18)) : 18
    return stock.dayPathFen.slice(0, end + 1)
  }
  const closes = run.dailyCloses[stockId] ?? []
  if (closes.length > 1) return closes.slice(-14)
  return [stock.prevCloseFen, stock.priceFen]
}

const FEATURED_ITEMS = ['warm-tea', 'taste-sunflower', 'fun-gamepad', 'rest-bed', 'companion-scarf']
const STEPS: { icon: IconName; step: string; title: string; text: string }[] = [
  { icon: 'book', step: '01', title: '先读晨报', text: '公告、行业风向、传闻各怀心思。用研究点看看原文，别只看标题。' },
  { icon: 'chart', step: '02', title: '守规则下单', text: '一手 100 股、T+1、分时五档与涨跌停。可以挂单等待，也可以看戏。' },
  { icon: 'gift', step: '03', title: '收手，过小日子', text: '把已经落袋的净盈利收进生活钱包，换成热茶、香薰和周末。' },
]

function HistoryRow({ item }: { item: RunHistoryItem }) {
  const grade = gradeForReturn(item.totalReturnPct)
  const up = item.totalReturnPct >= 0
  return (
    <div className="history-row">
      <div className="history-grade">{item.grade}</div>
      <div className="history-main">
        <div className="history-title">
          <strong>{item.mode === 'fixed' ? `${item.totalDays} 日有期局` : '无限模式'}</strong>
          <span className="history-seed">种子 {item.seedLabel}</span>
        </div>
        <div className="history-meta">
          {item.daysPlayed} 个交易日 · {grade.label} · {new Date(item.finishedAt).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })}
        </div>
      </div>
      <div className="history-numbers">
        <strong className={up ? 'num-up' : item.totalReturnPct < 0 ? 'num-down' : ''}>{formatPct(item.totalReturnPct)}</strong>
        <span>已收手 {formatMoney(item.cashedOutFen)}</span>
      </div>
    </div>
  )
}

export function HomeScreen({ account, onContinue, onStartNew, onRestart, onCashOut, onGoLife, onOpenRules }: HomeScreenProps) {
  const run = account.run
  const overview = lifeOverview(account.life)
  const available = run ? cashOutAvailable(run) : 0
  const featured = FEATURED_ITEMS.map((id) => LIFE_ITEMS.find((item) => item.id === id)!).filter(Boolean)
  const greeting = run ? '继续把今天过好。' : account.life.gamesPlayed > 0 ? '欢迎回来，小日子还在。' : `你好，${account.username}。`

  return (
    <div className="page-stack home-page">
      <section className="hero-panel">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            {greeting}
          </div>
          <h1>
            把行情，
            <br />
            过成<span className="ink-accent">小日子</span>。
          </h1>
          <p>
            这里不追涨停神话，只认真对待每一次决策：读一则晨报，守一条规则，把赚到的钱换成摸得着的生活。
          </p>
          <div className="hero-actions">
            {run ? (
              <>
                <button type="button" className="btn btn-primary btn-lg" onClick={onContinue}>
                  <Icon name="play" size={17} />
                  继续这一局
                </button>
                <button type="button" className="btn btn-secondary btn-lg" onClick={onCashOut}>
                  <Icon name="wallet" size={17} />
                  收手 {available > 0 ? formatMoney(available) : ''}
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-primary btn-lg" onClick={onStartNew}>
                  <Icon name="leaf" size={18} />
                  开始一局新游戏
                </button>
                <button type="button" className="btn btn-secondary btn-lg" onClick={onOpenRules}>
                  <Icon name="book" size={17} />
                  先读玩法
                </button>
              </>
            )}
          </div>
          <div className="hero-facts">
            <div>
              <strong>¥100,000</strong>
              <span>每局起始模拟资金</span>
            </div>
            <div>
              <strong>12 只</strong>
              <span>全部虚构的公司</span>
            </div>
            <div>
              <strong>20 个</strong>
              <span>每日盘中时段</span>
            </div>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="hero-sun" />
          <div className="hero-card hero-card-back">
            <div className="mini-eyebrow">小日子存折</div>
            <div className="hero-wallet-label">生活钱包</div>
            <div className="hero-wallet-amount">{formatMoney(account.life.walletFen)}</div>
            <div className="mini-row">
              <span>生活品质 Lv.{overview.overallLevel}</span>
              <span>{overview.overallName}</span>
            </div>
            <div className="hero-progress">
              <span style={{ width: `${overview.overallProgressPct}%` }} />
            </div>
          </div>
          <div className="hero-card hero-card-front">
            <div className="hero-card-head">
              <span>今日插画 · 虚构行情</span>
              <span className="hero-dot" />
            </div>
            <svg viewBox="0 0 360 132" className="hero-chart">
              <defs>
                <linearGradient id="heroArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d4574b" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#d4574b" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 94H360M0 58H360M0 22H360" stroke="rgba(34,48,43,.1)" strokeDasharray="3 7" />
              <path d="M0 90 C36 92 48 82 76 74 S118 96 150 84 S188 52 222 62 S262 74 290 56 S332 32 360 24 L360 132 L0 132 Z" fill="url(#heroArea)" />
              <path d="M0 90 C36 92 48 82 76 74 S118 96 150 84 S188 52 222 62 S262 74 290 56 S332 32 360 24" fill="none" stroke="#c94d43" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="360" cy="24" r="4.5" fill="#c94d43" stroke="#fbf7ee" strokeWidth="2" />
            </svg>
            <div className="hero-ticket">
              <span>收盘之后</span>
              <strong>把盈利，换成喜欢的生活。</strong>
            </div>
          </div>
          <div className="hero-float hero-float-a">🌻</div>
          <div className="hero-float hero-float-b">☕</div>
          <div className="hero-stamp">慢慢来<br />比较快</div>
        </div>
      </section>

      {run ? (
        <section className="active-run-card">
          <div className="active-run-main">
            <div className="section-kicker">
              <span className="status-dot" />
              正在营业 · {runStatusLabel(run)}
            </div>
            <h2>
              第 {run.dayIndex}
              {run.totalDays !== null ? <span> / {run.totalDays}</span> : <span> 个交易日</span>}
              <span className="active-run-sep">·</span>
              <span className="active-run-mode">{runModeLabel(run)}</span>
            </h2>
            <div className="run-stats-grid">
              <div>
                <span>本局总财富</span>
                <strong>{formatMoney(equityFen(run))}</strong>
              </div>
              <div>
                <span>交易账户资产</span>
                <strong>{formatMoney(tradingEquityFen(run))}</strong>
              </div>
              <div>
                <span>累计已收手</span>
                <strong>{formatMoney(run.cashedOutFen)}</strong>
              </div>
              <div>
                <span>现在可收手</span>
                <strong className={available > 0 ? 'num-up' : ''}>{formatMoney(available)}</strong>
              </div>
            </div>
            <div className="active-run-actions">
              <button type="button" className="btn btn-primary" onClick={onContinue}>
                继续这一局 <Icon name="arrowRight" size={16} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={onCashOut}>
                收手说明
              </button>
              <button type="button" className="btn btn-ghost" onClick={onRestart}>
                <Icon name="refresh" size={15} /> 重开一局
              </button>
            </div>
          </div>
          <div className="active-run-mini">
            <div className="mini-market-head">
              <span>自选篮子一瞥</span>
              <span>{riskLabel(run.riskStyle)}</span>
            </div>
            {Object.keys(run.stocks)
              .slice(0, 3)
              .map((stockId) => {
                const stock = run.stocks[stockId]
                const def = STOCK_BY_ID[stockId]
                const change = stock.prevCloseFen > 0 ? (stock.priceFen - stock.prevCloseFen) / stock.prevCloseFen : 0
                return (
                  <div className="mini-market-row" key={stockId}>
                    <div>
                      <strong>{def.name}</strong>
                      <span>{def.code}</span>
                    </div>
                    <Sparkline values={stockSeries(run, stockId)} up={change >= 0} width={86} height={28} />
                    <div className="mini-market-price">
                      <strong>{formatMoney(stock.priceFen)}</strong>
                      <span className={change >= 0 ? 'num-up' : 'num-down'}>{formatPct(change * 100)}</span>
                    </div>
                  </div>
                )
              })}
          </div>
        </section>
      ) : (
        <section className="steps-strip">
          {STEPS.map((step) => (
            <div className="step-card" key={step.step}>
              <div className="step-top">
                <span className="step-icon">
                  <Icon name={step.icon} size={20} />
                </span>
                <span className="step-num">{step.step}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </section>
      )}

      <section className="home-two-col">
        <div className="life-overview-card">
          <div className="card-head">
            <div>
              <div className="section-kicker">LIFE LEDGER</div>
              <h2>你的小日子侧写</h2>
            </div>
            <button type="button" className="text-link" onClick={onGoLife}>
              去小日子看看 <Icon name="arrowRight" size={15} />
            </button>
          </div>
          <div className="life-overview-top">
            <div className="life-level-badge">
              <span className="life-level-num">Lv.{overview.overallLevel}</span>
              <span>{overview.overallName}</span>
            </div>
            <div className="life-wallet">
              <span>生活钱包余额</span>
              <strong>{formatMoney(account.life.walletFen)}</strong>
            </div>
            <div className="life-owned">
              <span>已添置</span>
              <strong>
                {overview.ownedCount} <small>/ {overview.itemsTotal} 件</small>
              </strong>
            </div>
          </div>
          <p className="life-overview-blurb">{overview.overallBlurb}</p>
          <div className="quality-bars">
            {overview.qualities.map((quality) => (
              <div className="quality-bar-row" key={quality.id}>
                <div className="quality-bar-label">
                  <span>
                    {quality.icon} {quality.name}
                  </span>
                  <small>{quality.levelName}</small>
                </div>
                <div className="quality-bar-track">
                  <span style={{ width: `${quality.progressPct}%` }} />
                </div>
                <span className="quality-bar-score">{quality.score}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="featured-card">
          <div className="card-head">
            <div>
              <div className="section-kicker">LITTLE SHOP</div>
              <h2>小铺今日陈列</h2>
            </div>
            <span className="soft-tag">只花生活钱包</span>
          </div>
          <div className="featured-list">
            {featured.map((item) => {
              const owned = account.life.itemsOwned.includes(item.id)
              return (
                <button type="button" className="featured-item" key={item.id} onClick={onGoLife}>
                  <span className="featured-item-icon">{item.icon}</span>
                  <span className="featured-item-text">
                    <strong>
                      {item.name}
                      {owned && <em>已拥有</em>}
                    </strong>
                    <small>{item.blurb}</small>
                  </span>
                  <span className="featured-item-price">{owned ? <Icon name="check" size={16} /> : formatMoney(item.priceFen)}</span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section className="home-history-card">
        <div className="card-head">
          <div>
            <div className="section-kicker">PASSBOOK</div>
            <h2>小日子存折</h2>
          </div>
          <span className="muted-note">一共认真玩过 {account.life.gamesPlayed} 局</span>
        </div>
        {account.history.length > 0 ? (
          <div className="history-list">
            {account.history.slice(0, 3).map((item) => (
              <HistoryRow key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="empty-inline">
            <span className="empty-stamp">没有战绩</span>
            <p>存折还是空白的。第一局不用急着赚钱，先把规则玩明白，就已经赚到了。</p>
          </div>
        )}
      </section>
    </div>
  )
}
