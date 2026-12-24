import { advanceToNextMorning, cashOutAvailable, createRun, finishRun } from './engine'
import { rngFor } from './rng'
import {
  INITIAL_LIFE,
  dailyCostFen,
  gradeForReturn,
  lifeBonuses,
  nextCare,
  normalizeLife,
  rawDailyCostFen,
} from './life'
import type { AccountData, FinishReason, LifeState, NewRunOptions, RunHistoryItem, RunState } from './types'

export const PROFILE_STORAGE_KEY = 'honglv:profile:v2'
export const LEGACY_STORE_KEY = 'honglv-zhijian:store:v1'
export const LEGACY_ACTIVE_USER_KEY = 'honglv-zhijian:active-user:v1'
const MAX_HISTORY = 60
const NAME_PATTERN = /^[\u4e00-\u9fa5A-Za-z0-9_]{2,16}$/

type ReadStorage = Pick<Storage, 'getItem'> & Partial<Pick<Storage, 'removeItem' | 'setItem'>>
type WriteStorage = Pick<Storage, 'setItem'>

export function validateName(rawName: string): string | null {
  const name = rawName.trim()
  if (!name) return '先写一个名字。'
  if (!NAME_PATTERN.test(name)) return '2–16 位，中文、字母、数字或下划线。'
  return null
}

export function makeFreshProfile(name: string): AccountData {
  const now = Date.now()
  return {
    version: 2,
    name: name.trim(),
    createdAt: now,
    life: normalizeLife(INITIAL_LIFE),
    run: null,
    history: [],
    lastSavedAt: now,
  }
}

export function normalizeProfile(raw: unknown): AccountData | null {
  if (!raw || typeof raw !== 'object') return null
  const source = raw as Partial<AccountData> & { username?: string }
  const name = typeof source.name === 'string' ? source.name.trim() : typeof source.username === 'string' ? source.username.trim() : ''
  if (validateName(name)) return null
  return {
    version: 2,
    name,
    createdAt: Number(source.createdAt) || Date.now(),
    life: normalizeLife(source.life),
    run: source.run && typeof source.run === 'object' ? source.run : null,
    history: Array.isArray(source.history) ? source.history.slice(0, MAX_HISTORY) : [],
    lastSavedAt: Number(source.lastSavedAt) || Date.now(),
  }
}

/** Load the single local save. If an older multi-account store exists, keep its active player's home and history. */
export function loadProfile(storage: ReadStorage | null | undefined): AccountData | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(PROFILE_STORAGE_KEY)
    if (raw) return normalizeProfile(JSON.parse(raw))
    const legacyRaw = storage.getItem(LEGACY_STORE_KEY)
    if (!legacyRaw) return null
    const legacy = JSON.parse(legacyRaw) as { accounts?: { username: string; account?: Partial<AccountData> }[] }
    if (!Array.isArray(legacy.accounts) || legacy.accounts.length === 0) return null
    const active = storage.getItem(LEGACY_ACTIVE_USER_KEY)
    const entry = legacy.accounts.find((item) => item.username === active) ?? legacy.accounts[0]
    if (!entry?.account) return null
    const migrated = normalizeProfile({ ...entry.account, name: entry.username, version: 2 })
    if (!migrated) return null
    // The old 12-stock market cannot be safely continued under the 30-stock universe.
    migrated.run = null
    migrated.life.care = migrated.life.care ?? { food: 38, wear: 38, home: 38, move: 38 }
    try {
      storage.setItem?.(PROFILE_STORAGE_KEY, JSON.stringify(migrated))
      storage.removeItem?.(LEGACY_STORE_KEY)
      storage.removeItem?.(LEGACY_ACTIVE_USER_KEY)
    } catch {
      // Even if cleanup fails, the game can keep the loaded save in memory.
    }
    return migrated
  } catch {
    return null
  }
}

