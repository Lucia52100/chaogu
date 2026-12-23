import { cashOutAvailable, createRun, finishRun } from './engine'
import { INITIAL_LIFE, gradeForReturn } from './life'
import type { AccountData, FinishReason, NewRunOptions, RunHistoryItem, RunState } from './types'

export const STORE_STORAGE_KEY = 'honglv-zhijian:store:v1'
export const ACTIVE_USER_KEY = 'honglv-zhijian:active-user:v1'
export const PBKDF2_ITERATIONS = 180_000
const MAX_HISTORY = 60
const USERNAME_PATTERN = /^[\u4e00-\u9fa5A-Za-z0-9_]{2,16}$/

export interface StoredAccount {
  username: string
  saltHex: string
  passwordHashHex: string
  iterations: number
  createdAt: number
  account: AccountData
}

export interface StoreData {
  version: 1
  accounts: StoredAccount[]
}

export function emptyStore(): StoreData {
  return { version: 1, accounts: [] }
}

export function validateUsername(username: string): string | null {
  const trimmed = username.trim()
  if (!trimmed) return '先起个名字吧。'
  if (!USERNAME_PATTERN.test(trimmed)) return '用户名要 2–16 位，可以用中文、字母、数字和下划线。'
  return null
}

export function validatePassword(password: string): string | null {
  if (password.length < 6) return '密码至少 6 位，给自己的小账户上把锁。'
  if (password.length > 72) return '密码最长 72 位，太长容易把自己也绕晕。'
  return null
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2))
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function randomSaltHex(): string {
  const bytes = new Uint8Array(16)
  globalThis.crypto.getRandomValues(bytes)
  return bytesToHex(bytes)
}

export async function hashPassword(password: string, saltHex: string, iterations: number): Promise<string> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('当前浏览器不支持本地密码加密，请换一个现代浏览器。')
  const keyMaterial = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: hexToBytes(saltHex), iterations },
    keyMaterial,
    256,
  )
  return bytesToHex(new Uint8Array(bits))
}

export function makeFreshAccount(username: string): AccountData {
  const now = Date.now()
  return {
    version: 1,
    username,
    createdAt: now,
    life: { ...INITIAL_LIFE, itemsOwned: [] },
    run: null,
    history: [],
    lastSavedAt: now,
  }
}

export async function createAccount(
  store: StoreData,
  rawUsername: string,
  password: string,
): Promise<{ store: StoreData; account?: AccountData; error?: string }> {
  const username = rawUsername.trim()
  const nameError = validateUsername(username)
  if (nameError) return { store, error: nameError }
  const passwordError = validatePassword(password)
  if (passwordError) return { store, error: passwordError }
  const key = username.toLowerCase()
  if (store.accounts.some((entry) => entry.username.toLowerCase() === key)) {
    return { store, error: '这个名字已经有人用啦，换一个试试。' }
  }
  const saltHex = randomSaltHex()
  const passwordHashHex = await hashPassword(password, saltHex, PBKDF2_ITERATIONS)
  const account = makeFreshAccount(username)
  const entry: StoredAccount = {
    username,
    saltHex,
    passwordHashHex,
    iterations: PBKDF2_ITERATIONS,
    createdAt: account.createdAt,
    account,
  }
  return { store: { ...store, accounts: [...store.accounts, entry] }, account }
}

