import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  applyMorningLife,
  bankRunProfit,
  finalizeRun,
  loadProfile,
  makeFreshProfile,
  persistProfile,
  startNewRun,
  validateName,
} from './game/account'
import { setAutoPlay } from './game/engine'
import { formatMoney } from './game/universe'
import type { AccountData, NewRunOptions, RunHistoryItem, RunState } from './game/types'
import { HomeScreen } from './components/HomeScreen'
import { LifeScreen } from './components/LifeScreen'
import { NewRunScreen } from './components/NewRunScreen'
import { RulesModal } from './components/RulesModal'
import { SettlementScreen } from './components/SettlementScreen'
import { TradingScreen } from './components/TradingScreen'
import { WelcomeScreen } from './components/WelcomeScreen'
import { Icon, Modal, Toast, type ToastMessage } from './components/ui'

type AppView = 'home' | 'trading' | 'new' | 'life' | 'settled'

interface SettlementData {
  run: RunState
  historyItem: RunHistoryItem
  payoutFen: number
}

function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function RenameDialog({ current, onClose, onSave }: { current: string; onClose: () => void; onSave: (name: string) => string | null }) {
  const [name, setName] = useState(current)
  const [error, setError] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const message = onSave(name)
    if (message) setError(message)
  }

  return (
    <Modal open onClose={onClose} title="改名" eyebrow="账户" icon="user" size="sm">
      <form className="v3-rename-form" onSubmit={submit}>
        <label htmlFor="v3-rename-input">新名字</label>
        <input
          id="v3-rename-input"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError('')
          }}
          maxLength={16}
          autoFocus
          autoComplete="off"
        />
        {error && <p className="v3-form-error" role="alert">{error}</p>}
        <button type="submit" className="v3-solid-btn">保存</button>
      </form>
    </Modal>
  )
}

