import type { RunHistoryItem, RunState } from '../game/types'
import { formatMoney } from '../game/universe'
import { Icon } from './ui'

interface SettlementScreenProps {
  run: RunState
  historyItem: RunHistoryItem
  payoutFen: number
  onBackHome: () => void
  onNewRun: () => void
  onGoLife: () => void
}

const REASON: Record<string, string> = {
  season: '到期收盘',
  voluntary: '主动收尾',
  restart: '中途重开',
}

function signedMoney(value: number) {
  if (value === 0) return formatMoney(0)
  return `${value > 0 ? '+' : '−'}${formatMoney(Math.abs(value))}`
}

export function SettlementScreen({ run, historyItem, payoutFen, onBackHome, onNewRun, onGoLife }: SettlementScreenProps) {
  const positive = historyItem.totalReturnPct >= 0
  return (
    <main className="v3-settlement">
      <article className="v3-receipt">
        <header className="v3-receipt-head">
          <span>收盘单</span>
          <b>红绿之间</b>
          <span>{REASON[run.finishReason ?? 'voluntary']}</span>
        </header>

        <section className="v3-receipt-top">
          <div className={`v3-receipt-grade grade-${historyItem.grade}`}>
            <small>评级</small>
            <strong>{historyItem.grade}</strong>
          </div>
          <div className="v3-receipt-total">
            <span>总权益</span>
            <strong>{formatMoney(historyItem.finalEquityFen)}</strong>
            <span className={positive ? 'v3-receipt-return up' : 'v3-receipt-return down'}>
              {positive ? '+' : ''}{historyItem.totalReturnPct.toFixed(2)}%
            </span>
          </div>
        </section>

        <dl className="v3-receipt-grid">
          <div>
            <dt>已实现盈亏</dt>
            <dd className={historyItem.realizedPnlFen >= 0 ? 'up' : 'down'}>{signedMoney(historyItem.realizedPnlFen)}</dd>
          </div>
          <div>
            <dt>已收手</dt>
            <dd>{formatMoney(historyItem.cashedOutFen)}</dd>
          </div>
          <div>
            <dt>手续费</dt>
            <dd>{formatMoney(historyItem.feesFen)}</dd>
          </div>
          <div>
            <dt>交易日</dt>
            <dd>{historyItem.daysPlayed} 天</dd>
          </div>
        </dl>

        <div className="v3-receipt-payout">
          <div>
            <span>本局进入生活钱包</span>
            <strong>{formatMoney(payoutFen)}</strong>
          </div>
          <Icon name="wallet" size={24} />
        </div>

        <div className="v3-receipt-actions">
          <button type="button" className="v3-solid-btn" onClick={onGoLife}>
            进小屋 <Icon name="arrowRight" size={17} />
          </button>
          <button type="button" className="v3-ghost-btn" onClick={onNewRun}>再开一局</button>
          <button type="button" className="v3-text-btn" onClick={onBackHome}>回主页</button>
        </div>

        <p className="v3-receipt-fineprint">
          <Icon name="info" size={13} /> 纯属模拟 · 不含真实交易
        </p>
      </article>
    </main>
  )
}
