import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  DAILY_PLANS,
  LIFE_CATEGORIES,
  LIFE_CATEGORY_META,
  LIFE_ITEM_BY_ID,
  LIFE_ITEMS,
  buyLifeItem,
  dailyCostFen,
  lifeOverview,
  rawDailyCostFen,
  setDailyPlan,
  togglePlacedItem,
  type LifeItem,
  type LifeItemCategory,
} from '../game/life'
import type { AccountData, LifeCategory } from '../game/types'
import { formatMoney } from '../game/universe'
import { Icon } from './ui'

interface LifeScreenProps {
  account: AccountData
  onBack: () => void
  onGoTrade?: () => void
  onUpdateAccount: (account: AccountData) => void
}

type LifeTab = 'room' | 'shop' | 'plans'

const TRAIT_DISPLAY: Record<string, string> = {
  research: '研究力',
  composure: '定力',
  fortune: '兴致',
}

const ITEM_CHIP: Record<string, string> = {
  research: '研究',
  composure: '舒心',
  fortune: '兴致',
}

function roomStyle(item: LifeItem): CSSProperties {
  const left = Math.max(9, Math.min(91, 50 + item.x * 0.28))
  const top = Math.max(14, Math.min(78, 44 + item.z * 0.32 - item.y * 0.25))
  const width = Math.max(10, Math.min(24, 13 + (item.scale ?? 1) * 5 + (item.z + 90) * 0.012))
  return {
    left: `${left}%`,
    top: `${top}%`,
    width: `${width}%`,
    zIndex: 8 + Math.round((item.z + 100) / 5),
  }
}