export default function App() {
  const storageRef = useRef<Storage | null>(browserStorage())
  const initial = useRef<AccountData | null>(loadProfile(storageRef.current))
  const [account, setAccount] = useState<AccountData | null>(initial.current)
  const accountRef = useRef<AccountData | null>(initial.current)
  const [view, setView] = useState<AppView>('home')
  const [storageWarning, setStorageWarning] = useState(Boolean(initial.current) && !storageRef.current)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [settlement, setSettlement] = useState<SettlementData | null>(null)
  const toastSeq = useRef(0)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])

  const notify = useCallback((kind: ToastMessage['kind'], text: string) => {
    toastSeq.current += 1
    setToast({ id: toastSeq.current, kind, text })
  }, [])

  const commitAccount = useCallback((next: AccountData): boolean => {
    const stamped: AccountData = { ...next, lastSavedAt: Date.now() }
    accountRef.current = stamped
    setAccount(stamped)
    const stored = persistProfile(storageRef.current, stamped)
    if (!stored) setStorageWarning(true)
    return true
  }, [])

  const handleEnter = useCallback((rawName: string): string | null => {
    const error = validateName(rawName)
    if (error) return error
    const fresh = makeFreshProfile(rawName)
    const stored = persistProfile(storageRef.current, fresh)
    accountRef.current = fresh
    setAccount(fresh)
    setStorageWarning(!stored)
    setView('home')
    return null
  }, [])

  const pauseLeavingTrading = useCallback(() => {
    const current = accountRef.current
    if (current?.run && current.run.autoPlay && current.run.phase === 'trading') {
      commitAccount({ ...current, run: setAutoPlay(current.run, false) })
    }
  }, [commitAccount])

  const goHome = useCallback(() => {
    pauseLeavingTrading()
    setRenameOpen(false)
    setView('home')
  }, [pauseLeavingTrading])

  const goLife = useCallback(() => {
    pauseLeavingTrading()
    setView('life')
  }, [pauseLeavingTrading])

  const handleUpdateRun = useCallback((nextRun: RunState) => {
    const current = accountRef.current
    if (!current) return
    if (current.run && nextRun.id === current.run.id && nextRun.dayIndex > current.run.dayIndex && nextRun.phase === 'morning') {
      const applied = applyMorningLife(current, nextRun)
      commitAccount(applied.account)
      if (applied.run.lifeNote) notify('info', applied.run.lifeNote)
      return
    }
    commitAccount({ ...current, run: nextRun })
  }, [commitAccount, notify])

  const handleStart = useCallback((options: NewRunOptions): string | null => {
    const current = accountRef.current
    if (!current) return '没有找到本地账户。'
    try {
      const hadRun = Boolean(current.run)
      const next = startNewRun(current, options)
      commitAccount(next)
      setSettlement(null)
      setView('trading')
      if (hadRun) notify('info', '旧局已结清，新局开张。')
      return null
    } catch (error) {
      return error instanceof Error ? error.message : '这一局没能开起来，换个设置再试试。'
    }
  }, [commitAccount, notify])

  const handleCashOut = useCallback(() => {
    const current = accountRef.current
    if (!current?.run) return
    const result = bankRunProfit(current)
    if (result.payoutFen <= 0) {
      notify('info', '当前没有可收手的净盈利。')
      return
    }
    commitAccount(result.account)
    notify('success', `已收手 ${formatMoney(result.payoutFen)} → 生活钱包`)
  }, [commitAccount, notify])

  const handleFinish = useCallback(() => {
    const current = accountRef.current
    if (!current?.run) return
    const result = finalizeRun(current, 'voluntary')
    if (!result) return
    commitAccount(result.account)
    setSettlement({ run: result.finishedRun, historyItem: result.historyItem, payoutFen: result.payoutFen })
    setRulesOpen(false)
    setRenameOpen(false)
    setView('settled')
    if (result.payoutFen > 0) notify('success', `本局收盘，${formatMoney(result.payoutFen)} 已转入生活钱包。`)
  }, [commitAccount, notify])

  const handleRestart = useCallback(() => {
    const current = accountRef.current
    if (!current) return
    if (current.run) {
      const reason = current.run.phase === 'finished' ? current.run.finishReason ?? 'restart' : 'restart'
      const result = finalizeRun(current, reason)
      if (result) {
        commitAccount(result.account)
        if (result.payoutFen > 0) notify('info', `旧局已结清，${formatMoney(result.payoutFen)} 已转入生活钱包。`)
      }
    }
    setSettlement(null)
    setView('new')
  }, [commitAccount, notify])

  const handleRename = useCallback((rawName: string): string | null => {
    const current = accountRef.current
    if (!current) return '没有找到本地账户。'
    const error = validateName(rawName)
    if (error) return error
    commitAccount({ ...current, name: rawName.trim() })
    setRenameOpen(false)
    return null
  }, [commitAccount])

  if (!account) {
    return (
      <div className="app-v3">
        <WelcomeScreen onEnter={handleEnter} storageWarning={storageWarning} />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    )
  }

  const hasRun = Boolean(account.run)
  const page: AppView = (view === 'trading' && !hasRun) || (view === 'settled' && !settlement) ? 'home' : view

  return (
    <div className={`app-v3 view-${page}`}>
      {page === 'home' && (
        <>
          <header className="v3-sitebar">
            <button type="button" className="v3-wordmark-btn" onClick={goHome}>
              <span className="v3-roundel"><Icon name="chart" size={19} /></span>
              <span>红绿之间</span>
            </button>
            <span className="v3-sitebar-tag">虚拟 A 股 · 单机存档</span>
          </header>
          <HomeScreen
            account={account}
            onContinue={() => setView('trading')}
            onStartNew={() => setView('new')}
            onGoLife={goLife}
            onOpenRules={() => setRulesOpen(true)}
            onRename={() => setRenameOpen(true)}
          />
        </>
      )}

      {page === 'trading' && account.run && (
        <TradingScreen
          run={account.run}
          walletFen={account.life.walletFen}
          onUpdateRun={handleUpdateRun}
          onCashOut={handleCashOut}
          onOpenRules={() => setRulesOpen(true)}
          onGoHome={goHome}
          onGoLife={goLife}
          onRestart={handleRestart}
          onFinish={handleFinish}
        />
      )}

      {page === 'new' && (
        <NewRunScreen onBack={goHome} onStart={handleStart} />
      )}

      {page === 'life' && (
        <LifeScreen
          account={account}
          onBack={goHome}
          onGoTrade={account.run ? () => setView('trading') : undefined}
          onUpdateAccount={commitAccount}
        />
      )}

      {page === 'settled' && settlement && (
        <SettlementScreen
          run={settlement.run}
          historyItem={settlement.historyItem}
          payoutFen={settlement.payoutFen}
          onBackHome={goHome}
          onNewRun={() => setView('new')}
          onGoLife={goLife}
        />
      )}

      {renameOpen && (
        <RenameDialog current={account.name} onClose={() => setRenameOpen(false)} onSave={handleRename} />
      )}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