export function persistProfile(storage: WriteStorage | null | undefined, profile: AccountData): boolean {
  if (!storage) return false
  try {
    storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}

export interface SettlementResult {
  account: AccountData
  finishedRun: RunState
  payoutFen: number
  historyItem: RunHistoryItem
}

export interface BankResult {
  account: AccountData
  payoutFen: number
}

/** 收手：only realized, unclaimed net profit moves from available cash into the life wallet. */
export function bankRunProfit(account: AccountData): BankResult {
  if (!account.run) return { account, payoutFen: 0 }
  const payoutFen = cashOutAvailable(account.run)
  if (payoutFen <= 0) return { account, payoutFen: 0 }
  const run: RunState = {
    ...account.run,
    cashFen: account.run.cashFen - payoutFen,
    cashedOutFen: account.run.cashedOutFen + payoutFen,
  }
  const life: LifeState = {
    ...account.life,
    walletFen: account.life.walletFen + payoutFen,
    lifetimeWithdrawnFen: account.life.lifetimeWithdrawnFen + payoutFen,
  }
  return {
    account: { ...account, run, life, lastSavedAt: Date.now() },
    payoutFen,
  }
}

export function buildHistoryItem(run: RunState): RunHistoryItem {
  const finalEquityFen = run.cashFen + run.cashedOutFen
  const totalReturnPct = run.initialCapitalFen > 0 ? ((finalEquityFen - run.initialCapitalFen) / run.initialCapitalFen) * 100 : 0
  const grade = gradeForReturn(totalReturnPct).grade
  return {
    id: run.id,
    mode: run.mode,
    totalDays: run.totalDays,
    daysPlayed: run.dayIndex,
    riskStyle: run.riskStyle,
    seedLabel: run.seedLabel,
    finishedAt: run.finishedAt ?? Date.now(),
    finishReason: run.finishReason ?? 'restart',
    initialCapitalFen: run.initialCapitalFen,
    finalEquityFen,
    totalReturnPct,
    realizedPnlFen: run.realizedPnlFen,
    cashedOutFen: run.cashedOutFen,
    feesFen: run.totalFeesFen,
    grade,
  }
}

/** Lock in a finished run: liquidate, move eligible profit to the life wallet, archive it, and clear the active run. */
export function finalizeRun(account: AccountData, fallbackReason: FinishReason = 'voluntary'): SettlementResult | null {
  const current = account.run
  if (!current) return null
  const reason = current.phase === 'finished' ? current.finishReason ?? fallbackReason : fallbackReason
  const finished = finishRun(current, reason)
  const payoutFen = Math.max(0, Math.min(finished.cashFen, finished.realizedPnlFen - finished.cashedOutFen))
  const settledRun: RunState = {
    ...finished,
    cashFen: finished.cashFen - payoutFen,
    cashedOutFen: finished.cashedOutFen + payoutFen,
  }
  const alreadyRecorded = account.history.some((item) => item.id === settledRun.id)
  const historyItem = buildHistoryItem(settledRun)
  const history = alreadyRecorded
    ? account.history.map((item) => (item.id === historyItem.id ? historyItem : item))
    : [historyItem, ...account.history].slice(0, MAX_HISTORY)
  const life: LifeState = {
    ...account.life,
    walletFen: account.life.walletFen + payoutFen,
    lifetimeWithdrawnFen: account.life.lifetimeWithdrawnFen + payoutFen,
    gamesPlayed: alreadyRecorded ? account.life.gamesPlayed : account.life.gamesPlayed + 1,
  }
  return {
    account: { ...account, run: null, life, history, lastSavedAt: Date.now() },
    finishedRun: settledRun,
    payoutFen,
    historyItem,
  }
}

/**
 * Apply the morning life routine exactly once per day: pay today's living costs (wallet first, then trading cash),
 * update care, add research points earned from the room and habits, and sometimes turn a small opportunity
 * (high care / a bit of fortune) into a free research card. This is intentionally called from the account layer
 * after the market engine generated the morning brief.
 */
export function applyMorningLife(account: AccountData, run: RunState): { account: AccountData; run: RunState } {
  const life = account.life
  const bonuses = lifeBonuses(life)
  const rawCostFen = rawDailyCostFen(life)
  const costFen = dailyCostFen(life)
  const fromWalletFen = Math.min(life.walletFen, costFen)
  const fromCashFen = Math.min(run.cashFen, Math.max(0, costFen - fromWalletFen))
  const paidFen = fromWalletFen + fromCashFen
  const fullyPaid = paidFen >= costFen

  const care = fullyPaid ? nextCare(life) : Object.fromEntries(
    Object.entries(life.care).map(([key, value]) => [key, Math.max(0, value - 2)]),
  ) as LifeState['care']
  const updatedLife: LifeState = {
    ...life,
    walletFen: life.walletFen - fromWalletFen,
    care,
  }

  let nextRun: RunState = {
    ...run,
    cashFen: run.cashFen - fromCashFen,
    researchPoints: run.researchPoints + (fullyPaid ? bonuses.researchPoints : 0),
    morning: { ...run.morning, researchUsed: [...run.morning.researchUsed] },
  }

  const notes: string[] = []
  if (costFen > 0) {
    const discount = rawCostFen - costFen
    notes.push(`生活开销 ¥${(costFen / 100).toFixed(costFen % 100 === 0 ? 0 : 2)}${discount > 0 ? `（省 ¥${(discount / 100).toFixed(discount % 100 === 0 ? 0 : 2)}）` : ''}`)
  }
  if (fullyPaid && bonuses.researchPoints > 0) notes.push(`研究点 +${bonuses.researchPoints}`)
  if (fullyPaid && bonuses.allCareWell) {
    nextRun = { ...nextRun, researchPoints: nextRun.researchPoints + 1 }
    notes.push('四件日常都顾到了：研究点 +1')
  }

  if (fullyPaid && bonuses.luckChancePct > 0) {
    const luckRoll = rngFor(run.seed, run.dayIndex, 'life-luck')()
    if (luckRoll < bonuses.luckChancePct / 100) {
      let revealed = false
      for (const item of nextRun.morning.news) {
        const key = `${item.id}:original`
        if (item.cards.some((card) => card.id === 'original') && !nextRun.morning.researchUsed.includes(key)) {
          nextRun = { ...nextRun, morning: { ...nextRun.morning, researchUsed: [...nextRun.morning.researchUsed, key] } }
          revealed = true
          break
        }
      }
      if (revealed) notes.push('顺手翻到一条重点：省下 1 点研究点')
    }
  }
  if (!fullyPaid) notes.push('今天的生活费没凑齐，状态有所下滑')
  nextRun = { ...nextRun, lifeNote: notes.join(' · ') }

  updatedLife.lastBill = {
    runId: run.id,
    dayIndex: run.dayIndex,
    rawCostFen,
    paidFen,
    fromWalletFen,
    fromCashFen,
    careAfter: care,
    note: fullyPaid ? '四件日常已结清' : '现金不足，待补',
  }

  return {
    account: { ...account, life: updatedLife, run: nextRun, lastSavedAt: Date.now() },
    run: nextRun,
  }
}

/** Move from a closed day to the next morning, adding that morning's living costs and room benefits. */
export function advanceRunDay(account: AccountData): AccountData {
  const current = account.run
  if (!current || current.phase !== 'closed') return account
  const tomorrow = advanceToNextMorning(current)
  return applyMorningLife(account, tomorrow).account
}

/** Starting a new run settles any previous run first, then charges the first morning's living costs. */
export function startNewRun(account: AccountData, options: NewRunOptions): AccountData {
  let base = account
  if (account.run) {
    const reason: FinishReason = account.run.phase === 'finished' ? account.run.finishReason ?? 'restart' : 'restart'
    const settled = finalizeRun(account, reason)
    if (settled) base = settled.account
  }
  const run = createRun(options)
  return applyMorningLife(base, run).account
}
