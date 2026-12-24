import { describe, expect, it } from 'vitest'
import {
  LEGACY_ACTIVE_USER_KEY,
  LEGACY_STORE_KEY,
  PROFILE_STORAGE_KEY,
  applyMorningLife,
  bankRunProfit,
  finalizeRun,
  loadProfile,
  makeFreshProfile,
  persistProfile,
  startNewRun,
  validateName,
} from './account'
import { createRun, equityFen, openMarket } from './engine'
import {
  INITIAL_LIFE,
  LIFE_ITEM_BY_ID,
  buyLifeItem,
  dailyCostFen,
  gradeForReturn,
  lifeOverview,
  rawDailyCostFen,
  setDailyPlan,
  togglePlacedItem,
} from './life'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    map,
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null
    },
    setItem(key: string, value: string) {
      map.set(key, value)
    },
    removeItem(key: string) {
      map.delete(key)
    },
  }
}

function withRun(account: ReturnType<typeof makeFreshProfile>) {
  return { ...account, run: createRun({ mode: 'infinite', riskStyle: 'normal', seedLabel: 'ACCT' }) }
}

describe('single local profile', () => {
  it('validates the name and round-trips one profile through storage', () => {
    expect(validateName('小明')).toBeNull()
    expect(validateName('a')).toBeTruthy()
    expect(validateName('')).toBeTruthy()
    const profile = makeFreshProfile('小明')
    expect(profile.run).toBeNull()
    expect(profile.life.itemsOwned).toEqual([])
    const storage = memoryStorage()
    expect(persistProfile(storage, { ...profile, life: { ...profile.life, walletFen: 12345 } })).toBe(true)
    const loaded = loadProfile(storage)
    expect(loaded?.name).toBe('小明')
    expect(loaded?.life.walletFen).toBe(12345)
    expect(loadProfile(null)).toBeNull()
    storage.setItem(PROFILE_STORAGE_KEY, '{broken')
    expect(loadProfile(storage)).toBeNull()
  })

  it('adopts a legacy multi-account save as the single local profile and stops the old 12-stock run', () => {
    const storage = memoryStorage()
    const oldRun = createRun({ mode: 'infinite', riskStyle: 'normal', seedLabel: 'OLD' })
    const legacyAccount = {
      ...makeFreshProfile('旧玩家'),
      life: { ...INITIAL_LIFE, walletFen: 321, itemsOwned: ['taste-sunflower'], placedIds: ['taste-sunflower'] },
      run: oldRun,
    }
    storage.setItem(LEGACY_STORE_KEY, JSON.stringify({ accounts: [{ username: '旧玩家', account: legacyAccount }] }))
    storage.setItem(LEGACY_ACTIVE_USER_KEY, '旧玩家')
    const migrated = loadProfile(storage)
    expect(migrated?.name).toBe('旧玩家')
    expect(migrated?.life.walletFen).toBe(321)
    expect(migrated?.life.itemsOwned).toEqual(['monstera'])
    expect(migrated?.run).toBeNull()
    expect(storage.getItem(LEGACY_STORE_KEY)).toBeNull()
    expect(storage.getItem(PROFILE_STORAGE_KEY)).toContain('旧玩家')
  })
})

describe('收手, accounting and restart', () => {
  it('lets the player withdraw only realized net profit from free cash without closing the run', () => {
    const account = makeFreshProfile('小明')
    const run = openMarket(withRun(account).run!)
    run.realizedPnlFen = 500_000
    run.cashFen += 500_000
    const before = equityFen(run)
    const banked = bankRunProfit({ ...account, run })
    expect(banked.payoutFen).toBe(500_000)
    expect(banked.account.run!.cashFen).toBe(10_000_000)
    expect(banked.account.run!.cashedOutFen).toBe(500_000)
    expect(banked.account.life.walletFen).toBe(500_000)
    expect(banked.account.life.lifetimeWithdrawnFen).toBe(500_000)
    expect(banked.account.life.lifetimeSpentFen).toBe(0)
    expect(equityFen(banked.account.run!)).toBe(before)
    expect(banked.account.run!.phase).toBe('trading')
    expect(bankRunProfit(banked.account).payoutFen).toBe(0)
  })

  it('caps withdrawal by free cash when realized profit has been reinvested', () => {
    const account = makeFreshProfile('小明')
    const run = openMarket(withRun(account).run!)
    run.realizedPnlFen = 500_000
    run.cashFen = 200_000
    const banked = bankRunProfit({ ...account, run })
    expect(banked.payoutFen).toBe(200_000)
    expect(banked.account.run!.cashFen).toBe(0)
    expect(banked.account.run!.cashedOutFen).toBe(200_000)
  })

  it('finalizes a finished run, preserves already-banked money, records history and clears the active slot', () => {
    const account = makeFreshProfile('小明')
    const run = openMarket(withRun(account).run!)
    run.realizedPnlFen = 500_000
    run.cashFen += 500_000
    const banked = bankRunProfit({ ...account, run })
    const settled = finalizeRun(banked.account, 'voluntary')!
    expect(settled.payoutFen).toBe(0)
    expect(settled.account.run).toBeNull()
    expect(settled.finishedRun.phase).toBe('finished')
    expect(settled.historyItem.finalEquityFen).toBe(10_500_000)
    expect(settled.historyItem.totalReturnPct).toBeCloseTo(5)
    expect(settled.historyItem.cashedOutFen).toBe(500_000)
    expect(settled.historyItem.grade).toBe('B')
    expect(settled.account.life.walletFen).toBe(500_000)
    expect(settled.account.life.gamesPlayed).toBe(1)
    expect(settled.account.history).toHaveLength(1)
  })

  it('starting a new run auto-settles the previous run, charges the first morning and keeps the room', () => {
    const account = makeFreshProfile('小明')
    const run = openMarket(withRun(account).run!)
    run.realizedPnlFen = 300_000
    run.cashFen += 300_000
    const banked = bankRunProfit({ ...account, run }).account
    const rich = { ...banked, life: { ...banked.life, walletFen: 200_000 } }
    const bought = buyLifeItem(rich.life, 'reading-lamp')
    expect(bought.ok).toBe(true)
    const beforeRestart = { ...rich, life: bought.life }
    const next = startNewRun(beforeRestart, { mode: 'fixed', totalDays: 20, riskStyle: 'calm', seedLabel: 'FRESH' })
    expect(next.run?.dayIndex).toBe(1)
    expect(next.run?.phase).toBe('morning')
    expect(next.history).toHaveLength(1)
    expect(next.history[0].finalEquityFen).toBe(10_300_000)
    expect(next.life.itemsOwned).toContain('reading-lamp')
    expect(next.life.placedIds).toContain('reading-lamp')
    // The first morning is already paid from the life wallet before a single order can be placed.
    expect(next.run?.cashFen).toBe(10_000_000)
    const expectedCost = dailyCostFen({ ...next.life, itemsOwned: bought.life.itemsOwned })
    expect(next.life.walletFen).toBeGreaterThan(0)
    expect(next.life.lastBill?.paidFen).toBe(expectedCost)
    expect(next.life.gamesPlayed).toBe(1)
  })
})