export function findAccount(store: StoreData, username: string): StoredAccount | undefined {
  const key = username.trim().toLowerCase()
  return store.accounts.find((entry) => entry.username.toLowerCase() === key)
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function verifyAccount(
  store: StoreData,
  rawUsername: string,
  password: string,
): Promise<AccountData | null> {
  const entry = findAccount(store, rawUsername)
  if (!entry) {
    // Do some work even for unknown names, so "user not found" is less obvious from timing alone.
    try {
      await hashPassword(password, '00000000000000000000000000000000', PBKDF2_ITERATIONS)
    } catch {
      // ignore
    }
    return null
  }
  try {
    const hash = await hashPassword(password, entry.saltHex, entry.iterations)
    return constantTimeEqualHex(hash, entry.passwordHashHex) ? entry.account : null
  } catch {
    return null
  }
}

export function accountKey(username: string): string {
  return username.trim().toLowerCase()
}

/** Replace the stored copy of an account (or insert it if missing). */
export function writeAccount(store: StoreData, account: AccountData): StoreData {
  const key = accountKey(account.username)
  const index = store.accounts.findIndex((entry) => entry.username.toLowerCase() === key)
  if (index === -1) return store
  const nextAccounts = [...store.accounts]
  nextAccounts[index] = { ...nextAccounts[index], account: { ...account, lastSavedAt: Date.now() } }
  return { ...store, accounts: nextAccounts }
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

/**
 * 收手：sweep only already-realized, unclaimed net profit that is sitting in available cash.
 * The money leaves the trading account's free cash and enters the life wallet; positions and orders stay untouched.
 */
export function bankRunProfit(account: AccountData): BankResult {
  if (!account.run) return { account, payoutFen: 0 }
  const payoutFen = cashOutAvailable(account.run)
  if (payoutFen <= 0) return { account, payoutFen: 0 }
  const run: RunState = {
    ...account.run,
    cashFen: account.run.cashFen - payoutFen,
    cashedOutFen: account.run.cashedOutFen + payoutFen,
  }
  const life = {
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
  // After finalizeRun() has swept the remaining eligible profit, cash + cashedOut is the run's total final wealth.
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

/**
 * Lock in a finished run: liquidate if needed, transfer all available realized profit to the life wallet,
 * append it to the account history, and clear the active run slot.
 */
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
  const life = {
    ...account.life,
    walletFen: account.life.walletFen + payoutFen,
    lifetimeWithdrawnFen: account.life.lifetimeWithdrawnFen + payoutFen,
    gamesPlayed: alreadyRecorded ? account.life.gamesPlayed : account.life.gamesPlayed + 1,
  }
  const nextAccount: AccountData = {
    ...account,
    run: null,
    life,
    history,
    lastSavedAt: Date.now(),
  }
  return { account: nextAccount, finishedRun: settledRun, payoutFen, historyItem }
}

/** Starting a new run settles any previous run first (banking its available realized profit). */
export function startNewRun(account: AccountData, options: NewRunOptions): AccountData {
  let base = account
  if (account.run) {
    const reason: FinishReason = account.run.phase === 'finished' ? account.run.finishReason ?? 'restart' : 'restart'
    const settled = finalizeRun(account, reason)
    if (settled) base = settled.account
  }
  const run = createRun(options)
  return { ...base, run, lastSavedAt: Date.now() }
}

export function loadStore(storage: Pick<Storage, 'getItem'> | null | undefined): StoreData {
  if (!storage) return emptyStore()
  try {
    const raw = storage.getItem(STORE_STORAGE_KEY)
    if (!raw) return emptyStore()
    const parsed = JSON.parse(raw) as Partial<StoreData>
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.accounts)) return emptyStore()
    const accounts = parsed.accounts.filter(
      (entry): entry is StoredAccount =>
        Boolean(
          entry &&
            typeof entry.username === 'string' &&
            typeof entry.saltHex === 'string' &&
            typeof entry.passwordHashHex === 'string' &&
            typeof entry.iterations === 'number' &&
            entry.account &&
            typeof entry.account === 'object',
        ),
    )
    return { version: 1, accounts }
  } catch {
    return emptyStore()
  }
}

export function persistStore(storage: Pick<Storage, 'setItem'> | null | undefined, store: StoreData): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORE_STORAGE_KEY, JSON.stringify(store))
    return true
  } catch {
    return false
  }
}

export function persistActiveUser(storage: Pick<Storage, 'setItem' | 'removeItem'> | null | undefined, username: string | null): void {
  if (!storage) return
  try {
    if (username) storage.setItem(ACTIVE_USER_KEY, username)
    else storage.removeItem(ACTIVE_USER_KEY)
  } catch {
    // Storage can be unavailable in private mode; the in-memory session still works.
  }
}

export function readActiveUser(storage: Pick<Storage, 'getItem'> | null | undefined): string | null {
  if (!storage) return null
  try {
    return storage.getItem(ACTIVE_USER_KEY)
  } catch {
    return null
  }
}
