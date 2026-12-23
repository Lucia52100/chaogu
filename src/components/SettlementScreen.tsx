import type { AccountData, RunHistoryItem, RunState } from '../game/types'
import { gradeForReturn, lifeOverview } from '../game/life'
import { formatMoney, formatPct } from '../game/universe'
import { Icon } from './ui'

export interface SettlementData {
  run: RunState
  historyItem: RunHistoryItem
  payoutFen: number
}

interface SettlementScreenProps {
  account: AccountData
  settlement: SettlementData
  onGoHome: () => void
  onGoLife: () => void
  onNewRun: () => void
}

function finishTitle(item: RunHistoryItem): { kicker: string; title: string; sub: string } {
  if (item.finishReason === 'season') {
    return {
      kicker: 'SEASON COMPLETE · 有期赛季收官',
      title: '这一程，到站了。',
      sub: `你认真走完了 ${item.daysPlayed} 个交易日，没有把市场当作提款机，也没有把日子过成行情的附庸。`,
    }
  }
  if (item.finishReason === 'restart') {
    return {
      kicker: 'THE PAGE IS TURNED · 旧局已结清',
      title: '上一页，认真翻过去了。',
      sub: '你选择让这一局停在当下。该了结的已经了结，该收好的已经收好，下一局会是一张新的纸。',
    }
  }
  return {
    kicker: 'YOU CALLED IT · 主动收官',
    title: '会收手，也是一种本事。',
    sub: '不是每一局都要打到最后一刻。你把已经得到的认真装进口袋，也给下一次留了从容。',
  }
}

export function SettlementScreen({ account, settlement, onGoHome, onGoLife, onNewRun }: SettlementScreenProps) {
  const { run, historyItem, payoutFen } = settlement
  const grade = gradeForReturn(historyItem.totalReturnPct)
  const title = finishTitle(historyItem)
  const daySummary = run.daySummary
  const overview = lifeOverview(account.life)
  const returnUp = historyItem.totalReturnPct >= 0
  const alreadyCashedBeforeFinal = Math.max(0, historyItem.cashedOutFen - payoutFen)
  const modeText = historyItem.mode === 'fixed' ? `有期 · ${historyItem.totalDays} 个交易日` : '无限模式'

  return (
    <div className="page-stack settlement-page">
      <section className="settlement-hero panel">
        <div className="settlement-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            {title.kicker}
          </div>
          <h1>{title.title}</h1>
          <p>{title.sub}</p>
          <div className="settlement-tags">
            <span>{modeText}</span>
            <span>种子 {historyItem.seedLabel}</span>
            <span>{historyItem.daysPlayed} 个交易日</span>
          </div>
        </div>
        <div className="settlement-ticket">
          <div className="settlement-ticket-top">
            <span>本局成绩单</span>
            <span>NO. {historyItem.id.slice(-6).toUpperCase()}</span>
          </div>
          <div className="settlement-grade-row">
            <span className="settlement-grade">{grade.grade}</span>
            <div>
              <span className="settlement-grade-label">这一局的评语</span>
              <strong>{grade.label}</strong>
              <p>“{grade.quip}”</p>
            </div>
          </div>
          <div className="settlement-ticket-line" />
          <div className="settlement-return-row">
            <div>
              <span>本局总回报</span>
              <strong className={returnUp ? 'num-up' : historyItem.totalReturnPct < 0 ? 'num-down' : ''}>
                {formatPct(historyItem.totalReturnPct)}
              </strong>
            </div>
            <div>
              <span>本局最终总财富</span>
              <strong>{formatMoney(historyItem.finalEquityFen)}</strong>
            </div>
          </div>
          <div className="settlement-stamp">
            <Icon name="check" size={14} /> 已记入 {account.username} 的存折
          </div>
        </div>
      </section>

      <section className="settlement-stats">
        <div className="stats-card panel">
          <span className="stats-icon"><Icon name="wallet" size={19} /></span>
          <span>起始本金</span>
          <strong>{formatMoney(historyItem.initialCapitalFen)}</strong>
          <small>每一局都用同样的 10 万虚拟本金出发</small>
        </div>
        <div className="stats-card panel">
          <span className="stats-icon"><Icon name="receipt" size={19} /></span>
          <span>本局手续费</span>
          <strong>{formatMoney(historyItem.feesFen)}</strong>
          <small>佣金、过户费、印花税都认真算过</small>
        </div>
        <div className="stats-card panel">
          <span className="stats-icon"><Icon name="gift" size={19} /></span>
          <span>本局已收手</span>
          <strong>{formatMoney(historyItem.cashedOutFen)}</strong>
          <small>含终场结算时转入的 {formatMoney(payoutFen)}</small>
        </div>
        <div className="stats-card panel">
          <span className="stats-icon"><Icon name="sparkles" size={19} /></span>
          <span>已实现净盈亏</span>
          <strong className={historyItem.realizedPnlFen > 0 ? 'num-up' : historyItem.realizedPnlFen < 0 ? 'num-down' : ''}>
            {formatMoney(historyItem.realizedPnlFen)}
          </strong>
          <small>{daySummary ? `收官日成交 ${daySummary.tradeCount} 笔` : '包含持仓按最后价格的清算结果'}</small>
        </div>
      </section>

      <section className="settlement-payout panel">
        <div className="settlement-payout-main">
          <span className="settlement-payout-icon"><Icon name="homeHeart" size={28} /></span>
          <div>
            <div className="section-kicker">SETTLED INTO YOUR LITTLE LIFE</div>
            <h2>这一局，一共替你带回了 {formatMoney(historyItem.cashedOutFen)} 到生活钱包。</h2>
            <p>
              {payoutFen > 0
                ? `终场结算新转入 ${formatMoney(payoutFen)}${alreadyCashedBeforeFinal > 0 ? `，此前已收手 ${formatMoney(alreadyCashedBeforeFinal)}` : ''}。本金和已了结的现金会随旧局归档，小日子却多了点底气。`
                : alreadyCashedBeforeFinal > 0
                  ? `终场结算没有新增；你此前已经收手 ${formatMoney(alreadyCashedBeforeFinal)}，这部分已经稳稳留在生活钱包。`
                  : '这一局没有新增可以带走的已实现净盈利，但经历会留下。下次仓位轻一点、纪律稳一点，再来过。'}
            </p>
          </div>
        </div>
        <div className="settlement-wallet">
          <span>现在的生活钱包</span>
          <strong>{formatMoney(account.life.walletFen)}</strong>
          <small>已拥有 {overview.ownedCount} / {overview.itemsTotal} 件小东西 · 生活等级 {overview.overallName}</small>
          <button type="button" className="btn btn-primary" onClick={onGoLife}>
            <Icon name="shop" size={16} /> 去小铺逛逛
          </button>
        </div>
      </section>

      <section className="settlement-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={onNewRun}>
          再来一局 <Icon name="refresh" size={17} />
        </button>
        <button type="button" className="btn btn-secondary btn-lg" onClick={onGoHome}>
          <Icon name="home" size={17} /> 回主页看看
        </button>
        <span className="settlement-action-note">
          <Icon name="shield" size={15} /> 小日子、钱包和账号存档都会保留
        </span>
      </section>
    </div>
  )
}