describe('morning life routine', () => {
  it('pays living costs from the wallet first, then trading cash, and raises care when fully paid', () => {
    const account = makeFreshProfile('小明')
    const run = openMarket(withRun(account).run!)
    const withWallet = { ...account, life: { ...account.life, walletFen: 2000 } }
    const { account: next, run: nextRun } = applyMorningLife(withWallet, run)
    const cost = dailyCostFen(account.life)
    expect(next.life.walletFen).toBe(0)
    expect(nextRun.cashFen).toBe(run.cashFen - (cost - 2000))
    expect(next.life.lastBill?.fromWalletFen).toBe(2000)
    expect(next.life.lastBill?.fromCashFen).toBe(cost - 2000)
    expect(next.life.care.food).toBeGreaterThan(account.life.care.food)
    expect(nextRun.lifeNote).toContain('生活开销')
    // Applying the same morning again is a new morning, not deduplicated by this layer.
    const again = applyMorningLife(next, nextRun)
    expect(again.run.dayIndex).toBe(run.dayIndex)
    expect(again.run.cashFen).toBeLessThan(nextRun.cashFen)
  })
})

describe('room, shelf and daily plans', () => {
  it('buys one photo-backed item, puts it in the room, toggles it, and refuses duplicates or empty wallets', () => {
    const start = makeFreshProfile('测试')
    const rich = { ...start.life, walletFen: 200_000 }
    const first = buyLifeItem(rich, 'reading-lamp')
    expect(first.ok).toBe(true)
    expect(first.life.walletFen).toBe(200_000 - LIFE_ITEM_BY_ID['reading-lamp'].priceFen)
    expect(first.life.itemsOwned).toEqual(['reading-lamp'])
    expect(first.life.placedIds).toEqual(['reading-lamp'])
    expect(first.life.lifetimeSpentFen).toBe(LIFE_ITEM_BY_ID['reading-lamp'].priceFen)
    const overview = lifeOverview(first.life)
    expect(overview.ownedCount).toBe(1)
    expect(overview.traits.find((trait) => trait.id === 'research')!.score).toBeGreaterThanOrEqual(3)
    expect(buyLifeItem(first.life, 'reading-lamp').ok).toBe(false)
    const empty = buyLifeItem(makeFreshProfile('穷').life, 'reading-lamp')
    expect(empty.ok).toBe(false)
    expect(empty.error).toContain('生活钱包')
    const hidden = togglePlacedItem(first.life, 'reading-lamp')
    expect(hidden.placedIds).toEqual([])
    expect(togglePlacedItem(hidden, 'reading-lamp').placedIds).toEqual(['reading-lamp'])
  })

  it('changes daily cost by the chosen plan and keeps care within bounds after a morning', () => {
    const life = makeFreshProfile('测试').life
    const baseRaw = rawDailyCostFen(life)
    const upgraded = setDailyPlan(life, 'food', 'food-slow')
    expect(rawDailyCostFen(upgraded)).toBeGreaterThan(baseRaw)
    expect(dailyCostFen(upgraded)).toBeGreaterThan(dailyCostFen(life))
    expect(setDailyPlan(life, 'food', 'not-a-plan')).toBe(life)
    const account = makeFreshProfile('测试')
    const run = { ...createRun({ mode: 'infinite', riskStyle: 'normal', seedLabel: 'PLAN' }), phase: 'trading' as const }
    const paid = applyMorningLife({ ...account, life: upgraded }, run)
    expect(paid.account.life.care.food).toBeGreaterThan(life.care.food)
    expect(paid.account.life.care.food).toBeLessThanOrEqual(100)
  })

  it('gives grades consistent with return bands', () => {
    expect(gradeForReturn(25).grade).toBe('S')
    expect(gradeForReturn(21).grade).toBe('S')
    expect(gradeForReturn(12).grade).toBe('A')
    expect(gradeForReturn(4).grade).toBe('B')
    expect(gradeForReturn(0).grade).toBe('C')
    expect(gradeForReturn(-5).grade).toBe('D')
    expect(gradeForReturn(-12).grade).toBe('E')
  })
})
