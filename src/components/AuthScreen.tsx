import { useState, type FormEvent } from 'react'
import { Icon } from './ui'

interface AuthScreenProps {
  onAuth: (mode: 'login' | 'register', username: string, password: string) => Promise<string | null>
  hasAccounts: boolean
}

export function AuthScreen({ onAuth, hasAccounts }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>(hasAccounts ? 'login' : 'register')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const switchMode = (next: 'login' | 'register') => {
    setMode(next)
    setError(null)
    setConfirm('')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (loading) return
    setError(null)
    if (mode === 'register' && password !== confirm) {
      setError('两次输入的密码不一样，再核对一下。')
      return
    }
    setLoading(true)
    try {
      const message = await onAuth(mode, username, password)
      if (message) setError(message)
    } catch {
      setError('刚才走神了一下，请再试一次。')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-grain" />
      <div className="auth-shell">
        <section className="auth-story">
          <div className="brand-lockup">
            <span className="brand-mark">
              <Icon name="leaf" size={22} />
            </span>
            <div>
              <div className="brand-name">红绿之间</div>
              <div className="brand-sub">HONGLV · 小日子研究所</div>
            </div>
          </div>

          <div className="auth-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              一款很讲规则的 A 股模拟游戏
            </div>
            <h1>
              把行情，
              <br />
              过成<span className="ink-accent">小日子</span>。
            </h1>
            <p className="auth-lead">
              早上读一则晨报，开盘在五档里认真挂一单，收盘把落袋的盈利收进生活钱包。买一束太阳花、煮一碗热汤面——在红绿之间，练习做一个有纪律，也有生活的人。
            </p>
          </div>

          <div className="auth-postcard" aria-hidden="true">
            <div className="postcard-top">
              <div>
                <div className="postcard-kicker">今日模拟行情 · 全部虚构</div>
                <div className="postcard-title">慢慢来，比较快。</div>
              </div>
              <span className="postcard-stamp">
                <Icon name="sun" size={22} />
              </span>
            </div>
            <svg viewBox="0 0 560 132" className="postcard-chart">
              <defs>
                <linearGradient id="authArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d5564c" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#d5564c" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 88H560M0 56H560M0 24H560" stroke="rgba(34,48,43,.12)" strokeDasharray="3 7" />
              <path d="M0 88 C54 92 72 84 104 76 S154 98 196 86 S242 54 286 62 S334 78 374 62 S430 38 468 46 S520 28 560 18 L560 132 L0 132 Z" fill="url(#authArea)" />
              <path d="M0 88 C54 92 72 84 104 76 S154 98 196 86 S242 54 286 62 S334 78 374 62 S430 38 468 46 S520 28 560 18" fill="none" stroke="#c94d43" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M0 90H560" stroke="#b78b42" strokeWidth="1" strokeDasharray="5 6" />
              <circle cx="560" cy="18" r="5" fill="#c94d43" stroke="#f7f1e5" strokeWidth="2" />
            </svg>
            <div className="postcard-notes">
              <span>☕ 热茶 ¥18</span>
              <span>🌻 太阳花 ¥22</span>
              <span>🍜 热汤面 ¥38</span>
              <span>🛋️ 松弛感 +1</span>
            </div>
          </div>

          <div className="auth-footnote">
            <span>
              <Icon name="shield" size={14} /> 有规则、有账本的模拟练习
            </span>
            <span>12 只虚构公司 · 约 10 分钟一局 · 可无限延长</span>
          </div>
        </section>

        <section className="auth-panel-wrap">
          <div className="auth-panel">
            <div className="auth-panel-head">
              <div className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'A FRESH START'}</div>
              <h2>{mode === 'login' ? '回到你的小日子' : '开一个小账户'}</h2>
              <p>{mode === 'login' ? '用本机账户登录，继续上一局的行情与生活。' : '不用手机号，不联网验证。给这个小账户起个名字就好。'}</p>
            </div>

            <div className="segmented auth-tabs" role="tablist" aria-label="账户入口">
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>
                登录
              </button>
              <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')}>
                注册新账户
              </button>
            </div>

            <form className="auth-form" onSubmit={submit} noValidate>
              <label className="field">
                <span className="field-label">用户名</span>
                <div className="input-with-icon">
                  <Icon name="user" size={17} />
                  <input
                    name="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="2–16 位中文、字母、数字或下划线"
                    autoComplete="username"
                    maxLength={16}
                    autoFocus
                  />
                </div>
              </label>
              <label className="field">
                <span className="field-label">密码</span>
                <div className="input-with-icon">
                  <Icon name="lock" size={17} />
                  <input
                    name="password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="至少 6 位，只有你自己知道"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    maxLength={72}
                  />
                </div>
              </label>
              {mode === 'register' && (
                <label className="field">
                  <span className="field-label">确认密码</span>
                  <div className="input-with-icon">
                    <Icon name="lock" size={17} />
                    <input
                      name="confirm-password"
                      type="password"
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      placeholder="再输一遍，确认没手滑"
                      autoComplete="new-password"
                      maxLength={72}
                    />
                  </div>
                </label>
              )}

              {error && (
                <div className="form-error" role="alert">
                  <Icon name="alert" size={16} />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
                {loading ? '正在打开小账本…' : mode === 'login' ? '回到我的小日子' : '开张，先存下第一笔认真'}
                {!loading && <Icon name="arrowRight" size={18} />}
              </button>
            </form>

            <div className="auth-local-note">
              <Icon name="info" size={15} />
              <p>
                <strong>账号数据只存在这台设备的浏览器里。</strong>
                我们不上传、不同步，也找不回密码；清除站点数据或换设备后，以前的存档不会跟过去。想换账号玩，可以随时退出再登录另一个。
              </p>
            </div>
          </div>
          <p className="auth-disclaimer">《红绿之间》中的公司、代码、行情、新闻、道具与生活品质均为虚构，仅用于规则学习与娱乐，不构成任何投资建议。</p>
        </section>
      </div>
    </main>
  )
}
