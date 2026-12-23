import { useState } from 'react'
import type { AccountData } from '../game/types'
import { LIFE_CATEGORIES, LIFE_ITEMS, QUALITIES, lifeOverview, type LifeCategory, type LifeItem, type QualityId } from '../game/life'
import { formatMoney } from '../game/universe'
import { Icon, Modal, Toast, type IconName, type ToastMessage } from './ui'

interface LifeScreenProps {
  account: AccountData
  onBuy: (itemId: string) => string | null
  onGoHome: () => void
  onContinueTrading: () => void
  onOpenRules: () => void
}

type ShopFilter = 'all' | LifeCategory

const QUALITY_ICON: Record<QualityId, IconName> = {
  warm: 'sun',
  taste: 'star',
  fun: 'sparkles',
  rest: 'leaf',
  companion: 'heart',
}

const QUALITY_EMOJI: Record<QualityId, string> = {
  warm: '☕',
  taste: '🌿',
  fun: '🎮',
  rest: '🛋️',
  companion: '🐾',
}

const QUALITY_NAME: Record<QualityId, string> = Object.fromEntries(QUALITIES.map((quality) => [quality.id, quality.name])) as Record<QualityId, string>

export function LifeScreen({ account, onBuy, onGoHome, onContinueTrading, onOpenRules }: LifeScreenProps) {
  const [filter, setFilter] = useState<ShopFilter>('all')
  const [hideOwned, setHideOwned] = useState(false)
  const [pendingItem, setPendingItem] = useState<LifeItem | null>(null)
  const [celebrating, setCelebrating] = useState<LifeItem | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const life = account.life
  const overview = lifeOverview(life)
  const ownedItems = LIFE_ITEMS.filter((item) => life.itemsOwned.includes(item.id))
  const visibleItems = LIFE_ITEMS.filter((item) => {
    if (filter !== 'all' && item.category !== filter) return false
    if (hideOwned && life.itemsOwned.includes(item.id)) return false
    return true
  })
  const remainingItems = LIFE_ITEMS.length - life.itemsOwned.length
  const cheapestUnlocked = LIFE_ITEMS.filter((item) => !life.itemsOwned.includes(item.id)).sort((a, b) => a.priceFen - b.priceFen)[0]

  const confirmBuy = () => {
    if (!pendingItem) return
    const error = onBuy(pendingItem.id)
    if (error) {
      setPendingItem(null)
      setToast({ id: Date.now(), kind: 'error', text: error })
      return
    }
    const bought = pendingItem
    setPendingItem(null)
    setCelebrating(bought)
  }

  return (
    <div className="page-stack life-page">
      <section className="life-hero">
        <div className="life-hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            YOUR LITTLE LIFE
          </div>
          <h1>
            日子，是<span className="ink-accent">拿来过</span>的。
          </h1>
          <p>
            在行情里认真做决定，在生活里认真花时间。这里没有收益率比较，只有一杯热茶、一束太阳花，和一个越来越像你的小房间。
          </p>
          <div className="life-hero-actions">
            <button type="button" className="btn btn-primary" onClick={onGoHome}>
              <Icon name="home" size={16} /> 回主页
            </button>
            <button type="button" className="btn btn-secondary" onClick={onContinueTrading}>
              <Icon name="chart" size={16} /> {account.run ? '回到行情' : '去开一局'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onOpenRules}>
              收手规则 <Icon name="arrowRight" size={14} />
            </button>
          </div>
        </div>
        <div className="life-wallet-card">
          <div className="life-wallet-head">
            <div>
              <div className="section-kicker">LIFE WALLET</div>
              <span>生活钱包</span>
            </div>
            <span className="life-wallet-leaf">
              <Icon name="wallet" size={22} />
            </span>
          </div>
          <strong className="life-wallet-big">{formatMoney(life.walletFen)}</strong>
          <p>只来自已实现盈利；买下的小日子永久属于你。</p>
          <div className="life-wallet-ledger">
            <div>
              <span>累计收手</span>
              <strong>{formatMoney(life.lifetimeWithdrawnFen)}</strong>
            </div>
            <div>
              <span>累计添置</span>
              <strong>{formatMoney(life.lifetimeSpentFen)}</strong>
            </div>
            <div>
              <span>小日子等级</span>
              <strong>Lv.{overview.overallLevel} · {overview.overallName}</strong>
            </div>
          </div>
          <div className="life-wallet-foot">
            <span>已拥有 {overview.ownedCount} / {overview.itemsTotal} 件</span>
            <span>玩过 {life.gamesPlayed} 局</span>
          </div>
        </div>
      </section>

      <section className="life-level-panel panel">
        <div className="life-level-head">
          <div>
            <div className="section-kicker">FIVE LITTLE DIMENSIONS</div>
            <h2>你的生活侧写</h2>
          </div>
          <p>{overview.overallBlurb}</p>
        </div>
        <div className="quality-cards">
          {overview.qualities.map((quality) => (
            <div className="quality-card panel" key={quality.id}>
              <div className="quality-card-top">
                <span className="quality-emoji">{QUALITY_EMOJI[quality.id]}</span>
                <div>
                  <strong>{quality.name}</strong>
                  <span>{quality.levelName} · Lv.{quality.level}</span>
                </div>
                <b>{quality.score}</b>
              </div>
              <p>{quality.blurb}</p>
              <div className="quality-card-progress">
                <span style={{ width: `${quality.progressPct}%` }} />
              </div>
              <small>{quality.nextThreshold === null ? '已经满满当当' : `再添一点，下一级需要 ${quality.nextThreshold} 点`}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="shop-section">
        <div className="shop-head">
          <div>
            <div className="section-kicker">THE LITTLE SHOP</div>
            <h2>生活小铺</h2>
            <p>每件小东西只买一次，不折旧、不过期。挑你在意的，不必把清单买空。</p>
          </div>
          <div className="shop-head-stats">
            <span><b>{remainingItems}</b> 件还没带回家</span>
            <span><b>{formatMoney(life.walletFen)}</b> 现在可用</span>
          </div>
        </div>
        <div className="shop-toolbar">
          <div className="filter-chips" role="group" aria-label="按生活维度筛选">
            <button type="button" className={`chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
              全部 <small>{LIFE_ITEMS.length}</small>
            </button>
            {LIFE_CATEGORIES.map((category) => (
              <button type="button" key={category.id} className={`chip ${filter === category.id ? 'active' : ''}`} onClick={() => setFilter(category.id)}>
                {category.icon} {category.name} <small>{LIFE_ITEMS.filter((item) => item.category === category.id).length}</small>
              </button>
            ))}
          </div>
          <label className="owned-toggle">
            <input type="checkbox" checked={hideOwned} onChange={(event) => setHideOwned(event.target.checked)} />
            <span>只看还没拥有的</span>
          </label>
        </div>

        {remainingItems === 0 ? (
          <div className="all-owned-banner panel">
            <span className="all-owned-icon">🏡</span>
            <div>
              <h3>整间小铺，都被你认真带回家了。</h3>
              <p>从一杯热茶到一间小画室，你已经拥有了全部 {LIFE_ITEMS.length} 件小东西。小日子没有排行榜，但你把它过得很好。</p>
            </div>
          </div>
        ) : (
          <div className="shop-grid">
            {visibleItems.map((item) => {
              const owned = life.itemsOwned.includes(item.id)
              const affordable = life.walletFen >= item.priceFen
              const shortfall = item.priceFen - life.walletFen
              const category = LIFE_CATEGORIES.find((entry) => entry.id === item.category)
              return (
                <article className={`life-item-card panel ${owned ? 'owned' : ''} ${!affordable && !owned ? 'unaffordable' : ''}`} key={item.id}>
                  <div className="life-item-top">
                    <span className="life-item-icon">{item.icon}</span>
                    <span className="life-item-cat">
                      {category?.icon} {category?.name}
                    </span>
                    {owned && (
                      <span className="life-item-owned">
                        <Icon name="check" size={13} /> 已拥有
                      </span>
                    )}
                  </div>
                  <h3>{item.name}</h3>
                  <p className="life-item-blurb">{item.blurb}</p>
                  <div className="life-item-bonus">
                    <Icon name={QUALITY_ICON[item.category]} size={14} />
                    <span>
                      {QUALITY_NAME[item.quality]} <b>+{item.bonus}</b>
                    </span>
                  </div>
                  <div className="life-item-foot">
                    <strong className="life-item-price">{formatMoney(item.priceFen)}</strong>
                    {owned ? (
                      <span className="life-item-owned-label">已在你的小日子里</span>
                    ) : affordable ? (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setPendingItem(item)}>
                        添置 <Icon name="bag" size={14} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm short-btn"
                        onClick={() => setToast({ id: Date.now(), kind: 'info', text: `生活钱包还差 ${formatMoney(shortfall)}。先回本局收手已实现的净盈利，或者继续把今天过完。` })}
                      >
                        还差 {formatMoney(shortfall)}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
        {visibleItems.length === 0 && (
          <div className="panel shop-empty">
            <span>🔎</span>
            <h3>这个筛选下没有更多小东西了。</h3>
            <p>换个维度看看，或者取消“只看还没拥有的”。</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setFilter('all'); setHideOwned(false) }}>
              看全部
            </button>
          </div>
        )}
      </section>

      <section className="owned-section panel">
        <div className="card-head">
          <div>
            <div className="section-kicker">ALREADY IN YOUR DAYS</div>
            <h2>已经带回家的</h2>
          </div>
          <span className="soft-tag">{ownedItems.length} 件 · 不会丢失</span>
        </div>
        {ownedItems.length > 0 ? (
          <div className="owned-grid">
            {ownedItems.map((item) => (
              <div className="owned-item-card" key={item.id}>
                <span className="owned-item-icon">{item.icon}</span>
                <div>
                  <strong>{item.name}</strong>
                  <p>{item.blurb}</p>
                </div>
                <span className="soft-tag outlined">{item.tag}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-inline">
            <span className="empty-stamp">来日方长</span>
            <p>
              还没添置第一件小东西。等这一局有落袋的净盈利时，收一点到生活钱包
              {cheapestUnlocked ? `，第一杯热茶只要 ${formatMoney(cheapestUnlocked.priceFen)}。` : '，然后从小铺里挑一件喜欢的。'}
            </p>
          </div>
        )}
      </section>

      <section className="life-footnote">
        <span>🌱</span>
        <p>
          <strong>小提示：</strong>“收手”只会转走已卖出并扣除费用后的净盈利，不会卖掉你的持仓，也不会让本局结束。但生活钱包里的钱一旦添置了小东西，就不会再拿回去补仓——这是这个小世界温柔而坚定的规则。
        </p>
      </section>

      <Modal
        open={pendingItem !== null}
        onClose={() => setPendingItem(null)}
        eyebrow="A SMALL DECISION · 添置确认"
        title={pendingItem ? `把「${pendingItem.name}」带回家？` : ''}
        icon="gift"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setPendingItem(null)}>
              再想想
            </button>
            <button type="button" className="btn btn-primary" onClick={confirmBuy}>
              <Icon name="heart" size={16} /> 用 {pendingItem ? formatMoney(pendingItem.priceFen) : ''} 添置
            </button>
          </>
        }
      >
        {pendingItem && (
          <div className="confirm-purchase">
            <span className="confirm-purchase-icon">{pendingItem.icon}</span>
            <p>{pendingItem.blurb}</p>
            <p className="confirm-purchase-hint">{pendingItem.tag} · 永久属于你，买下后不可退换，也不会从生活里消失。</p>
            <div className="confirm-purchase-bill">
              <span>现在的生活钱包</span>
              <strong>{formatMoney(life.walletFen)}</strong>
              <span>添置之后</span>
              <strong>{formatMoney(life.walletFen - pendingItem.priceFen)}</strong>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={celebrating !== null}
        onClose={() => setCelebrating(null)}
        eyebrow="A LITTLE CEREMONY · 添置完成"
        title="小日子，又厚了一点。"
        icon="sparkles"
        size="sm"
        footer={
          <button type="button" className="btn btn-primary btn-block" onClick={() => setCelebrating(null)}>
            继续慢慢过日子 <Icon name="arrowRight" size={16} />
          </button>
        }
      >
        {celebrating && (
          <div className="celebration-body">
            <div className="celebration-burst" aria-hidden="true">
              <i>✦</i>
              <i>✧</i>
              <i>·</i>
              <i>✦</i>
              <i>✧</i>
              <i>·</i>
              <i>✦</i>
              <i>✧</i>
            </div>
            <span className="celebration-icon">{celebrating.icon}</span>
            <h3>{celebrating.name}</h3>
            <p>{celebrating.blurb}</p>
            <div className="celebration-gain">
              {QUALITY_EMOJI[celebrating.quality]} {QUALITY_NAME[celebrating.quality]} +{celebrating.bonus}
              <span>·</span>
              <span>生活钱包还剩 {formatMoney(life.walletFen)}</span>
            </div>
            <p className="celebration-note">这不是收益率，是一点点被认真对待的生活。</p>
          </div>
        )}
      </Modal>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
