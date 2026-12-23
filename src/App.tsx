import { useCallback, useRef, useState } from 'react'
import { AuthScreen } from './components/AuthScreen'
import { HomeScreen } from './components/HomeScreen'
import { LifeScreen } from './components/LifeScreen'
import { NewRunScreen } from './components/NewRunScreen'
import { RulesModal } from './components/RulesModal'
import { SettlementScreen, type SettlementData } from './components/SettlementScreen'
import { TradingScreen } from './components/TradingScreen'
import { Icon, Modal, Toast, type IconName, type ToastMessage } from './components/ui'
import {
  accountKey,
  bankRunProfit,
  createAccount,
  finalizeRun,
  findAccount,
  loadStore,
  persistActiveUser,
  persistStore,
  readActiveUser,
  startNewRun,
  verifyAccount,
  writeAccount,
  type StoreData,
} from './game/account'
import { cashOutAvailable, setAutoPlay } from './game/engine'
import { buyLifeItem } from './game/life'
import type { AccountData, NewRunOptions } from './game/types'
import { formatMoney } from './game/universe'

type AppView = 'home' | 'trading' | 'new' | 'life' | 'settled'

function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function initialAccountFromStore(store: StoreData): AccountData | null {
  const activeUsername = readActiveUser(browserStorage())
  if (!activeUsername) return null
  return findAccount(store, activeUsername)?.account ?? null
}

interface AppHeaderProps {
  account: AccountData
  view: AppView
  onGoHome: () => void
  onGoLife: () => void
  onOpenRules: () => void
  onLogout: () => void
}

const NAV_ITEMS: { view: 'home' | 'life'; label: string; icon: IconName }[] = [
  { view: 'home', label: '小日子主页', icon: 'home' },
  { view: 'life', label: '生活小铺', icon: 'shop' },
]

function AppHeader({ account, view, onGoHome, onGoLife, onOpenRules, onLogout }: AppHeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button type="button" className="brand-lockup site-brand" onClick={onGoHome} aria-label="回到红绿之间主页">
          <span className="brand-mark">
            <Icon name="leaf" size={20} />
          </span>
          <div>
            <div className="brand-name">红绿之间</div>
            <div className="brand-sub">HONGLV · 小日子研究所</div>
          </div>
        </button>
        <nav className="site-nav" aria-label="主导航">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.view}
              type="button"
              className={`site-nav-item ${(view === item.view || (view === 'new' && item.view === 'home')) ? 'active' : ''}`}
              onClick={item.view === 'home' ? onGoHome : onGoLife}
            >
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
            </button>
          ))}
          <button type="button" className="site-nav-item" onClick={onOpenRules}>
            <Icon name="book" size={16} />
            <span>玩法说明</span>
          </button>
        </nav>
        <div className="site-account">
          <button type="button" className="site-wallet" onClick={onGoLife} aria-label="打开生活钱包">
            <Icon name="wallet" size={16} />
            <span>生活钱包</span>
            <strong>{formatMoney(account.life.walletFen)}</strong>
          </button>
          <span className="site-user" title="当前账号">
            <Icon name="user" size={15} />
            {account.username}
          </span>
          <button type="button" className="icon-btn site-logout" onClick={onLogout} aria-label="退出当前账号" title="退出当前账号">
            <Icon name="logout" size={17} />
          </button>
        </div>
      </div>
    </header>
  )
}