export function LifeScreen({ account, onBack, onGoTrade, onUpdateAccount }: LifeScreenProps) {
  const { life } = account
  const overview = useMemo(() => lifeOverview(life), [life])
  const [tab, setTab] = useState<LifeTab>('room')
  const [shelf, setShelf] = useState<LifeItemCategory>('study')
  const [notice, setNotice] = useState('')
  const [flash, setFlash] = useState<{ item: LifeItem; action: string } | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2400)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 1500)
    return () => window.clearTimeout(timer)
  }, [flash])

  const placed = LIFE_ITEMS.filter((item) => life.placedIds.includes(item.id))
  const owned = LIFE_ITEMS.filter((item) => life.itemsOwned.includes(item.id))
  const shelfItems = LIFE_ITEMS.filter((item) => item.category === shelf)
  const dailyCost = dailyCostFen(life)
  const rawCost = rawDailyCostFen(life)
  const discountPct = overview.bonuses.costDiscountPct
  const traitById = new Map(overview.traits.map((trait) => [trait.id, trait]))

  const chooseShelf = (next: LifeItemCategory) => setShelf(next)

  const purchase = (item: LifeItem) => {
    const result = buyLifeItem(life, item.id)
    if (!result.ok) {
      setNotice(result.error ?? '暂时买不了。')
      return
    }
    onUpdateAccount({ ...account, life: result.life, lastSavedAt: Date.now() })
    setFlash({ item, action: '已添置' })
    setNotice(`${item.name} 已放进房间。`)
  }

  const togglePlaced = (item: LifeItem) => {
    const wasPlaced = life.placedIds.includes(item.id)
    const nextLife = togglePlacedItem(life, item.id)
    onUpdateAccount({ ...account, life: nextLife, lastSavedAt: Date.now() })
    if (!wasPlaced) setFlash({ item, action: '已摆上' })
  }

  const choosePlan = (category: LifeCategory, planId: string) => {
    const nextLife = setDailyPlan(life, category, planId)
    onUpdateAccount({ ...account, life: nextLife, lastSavedAt: Date.now() })
  }

  return (
    <main className="v3-life">
      <header className="v3-life-top">
        <button type="button" className="v3-life-back" onClick={onBack}>
          <Icon name="chevronLeft" size={17} /> 主页
        </button>
        <div className="v3-life-title">
          <span>小屋</span>
          <strong>{overview.overallName}</strong>
        </div>
        <div className="v3-life-wallet">
          <span>生活钱包</span>
          <strong>{formatMoney(life.walletFen)}</strong>
        </div>
        {onGoTrade && (
          <button type="button" className="v3-life-trade-btn" onClick={onGoTrade}>
            盘面 <Icon name="arrowRight" size={15} />
          </button>
        )}
      </header>

      <section className="v3-life-hero">
        <div className="v3-room-shell">
          <div className="v3-room-caption">
            <div>
              <span className="v3-life-eyebrow">房间 · {placed.length} 件陈设</span>
              <strong>{overview.overallName}</strong>
            </div>
            <div className="v3-room-score">
              <span>{overview.totalScore}</span>
              <small>温馨值</small>
            </div>
          </div>

          <div className={`v3-room ${placed.length === 0 ? 'is-empty' : ''}`}>
            <div className="v3-room-ceiling" aria-hidden="true" />
            <div className="v3-room-wall" aria-hidden="true">
              <div className="v3-window">
                <i className="v3-window-sun" />
                <i className="v3-window-roof" />
                <i className="v3-window-hill hill-a" />
                <i className="v3-window-hill hill-b" />
                <span className="v3-window-frame-v" />
                <span className="v3-window-frame-h" />
              </div>
              <div className="v3-wall-line" />
              <div className="v3-wall-plug" />
            </div>
            <div className="v3-room-floor" aria-hidden="true" />
            <div className="v3-room-light" aria-hidden="true" />

            {placed.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`v3-room-item ${item.glow ? 'is-glowing' : ''}`}
                style={roomStyle(item)}
                onClick={() => setTab('room')}
                aria-label={`${item.name}，已摆放`}
              >
                <img src={item.image} alt="" draggable={false} />
                <span className="v3-item-tag">{item.name}</span>
              </button>
            ))}

            {placed.length === 0 && (
              <div className="v3-room-empty">
                <span>房间还是空的。</span>
                <button type="button" className="v3-room-pick-btn" onClick={() => setTab('shop')}>
                  去挑一件 <Icon name="arrowRight" size={15} />
                </button>
              </div>
            )}

            <div className="v3-room-floor-note" aria-hidden="true">
              <span>小小的住处</span>
              <span>点击下方清单可调整陈设</span>
            </div>
          </div>
        </div>

        <aside className="v3-life-side">
          <div className="v3-life-levelbar">
            <div className="v3-life-level-row">
              <span>升级进度</span>
              <strong>{overview.totalScore} <small>分</small></strong>
            </div>
            <div className="v3-life-progress" aria-label={`升级进度 ${overview.overallProgressPct}%`}>
              <i style={{ width: `${overview.overallProgressPct}%` }} />
            </div>
            <span className="v3-life-next">
              {overview.nextOverallThreshold === null ? '已经住得很舒服了' : `下一档还差 ${Math.max(0, overview.nextOverallThreshold - overview.totalScore)} 分`}
            </span>
          </div>

          <div className="v3-trait-cards">
            {overview.traits.map((trait) => (
              <div key={trait.id} className={`v3-trait-card trait-${trait.id}`}>
                <div className="v3-trait-head">
                  <span>{TRAIT_DISPLAY[trait.id] ?? trait.name}</span>
                  <small>{trait.levelName}</small>
                </div>
                <strong>{trait.score}</strong>
                <div className="v3-trait-bar"><i style={{ width: `${trait.progressPct}%` }} /></div>
              </div>
            ))}
          </div>

          <div className="v3-life-bonus">
            <span><Icon name="sparkles" size={14} /> 次日研究点 +{overview.bonuses.researchPoints}</span>
            <span><Icon name="wallet" size={14} /> 日常开销 -{overview.bonuses.costDiscountPct}%</span>
            <span><Icon name="check" size={14} /> 已拥有 {overview.ownedCount}/{overview.itemsTotal}</span>
          </div>
          <p className="v3-life-note">
            每局收手后，净盈利的一部分会进入生活钱包。日常计划每天从钱包扣除，不够时再从交易现金补。
          </p>
        </aside>
      </section>

      <nav className="v3-life-tabs" aria-label="小屋导航">
        <button type="button" className={tab === 'room' ? 'is-active' : ''} onClick={() => setTab('room')}>
          <span>01</span> 陈设
        </button>
        <button type="button" className={tab === 'shop' ? 'is-active' : ''} onClick={() => setTab('shop')}>
          <span>02</span> 小铺
          <em>{LIFE_ITEMS.length - life.itemsOwned.length}</em>
        </button>
        <button type="button" className={tab === 'plans' ? 'is-active' : ''} onClick={() => setTab('plans')}>
          <span>03</span> 吃穿住行
        </button>
      </nav>

      {tab === 'room' && (
        <section className="v3-life-section v3-owned-panel">
          <div className="v3-life-section-head">
            <span className="v3-life-eyebrow">陈设清单</span>
            <span className="v3-life-count">已摆 {placed.length} / 已买 {owned.length}</span>
          </div>
          {owned.length === 0 ? (
            <div className="v3-owned-empty">
              <span>还没添置物件。</span>
              <button type="button" className="v3-life-outline-btn" onClick={() => setTab('shop')}>
                逛小铺 <Icon name="arrowRight" size={15} />
              </button>
            </div>
          ) : (
            <div className="v3-owned-grid">
              {owned.map((item) => {
                const isPlaced = life.placedIds.includes(item.id)
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`v3-owned-chip ${isPlaced ? 'is-placed' : ''}`}
                    onClick={() => togglePlaced(item)}
                    title={isPlaced ? '收起这件陈设' : '摆回房间'}
                  >
                    <img src={item.image} alt="" />
                    <span>
                      <strong>{item.name}</strong>
                      <small>{isPlaced ? '已摆上' : '收着'}</small>
                    </span>
                    <Icon name={isPlaced ? 'check' : 'plus'} size={14} />
                  </button>
                )
              })}
            </div>
          )}
        </section>
      )}

      {tab === 'shop' && (
        <section className="v3-life-section">
          <div className="v3-shelf-tabs" aria-label="小铺分区">
            {LIFE_CATEGORIES.map((cat) => (
              <button
                type="button"
                key={cat.id}
                className={shelf === cat.id ? 'is-active' : ''}
                onClick={() => chooseShelf(cat.id)}
              >
                <span>{cat.icon}</span> {cat.name}
              </button>
            ))}
          </div>

          <div className="v3-shop-grid">
            {shelfItems.map((item) => {
              const isOwned = life.itemsOwned.includes(item.id)
              const canAfford = life.walletFen >= item.priceFen
              return (
                <article key={item.id} className={`v3-shop-card ${isOwned ? 'is-owned' : ''}`}>
                  <div className="v3-shop-photo">
                    <img src={item.image} alt={item.name} loading="lazy" />
                    <span className="v3-shop-chip">{ITEM_CHIP[item.trait] ?? '生活'}</span>
                    {isOwned && <span className="v3-shop-owned">已拥有</span>}
                  </div>
                  <div className="v3-shop-copy">
                    <div className="v3-shop-title">
                      <h3>{item.name}</h3>
                      <strong>{formatMoney(item.priceFen)}</strong>
                    </div>
                    <p>{item.blurb}</p>
                    <button
                      type="button"
                      disabled={isOwned}
                      className={canAfford && !isOwned ? 'is-affordable' : ''}
                      onClick={() => purchase(item)}
                    >
                      {isOwned ? '已在房间里' : canAfford ? `买下 · ${item.code}` : '钱还不够'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {tab === 'plans' && (
        <section className="v3-life-section v3-plans-panel">
          <div className="v3-plan-bill">
            <div>
              <span className="v3-life-eyebrow">次日生活开销</span>
              <strong>{formatMoney(dailyCost)}</strong>
            </div>
            <div className="v3-plan-bill-side">
              {discountPct > 0 && <s>原价 {formatMoney(rawCost)}</s>}
              <span>钱包优先 · 不足时从交易现金补</span>
              {life.lastBill && (
                <small>
                  上次实付 {formatMoney(life.lastBill.paidFen)} · {life.lastBill.note}
                </small>
              )}
            </div>
          </div>

          <div className="v3-plan-groups">
            {LIFE_CATEGORY_META.map((meta) => (
              <div key={meta.id} className="v3-plan-group">
                <div className="v3-plan-heading">
                  <span className="v3-plan-icon">{meta.icon}</span>
                  <div>
                    <strong>{meta.name}</strong>
                    <small>状态 {life.care[meta.id]}</small>
                  </div>
                  <div className="v3-care-bar" aria-hidden="true">
                    <i style={{ width: `${Math.min(100, life.care[meta.id])}%` }} />
                  </div>
                </div>
                <div className="v3-plan-options">
                  {DAILY_PLANS[meta.id].map((plan) => {
                    const active = life.plans[meta.id] === plan.id
                    return (
                      <button
                        type="button"
                        key={plan.id}
                        className={active ? 'is-active' : ''}
                        onClick={() => choosePlan(meta.id, plan.id)}
                        aria-pressed={active}
                      >
                        <strong>{plan.name}</strong>
                        <span>{formatMoney(plan.priceFen)}</span>
                        <small>状态 +{plan.gain}</small>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {notice && <div className="v3-life-toast" role="status">{notice}</div>}
      {flash && (
        <div className="v3-life-flash" role="status" aria-live="polite">
          <div className="v3-flash-card">
            <img src={flash.item.image} alt="" />
            <div>
              <span>{flash.action}</span>
              <strong>{flash.item.name}</strong>
            </div>
            <b>摆上了!</b>
          </div>
        </div>
      )}
    </main>
  )
}
