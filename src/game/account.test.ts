import { describe, expect, it } from 'vitest'
import {
  bankRunProfit,
  createAccount,
  emptyStore,
  finalizeRun,
  loadStore,
  makeFreshAccount,
  persistStore,
  startNewRun,
  verifyAccount,
  writeAccount,
} from './account'
import { createRun, equityFen, openMarket } from './engine'
import { buyLifeItem, gradeForReturn, lifeOverview } from './life'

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

async function makeAccount() {
  const result = await createAccount(emptyStore(), '小明', 'secret1')
  expect(result.error).toBeUndefined()
  return { store: result.store, account: result.account! }
}

function withRun(account: ReturnType<typeof makeFreshAccount>) {
  return { ...account, run: createRun({ mode: 'infinite', riskStyle: 'normal', seedLabel: 'ACCT' }) }
}

describe('local accounts', () => {
  it('registers, hashes, rejects duplicates, and verifies passwords', async () => {
    const { store, account } = await makeAccount()
    expect(account.run).toBeNull()
    expect(account.life.walletFen).toBe(0)
    expect(store.accounts[0].passwordHashHex).not.toContain('secret1')
    expect(store.accounts[0].passwordHashHex).toMatch(/^[0-9a-f]{64}$/)
    const duplicate = await createAccount(store, '小明', 'another1')
    expect(duplicate.error).toContain('已经有人')
    const badName = await createAccount(store, 'a', 'secret1')
    expect(badName.error).toBeTruthy()
    const badPassword = await createAccount(store, '小红', '123')
    expect(badPassword.error).toBeTruthy()
    expect(await verifyAccount(store, '小明', 'wrong-pass')).toBeNull()
    expect((await verifyAccount(store, '小明', 'secret1'))?.username).toBe('小明')
    expect(await verifyAccount(store, '不存在的人', 'secret1')).toBeNull()
  })

  it('round-trips the store and updates a stored account without disturbing credentials', async () => {
    const { store, account } = await makeAccount()
    const storage = memoryStorage()
    const updated = { ...account, life: { ...account.life, walletFen: 12345 } }
    const nextStore = writeAccount(store, updated)
    expect(persistStore(storage, nextStore)).toBe(true)
    const loaded = loadStore(storage)
    expect(loaded.accounts[0].account.life.walletFen).toBe(12345)
    expect(loaded.accounts[0].passwordHashHex).toBe(store.accounts[0].passwordHashHex)
    expect(await verifyAccount(loaded, '小明', 'secret1')).not.toBeNull()
  })
})

describe('收手, accounting and restart', () => {
  it('lets the player withdraw only realized net profit from free cash without closing the run', async () => {
    const { account } = await makeAccount()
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

  it('caps withdrawal by free cash when realized profit has been reinvested', async () => {
    const { account } = await makeAccount()
    const run = openMarket(withRun(account).run!)
    run.realizedPnlFen = 500_000
    run.cashFen = 200_000
    const banked = bankRunProfit({ ...account, run })
    expect(banked.payoutFen).toBe(200_000)
    expect(banked.account.run!.cashFen).toBe(0)
    expect(banked.account.run!.cashedOutFen).toBe(200_000)
  })

  it('finalizes a finished run, preserves already-banked money, records history and clears the active slot', async () => {
    const { account } = await makeAccount()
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

  it('starting a new run auto-settles the previous run and resets trading capital but not life items', async () => {
    const { account } = await makeAccount()
    const run = openMarket(withRun(account).run!)
    run.realizedPnlFen = 300_000
    run.cashFen += 300_000
    const withItems = { ...bankRunProfit({ ...account, run }).account }
    // Pretend the player already spent part of the wallet on a small ritual.
    const bought = buyLifeItem(withItems.life, 'taste-sunflower')
    expect(bought.ok).toBe(true)
    const beforeRestart = { ...withItems, life: bought.life }
    const next = startNewRun(beforeRestart, { mode: 'fixed', totalDays: 20, riskStyle: 'calm', seedLabel: 'FRESH' })
    expect(next.run?.dayIndex).toBe(1)
    expect(next.run?.phase).toBe('morning')
    expect(next.run?.cashFen).toBe(10_000_000)
    expect(next.history).toHaveLength(1)
    expect(next.history[0].finalEquityFen).toBe(10_300_000)
    expect(next.life.itemsOwned).toContain('taste-sunflower')
    expect(next.life.walletFen).toBe(300_000 - 2200)
    expect(next.life.gamesPlayed).toBe(1)
  })
})

describe('life shop', () => {
  it('buys an item once, refuses a second purchase or insufficient funds, and raises quality levels', () => {
    const life = { ...makeFreshAccount('测试').life, walletFen: 20_000 }
    const first = buyLifeItem(life, 'taste-sunflower')
    expect(first.ok).toBe(true)
    expect(first.life.walletFen).toBe(17_800)
    expect(first.life.itemsOwned).toEqual(['taste-sunflower'])
    expect(first.life.lifetimeSpentFen).toBe(2200)
    const overview = lifeOverview(first.life)
    expect(overview.qualities.find((q) => q.id === 'taste')?.score).toBe(1)
    expect(overview.qualities.find((q) => q.id === 'taste')?.level).toBe(1)
    expect(overview.totalScore).toBe(1)
    expect(buyLifeItem(first.life, 'taste-sunflower').ok).toBe(false)
    expect(buyLifeItem(first.life, 'taste-studio').ok).toBe(false)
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