export default function App() {
  const [store, setStore] = useState<StoreData>(() => loadStore(browserStorage()))
  const [account, setAccount] = useState<AccountData | null>(() => {
    const initialStore = loadStore(browserStorage())
    return initialAccountFromStore(initialStore)
  })
  const [view, setView] = useState<AppView>('home')
  const [settlement, setSettlement] = useState<SettlementData | null>(null)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [homeCashOpen, setHomeCashOpen] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [storageWarning, setStorageWarning] = useState(false)

  const accountRef = useRef<AccountData | null>(account)
  const storeRef = useRef<StoreData>(store)
  const toastSeqRef = useRef(0)
  accountRef.current = account
  storeRef.current = store

  const notify = useCallback((kind: ToastMessage['kind'], text: string) => {
    toastSeqRef.current += 1
    setToast({ id: Date.now() + toastSeqRef.current, kind, text })
  }, [])

  const commitAccount = useCallback((next: AccountData): boolean => {
    const currentStore = storeRef.current
    const key = accountKey(next.username)
    const stamped: AccountData = { ...next, lastSavedAt: Date.now() }
    const nextStore = writeAccount(currentStore, stamped)
    const storedEntry = nextStore.accounts.find((entry) => accountKey(entry.username) === key)
    if (!storedEntry) return false
    storeRef.current = nextStore
    accountRef.current = storedEntry.account
    setStore(nextStore)
    setAccount(storedEntry.account)
    const persisted = persistStore(browserStorage(), nextStore)
    setStorageWarning(!persisted)
    return true
  }, [])

  const handleAuth = useCallback(async (mode: 'login' | 'register', username: string, password: string): Promise<string | null> => {
    const currentStore = storeRef.current
    if (mode === 'register') {
      const result = await createAccount(currentStore, username, password)
      if (result.error || !result.account) return result.error ?? '账号没有建成，请再试一次。'
      storeRef.current = result.store
      accountRef.current = result.account
      setStore(result.store)
      setAccount(result.account)
      const persisted = persistStore(browserStorage(), result.store)
      persistActiveUser(browserStorage(), result.account.username)
      setStorageWarning(!persisted)
      setSettlement(null)
      setView('home')
      return null
    }
    const verified = await verifyAccount(currentStore, username, password)
    if (!verified) return '用户名或密码不对，再想一想。'
    accountRef.current = verified
    setAccount(verified)
    persistActiveUser(browserStorage(), verified.username)
    setSettlement(null)
    setView('home')
    return null
  }, [])

  const handleLogout = useCallback(() => {
    persistActiveUser(browserStorage(), null)
    accountRef.current = null
    setAccount(null)
    setView('home')
    setSettlement(null)
    setRulesOpen(false)
    setHomeCashOpen(false)
    setToast(null)
  }, [])

  const pauseLeavingTrading = useCallback(() => {
    const current = accountRef.current
    if (current?.run && current.run.autoPlay && current.run.phase === 'trading') {
      commitAccount({ ...current, run: setAutoPlay(current.run, false) })
    }
  }, [commitAccount])

  const handleGoHome = useCallback(() => {
    pauseLeavingTrading()
    setHomeCashOpen(false)
    setView('home')
  }, [pauseLeavingTrading])

  const handleGoLife = useCallback(() => {
    pauseLeavingTrading()
    setHomeCashOpen(false)
    setView('life')
  }, [pauseLeavingTrading])

  const handleContinue = useCallback(() => {
    if (accountRef.current?.run) setView('trading')
  }, [])

  const handleStart = useCallback((options: NewRunOptions): string | null => {
    const current = accountRef.current
    if (!current) return '请先重新登录。'
    try {
      const hadActiveRun = Boolean(current.run)
      const nextAccount = startNewRun(current, options)
      if (!commitAccount(nextAccount)) return '账号存档遇到了一点问题，请刷新后再试。'
      setSettlement(null)
      setHomeCashOpen(false)
      setView('trading')
      if (hadActiveRun) notify('info', '旧的一局已按当前价结清并记入存折，可用净盈利也已转入生活钱包。')
      return null
    } catch (error) {
      return error instanceof Error ? error.message : '这一局没能开起来，换个设置再试试。'
    }
  }, [commitAccount, notify])

  const handleUpdateRun = useCallback((run: Parameters<typeof setAutoPlay>[0]) => {
    const current = accountRef.current
    if (!current) return
    commitAccount({ ...current, run })
  }, [commitAccount])

  const performCashOut = useCallback((): boolean => {
    const current = accountRef.current
    if (!current?.run) return false
    const result = bankRunProfit(current)
    if (result.payoutFen <= 0) {
      notify('info', '现在还没有可收手的盈利：只有已经卖出并扣除费用后的净盈利，而且它得正躺在可用现金里，才能转到生活钱包。')
      return false
    }
    if (!commitAccount(result.account)) {
      notify('error', '存档没有保存成功，这次收手先不算，请再试一次。')
      return false
    }
    notify('success', `收手完成：${formatMoney(result.payoutFen)} 已转入生活钱包。持仓和本局都还在，浮盈没卖出前不算数哦。`)
    return true
  }, [commitAccount, notify])

  const handleTradingCashOut = useCallback(() => {
    performCashOut()
  }, [performCashOut])

  const handleHomeCashOut = useCallback(() => {
    const succeeded = performCashOut()
    if (succeeded) setHomeCashOpen(false)
  }, [performCashOut])

  const handleFinish = useCallback(() => {
    const current = accountRef.current
    if (!current?.run) return
    const result = finalizeRun(current, 'voluntary')
    if (!result) return
    if (!commitAccount(result.account)) {
      notify('error', '存档没有保存成功，先别离开这一局，请再按一次结束。')
      return
    }
    setSettlement({ run: result.finishedRun, historyItem: result.historyItem, payoutFen: result.payoutFen })
    setHomeCashOpen(false)
    setView('settled')
    if (result.payoutFen > 0) {
      notify('success', `这一局已记入存折，最后可收手的 ${formatMoney(result.payoutFen)} 也替你放进生活钱包了。`)
    } else {
      notify('info', '这一局已记入存折。没有新增的可收手盈利，但经历已经留下。')
    }
  }, [commitAccount, notify])

  const handleRestart = useCallback(() => {
    const current = accountRef.current
    if (!current) return
    if (current.run) {
      const reason = current.run.phase === 'finished' ? current.run.finishReason ?? 'restart' : 'restart'
      const result = finalizeRun(current, reason)
      if (result) {
        if (commitAccount(result.account) && result.payoutFen > 0) {
          notify('info', `旧局已结清并记入存折，${formatMoney(result.payoutFen)} 已转入生活钱包。现在来开一局新的。`)
        }
      }
    }
    setSettlement(null)
    setView('new')
  }, [commitAccount, notify])

  const handleBuy = useCallback((itemId: string): string | null => {
    const current = accountRef.current
    if (!current) return '请先重新登录。'
    const result = buyLifeItem(current.life, itemId)
    if (!result.ok) return result.error ?? '这件小东西暂时没能带回家。'
    if (!commitAccount({ ...current, life: result.life })) return '账号存档遇到了一点问题，请刷新后再试。'
    return null
  }, [commitAccount])

  const handleOpenNew = useCallback(() => {
    pauseLeavingTrading()
    setSettlement(null)
    setView('new')
  }, [pauseLeavingTrading])

  const handleLifeContinueTrading = useCallback(() => {
    setView(accountRef.current?.run ? 'trading' : 'new')
  }, [])

  const hasAccounts = store.accounts.length > 0
  const homeAvailable = account?.run ? cashOutAvailable(account.run) : 0

  if (!account) {
    return (
      <>
        <AuthScreen onAuth={handleAuth} hasAccounts={hasAccounts} />
        {storageWarning && (
          <div className="storage-warning storage-warning-auth" role="alert">
            <Icon name="alert" size={16} />
            这个浏览器现在不允许本地存档，账号只在本次打开期间有效。检查一下隐私模式或站点存储设置。
          </div>
        )}
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    )
  }

  const effectiveView: AppView =
    view === 'trading' && !account.run
      ? 'home'
      : view === 'settled' && !settlement
        ? 'home'
        : view

  return (
    <div className={`app-shell app-view-${effectiveView}`}>
      {effectiveView !== 'trading' && (
        <AppHeader
          account={account}
          view={effectiveView}
          onGoHome={handleGoHome}
          onGoLife={handleGoLife}
          onOpenRules={() => setRulesOpen(true)}
          onLogout={handleLogout}
        />
      )}

      {storageWarning && (
        <div className="storage-warning" role="alert">
          <Icon name="alert" size={16} />
          本地存档失败：这次更改只保留在当前标签页里。请检查浏览器的站点存储设置，或退出隐私/无痕浏览后再试。
        </div>
      )}

      {effectiveView === 'trading' && account.run && (
        <TradingScreen
          key={account.run.id}
          run={account.run}
          walletFen={account.life.walletFen}
          onUpdateRun={handleUpdateRun}
          onCashOut={handleTradingCashOut}
          onOpenRules={() => setRulesOpen(true)}
          onGoHome={handleGoHome}
          onRestart={handleRestart}
          onFinish={handleFinish}
        />
      )}

      {effectiveView === 'new' && (
        <NewRunScreen account={account} onStart={handleStart} onBack={handleGoHome} />
      )}

      {effectiveView === 'life' && (
        <LifeScreen
          account={account}
          onBuy={handleBuy}
          onGoHome={handleGoHome}
          onContinueTrading={handleLifeContinueTrading}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}

      {effectiveView === 'settled' && settlement && (
        <SettlementScreen
          account={account}
          settlement={settlement}
          onGoHome={handleGoHome}
          onGoLife={handleGoLife}
          onNewRun={() => setView('new')}
        />
      )}

      {effectiveView === 'home' && (
        <HomeScreen
          account={account}
          onContinue={handleContinue}
          onStartNew={handleOpenNew}
          onRestart={handleOpenNew}
          onCashOut={() => setHomeCashOpen(true)}
          onGoLife={handleGoLife}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}

      <Modal
        open={homeCashOpen}
        onClose={() => setHomeCashOpen(false)}
        eyebrow="TAKE A LITTLE PROFIT HOME · 收手说明"
        title="把已经落袋的盈利，收进生活钱包"
        icon="wallet"
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setHomeCashOpen(false)}>
              先不收，继续放着
            </button>
            {homeAvailable > 0 ? (
              <button type="button" className="btn btn-primary" onClick={handleHomeCashOut}>
                <Icon name="wallet" size={16} /> 确认收手 {formatMoney(homeAvailable)}
              </button>
            ) : (
              <button type="button" className="btn btn-secondary" disabled>
                现在还没有可收手的净盈利
              </button>
            )}
          </>
        }
      >
        <div className="home-cashout-copy">
          <p>
            <strong>收手不是清仓，也不是结束这一局。</strong>它只会把“已经卖出并扣除费用后的净盈利”中，正躺在可用现金里的那一部分，转入你的生活钱包。
          </p>
          <div className="cash-formula">
            <span>可收手金额</span>
            <strong>= min（可用现金，累计已实现净盈利 − 已收手金额）</strong>
          </div>
          <div className="cashout-figures">
            <div>
              <span>现在可收手</span>
              <strong className={homeAvailable > 0 ? 'num-up' : ''}>{formatMoney(homeAvailable)}</strong>
            </div>
            <div>
              <span>生活钱包余额</span>
              <strong>{formatMoney(account.life.walletFen)}</strong>
            </div>
            <div>
              <span>本局累计已收手</span>
              <strong>{formatMoney(account.run?.cashedOutFen ?? 0)}</strong>
            </div>
          </div>
          <p className="cashout-small-note">
            浮盈要等卖出、扣费并且变成可用现金后才算数。持仓、挂单和交易账户里的其余资金都会原样保留；生活钱包里的钱只用来添置永久的小东西，不能再拿回去补仓。
          </p>
        </div>
      </Modal>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
