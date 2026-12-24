import { equityFen } from '../game/engine'
import { lifeOverview } from '../game/life'
import type { AccountData } from '../game/types'
import { formatMoney, formatPct } from '../game/universe'
import { Icon } from './ui'

interface HomeScreenProps {
  account: AccountData
  onContinue: () => void
  onStartNew: () => void
  onGoLife: () => void
  onOpenRules: () => void
  onRename: () => void
}

const REASON_LABEL: Record<string, string> = {
  season: '到期',
  voluntary: '收尾',
  restart: '重开',
}

export function HomeScreen({ account, onContinue, onStartNew, onGoLife, onOpenRules, onRename }: HomeScreenProps) {
  const { run, life, history } = account
  const overview = lifeOverview(life)
  const active = Boolean(run && run.phase !== 'finished')
  const recent = history.slice(0, 3)

  return (
    <main className="v3-home">
      <div className="v3-account-strip">
        <div>
          <span className="v3-kicker">账户</span>
          <strong>{account.name}</strong>
        </div>
        <button type="button" className="v3-text-btn" onClick={onRename}>改名</button>
        <button type="button" className="v3-text-btn" onClick={onOpenRules}>规则</button>
      </div>

      <div className="v3-home-grid">
        {run ? (
          <section className={`v3-run-card ${active ? 'is-active' : 'is-finished'}`}>
            <div className="v3-run-head">
              <span className="v3-run-status">{active ? `进行中 · 第 ${run.dayIndex} 天` : '本局已收盘'}</span>
              <span className="v3-run-mode">
                {run.mode === 'infinite' ? '无限模式' : `有期 ${run.totalDays} 天`}
              </span>
            </div>

            <div className="v3-run-value">
              <span>总权益</span>
              <strong>{formatMoney(equityFen(run))}</strong>
            </div>

            <dl className="v3-run-numbers">
              <div>
                <dt>可用现金</dt>
                <dd>{formatMoney(run.cashFen)}</dd>
              </div>
              <div>
                <dt>已收手</dt>
                <dd>{formatMoney(run.cashedOutFen)}</dd>
              </div>
              <div>
                <dt>累计盈亏</dt>
                <dd className={run.realizedPnlFen >= 0 ? 'up' : 'down'}>{formatMoney(run.realizedPnlFen)}</dd>
              </div>
            </dl>

            <div className="v3-run-actions">
              <button type="button" className="v3-solid-btn" onClick={onContinue}>
                {active ? '继续这一局' : '查看收盘'} <Icon name="arrowRight" size={18} />
              </button>
              {active && <button type="button" className="v3-ghost-btn" onClick={onStartNew}>重开一局</button>}
            </div>
            {!active && <button type="button" className="v3-ghost-btn v3-run-new" onClick={onStartNew}>新开一局</button>}
          </section>
        ) : (
          <section className="v3-run-card v3-empty-run">
            <span className="v3-run-status">空仓</span>
            <h1>先开一局。</h1>
            <div className="v3-empty-ticks" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <button type="button" className="v3-solid-btn" onClick={onStartNew}>
              开一局 <Icon name="arrowRight" size={18} />
            </button>
          </section>
        )}

        <aside className="v3-home-side">
          <button type="button" className="v3-room-card" onClick={onGoLife}>
            <img src="./images/life/rest-1.jpg" alt="圆角茶几与客厅" />
            <span className="v3-room-card-copy">
              <span className="v3-kicker">小屋</span>
              <strong>{overview.overallName}</strong>
              <span>已添置 {overview.ownedCount}/{overview.itemsTotal}</span>
            </span>
            <span className="v3-room-card-arrow"><Icon name="arrowRight" size={18} /></span>
          </button>

          <section className="v3-home-wallet">
            <div>
              <span className="v3-kicker">生活钱包</span>
              <strong>{formatMoney(life.walletFen)}</strong>
            </div>
            <div className="v3-wallet-badges">
              <span>研究 +{overview.bonuses.researchPoints}</span>
              <span>开销 -{overview.bonuses.costDiscountPct}%</span>
            </div>
            <button type="button" className="v3-text-btn" onClick={onGoLife}>进小屋看陈设</button>
          </section>
        </aside>
      </div>

      <section className="v3-dashboard-bottom">
        <div className="v3-stat-tiles">
          <div>
            <span className="v3-kicker">已玩</span>
            <strong>{life.gamesPlayed}<small> 局</small></strong>
          </div>
          <div>
            <span className="v3-kicker">研究力</span>
            <strong>{overview.traits.find((trait) => trait.id === 'research')?.levelName ?? '—'}</strong>
          </div>
          <div>
            <span className="v3-kicker">定力</span>
            <strong>{overview.traits.find((trait) => trait.id === 'composure')?.levelName ?? '—'}</strong>
          </div>
        </div>

        <section className="v3-history-card">
          <div className="v3-section-head">
            <span className="v3-kicker">最近几局</span>
            {recent.length === 0 && <span className="v3-muted">暂无</span>}
          </div>
          {recent.length > 0 ? (
            <ul className="v3-history-list">
              {recent.map((item) => (
                <li key={item.id}>
                  <span className={`v3-grade grade-${item.grade}`}>{item.grade}</span>
                  <span className="v3-history-main">
                    <strong>{REASON_LABEL[item.finishReason] ?? '结束'} · {item.daysPlayed} 天</strong>
                    <small>{item.mode === 'infinite' ? '无限模式' : `有期 ${item.totalDays} 天`}</small>
                  </span>
                  <span className={item.totalReturnPct >= 0 ? 'v3-return up' : 'v3-return down'}>
                    {formatPct(item.totalReturnPct)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="v3-history-empty">完成一局后，结果会留在这里。</p>
          )}
        </section>
      </section>
    </main>
  )
}
