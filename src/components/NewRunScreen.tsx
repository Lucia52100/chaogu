import { useState, type FormEvent } from 'react'
import type { NewRunOptions, RiskStyle, RunMode } from '../game/types'
import { Icon } from './ui'

interface NewRunScreenProps {
  onBack: () => void
  onStart: (options: NewRunOptions) => string | null
}

const MODES: { id: RunMode; name: string; note: string }[] = [
  { id: 'fixed', name: '有期', note: '到日子就收盘' },
  { id: 'infinite', name: '无限', note: '想停的时候再收手' },
]

const RISKS: { id: RiskStyle; name: string; note: string }[] = [
  { id: 'calm', name: '稳一点', note: '波幅小，消息平' },
  { id: 'normal', name: '常规', note: '有起有落' },
  { id: 'wild', name: '刺激点', note: '大起大落' },
]

const DURATIONS = [5, 10, 20, 60]

function randomSeed() {
  return `盘-${Date.now().toString(36).slice(-5)}`
}

export function NewRunScreen({ onBack, onStart }: NewRunScreenProps) {
  const [mode, setMode] = useState<RunMode>('fixed')
  const [totalDays, setTotalDays] = useState(20)
  const [riskStyle, setRiskStyle] = useState<RiskStyle>('normal')
  const [seedLabel, setSeedLabel] = useState('')
  const [error, setError] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (mode === 'fixed' && (!Number.isInteger(totalDays) || totalDays < 1 || totalDays > 2000)) {
      setError('交易日数量要在 1–2000 之间。')
      return
    }
    const message = onStart({
      mode,
      totalDays: mode === 'fixed' ? totalDays : null,
      riskStyle,
      seedLabel: seedLabel.trim() || undefined,
    })
    setError(message ?? '')
  }

  return (
    <main className="v3-new">
      <header className="v3-new-head">
        <button type="button" className="v3-text-btn" onClick={onBack}>
          <Icon name="chevronLeft" size={16} /> 返回
        </button>
        <span className="v3-kicker">新开一局</span>
      </header>

      <form className="v3-new-form" onSubmit={submit}>
        <section className="v3-new-block">
          <h1 className="v3-new-label">这局怎么结束</h1>
          <div className="v3-mode-grid">
            {MODES.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`v3-mode-card ${mode === item.id ? 'is-picked' : ''}`}
                onClick={() => setMode(item.id)}
                aria-pressed={mode === item.id}
              >
                <strong>{item.name}</strong>
                <span>{item.note}</span>
              </button>
            ))}
          </div>

          {mode === 'fixed' && (
            <div className="v3-days-row">
              <label htmlFor="v3-total-days">交易日</label>
              <div className="v3-duration-chips">
                {DURATIONS.map((days) => (
                  <button
                    type="button"
                    key={days}
                    className={totalDays === days ? 'is-picked' : ''}
                    onClick={() => setTotalDays(days)}
                  >
                    {days} 天
                  </button>
                ))}
                <input
                  id="v3-total-days"
                  type="number"
                  min={1}
                  max={2000}
                  value={totalDays}
                  onChange={(event) => setTotalDays(Number(event.target.value))}
                />
              </div>
            </div>
          )}
        </section>

        <section className="v3-new-block">
          <h2 className="v3-new-label">盘面脾气</h2>
          <div className="v3-risk-grid">
            {RISKS.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`v3-risk-card risk-${item.id} ${riskStyle === item.id ? 'is-picked' : ''}`}
                onClick={() => setRiskStyle(item.id)}
                aria-pressed={riskStyle === item.id}
              >
                <strong>{item.name}</strong>
                <span>{item.note}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="v3-new-block v3-new-seed">
          <label htmlFor="v3-seed">行情种子</label>
          <div className="v3-seed-row">
            <input
              id="v3-seed"
              value={seedLabel}
              onChange={(event) => setSeedLabel(event.target.value)}
              maxLength={24}
              placeholder="留空：每局随机"
              autoComplete="off"
            />
            <button type="button" className="v3-dice-btn" onClick={() => setSeedLabel(randomSeed())} aria-label="换一个随机种子">
              <Icon name="refresh" size={17} />
            </button>
          </div>
          {error && <p className="v3-form-error" role="alert">{error}</p>}
        </section>

        <div className="v3-new-foot">
          <span>初始资金 ¥100,000</span>
          <button type="submit" className="v3-solid-btn">
            开盘 <Icon name="arrowRight" size={18} />
          </button>
        </div>
      </form>
    </main>
  )
}
