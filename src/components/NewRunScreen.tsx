import { useState, type FormEvent } from 'react'
import type { AccountData, NewRunOptions, RiskStyle, RunMode } from '../game/types'
import { cashOutAvailable, createRun, describeRiskStyle } from '../game/engine'
import { Icon, type IconName } from './ui'
import { riskLabel, runModeLabel } from './HomeScreen'

interface NewRunScreenProps {
  account: AccountData
  onStart: (options: NewRunOptions) => string | null
  onBack: () => void
}

const MODE_OPTIONS: { id: RunMode; icon: IconName; title: string; sub: string; text: string }[] = [
  {
    id: 'fixed',
    icon: 'clock',
    title: '有期赛季',
    sub: '打一场有终点的比赛',
    text: '自己设定交易日数量。最后一天收盘后自动结清持仓、生成战报，然后可以把盈利全数收进生活钱包。',
  },
  {
    id: 'infinite',
    icon: 'compass',
    title: '无限模式',
    sub: '没有终场哨',
    text: '一天接一天地过。想继续就继续，想休息就休息；随时可以重开一局，把这一局认真记进存折。',
  },
]

const RISK_OPTIONS: { id: RiskStyle; icon: string; title: string; sub: string }[] = [
  { id: 'calm', icon: '🍵', title: '温吞水', sub: '波动小一点' },
  { id: 'normal', icon: '🌤️', title: '正常营业', sub: '有热闹也有冷清' },
  { id: 'wild', icon: '🌊', title: '风大浪急', sub: '故事更夸张，涨跌停也更常见' },
]

const DAY_PRESETS = [10, 20, 60, 120]
const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function makeSeed() {
  let value = ''
  for (let i = 0; i < 6; i += 1) value += SEED_ALPHABET[Math.floor(Math.random() * SEED_ALPHABET.length)]
  return value
}

export function NewRunScreen({ account, onStart, onBack }: NewRunScreenProps) {
  const [mode, setMode] = useState<RunMode>('fixed')
  const [days, setDays] = useState('20')
  const [risk, setRisk] = useState<RiskStyle>('normal')
  const [seed, setSeed] = useState('')
  const [error, setError] = useState<string | null>(null)
  const active = account.run
  const available = active ? cashOutAvailable(active) : 0
  const parsedDays = Number(days)
  const daysValid = Number.isInteger(parsedDays) && parsedDays >= 1 && parsedDays <= 2000
  const seedLabel = seed.trim().toUpperCase() || '随机发一张'
  let previewLine = ''
  if (mode === 'fixed' && daysValid) {
    try {
      const preview = createRun({ mode: 'fixed', totalDays: parsedDays, riskStyle: risk, seedLabel: seed.trim() || 'PREVIEW' })
      previewLine = `第 1 天开盘前会有 ${preview.morning.news.length} 条晨报，今天是 ${new Date(preview.startedAt).toLocaleDateString('zh-CN')}`
    } catch {
      previewLine = ''
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (mode === 'fixed' && !daysValid) {
      setError('交易日要填 1–2000 之间的整数。想一直玩，可以选无限模式。')
      return
    }
    const options: NewRunOptions = {
      mode,
      totalDays: mode === 'fixed' ? parsedDays : null,
      riskStyle: risk,
      seedLabel: seed.trim() || undefined,
    }
    const message = onStart(options)
    if (message) setError(message)
  }

  return (
    <div className="page-stack newrun-page">
      <div className="page-heading">
        <div>
          <button type="button" className="back-link" onClick={onBack}>
            <Icon name="chevronLeft" size={16} /> 返回主页
          </button>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            SET UP A NEW RUN
          </div>
          <h1>把新一局，摆上桌。</h1>
          <p>选一个你舒服的节奏。规则不会因为你选温吞水就心软，但世界会安静一点。</p>
        </div>
        <div className="heading-stamp">全部虚构 · 认真练习</div>
      </div>

      <div className="newrun-layout">
        <form className="panel newrun-form" onSubmit={submit} noValidate>
          {active && (
            <div className="callout callout-ochre">
              <Icon name="refresh" size={18} />
              <p>
                当前还有一局进行中（第 {active.dayIndex} 天 · {runModeLabel(active)}）。开始新局前，旧局会按当前价结清持仓、撤销未成交委托并计入存折
                {available > 0 ? `，现在可收手的 ${(available / 100).toLocaleString('zh-CN')} 元也会一并转入生活钱包` : '；当前没有可收手的已实现盈利'}。
                已经买到手的小日子不会消失。
              </p>
            </div>
          )}

          <fieldset className="form-section">
            <legend>
              <span className="legend-num">01</span>
              这一局，想玩多长？
            </legend>
            <div className="choice-grid two">
              {MODE_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  className={`choice-card ${mode === option.id ? 'selected' : ''}`}
                  onClick={() => {
                    setMode(option.id)
                    setError(null)
                  }}
                  aria-pressed={mode === option.id}
                >
                  <span className="choice-icon">
                    <Icon name={option.icon} size={21} />
                  </span>
                  <span className="choice-title">{option.title}</span>
                  <span className="choice-sub">{option.sub}</span>
                  <span className="choice-text">{option.text}</span>
                  <span className="choice-radio" />
                </button>
              ))}
            </div>

            {mode === 'fixed' ? (
              <div className="days-control">
                <div className="days-input-row">
                  <label htmlFor="total-days" className="field-label">
                    交易日数量
                  </label>
                  <div className="days-input-wrap">
                    <button
                      type="button"
                      className="icon-btn icon-btn-bordered"
                      aria-label="减少一天"
                      onClick={() => setDays(String(Math.max(1, (daysValid ? parsedDays : 20) - 1)))}
                    >
                      <Icon name="minus" size={16} />
                    </button>
                    <input
                      id="total-days"
                      inputMode="numeric"
                      value={days}
                      onChange={(event) => {
                        setDays(event.target.value.replace(/[^\d]/g, ''))
                        setError(null)
                      }}
                      maxLength={4}
                      aria-invalid={!daysValid}
                    />
                    <span>天</span>
                    <button
                      type="button"
                      className="icon-btn icon-btn-bordered"
                      aria-label="增加一天"
                      onClick={() => setDays(String(Math.min(2000, (daysValid ? parsedDays : 20) + 1)))}
                    >
                      <Icon name="plus" size={16} />
                    </button>
                  </div>
                </div>
                <div className="preset-chips">
                  {DAY_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      className={`chip ${daysValid && parsedDays === preset ? 'active' : ''}`}
                      onClick={() => {
                        setDays(String(preset))
                        setError(null)
                      }}
                    >
                      {preset} 天
                    </button>
                  ))}
                  <span className="preset-hint">{!daysValid ? '可以填 1–2000 之间的整数' : presetHint(parsedDays)}</span>
                </div>
              </div>
            ) : (
              <div className="infinite-note">
                <span className="infinite-leaf">∞</span>
                <div>
                  <strong>没有“最后一天”。</strong>
                  <p>市场会每天生成新的晨报、价格与五档盘口。等你觉得这一局讲完了，在“重开一局”里结束，或者随时收手补充生活钱包。</p>
                </div>
              </div>
            )}
          </fieldset>

          <fieldset className="form-section">
            <legend>
              <span className="legend-num">02</span>
              市场今天什么脾气？
            </legend>
            <div className="choice-grid three risk-grid">
              {RISK_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  className={`choice-card compact ${risk === option.id ? 'selected' : ''}`}
                  onClick={() => setRisk(option.id)}
                  aria-pressed={risk === option.id}
                >
                  <span className="risk-emoji">{option.icon}</span>
                  <span className="choice-title">{option.title}</span>
                  <span className="choice-sub">{option.sub}</span>
                  <span className="choice-radio" />
                </button>
              ))}
            </div>
            <p className="risk-blurb">
              <Icon name="info" size={15} /> {describeRiskStyle(risk)}
            </p>
          </fieldset>

          <fieldset className="form-section">
            <legend>
              <span className="legend-num">03</span>
              给这局取个暗号（可选）
            </legend>
            <div className="seed-row">
              <div className="input-with-icon seed-input">
                <Icon name="sparkles" size={17} />
                <input
                  value={seed}
                  onChange={(event) => setSeed(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24))}
                  placeholder="留空就随机发一张，比如 YUNYUN"
                  aria-label="本局种子暗号"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => setSeed(makeSeed())}>
                摇一个种子
              </button>
            </div>
            <p className="field-hint">
              <Icon name="lock" size={13} /> 种子 + 模式 + 风险偏好，决定这一局每天晨报和基础行情。同样的组合会重演同样的市场；你的每次决策当然由你自己来。
            </p>
          </fieldset>

          {error && (
            <div className="form-error" role="alert">
              <Icon name="alert" size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="newrun-submit">
            <button type="button" className="btn btn-ghost" onClick={onBack}>
              {active ? '先不重开' : '回到主页'}
            </button>
            <button type="submit" className="btn btn-primary btn-lg">
              <Icon name="leaf" size={18} />
              开始营业，先看今日晨报
            </button>
          </div>
        </form>

        <aside className="newrun-aside">
          <div className="panel receipt-panel">
            <div className="receipt-head">
              <div>
                <div className="section-kicker">RUN RECEIPT</div>
                <h2>开局小票</h2>
              </div>
              <span className="receipt-icon">
                <Icon name="receipt" size={21} />
              </span>
            </div>
            <div className="receipt-lines">
              <div>
                <span>营业模式</span>
                <strong>{mode === 'fixed' ? `有期 · ${daysValid ? parsedDays : '?'} 天` : '无限模式'}</strong>
              </div>
              <div>
                <span>市场脾气</span>
                <strong>{riskLabel(risk)}</strong>
              </div>
              <div>
                <span>局内暗号</span>
                <strong>{seedLabel}</strong>
              </div>
              <div>
                <span>起始模拟资金</span>
                <strong>¥100,000.00</strong>
              </div>
              <div>
                <span>可交易公司</span>
                <strong>12 只 · 全部虚构</strong>
              </div>
            </div>
            <div className="receipt-dash" />
            <div className="receipt-total">
              <span>今天开始，不急着赢。</span>
              <strong>{previewLine || '先看懂，再下手。'}</strong>
            </div>
          </div>

          <div className="panel quick-rules-panel">
            <div className="section-kicker">THREE THINGS TO REMEMBER</div>
            <h3>开局前，记住这三件事</h3>
            <ol className="quick-rules">
              <li>
                <span>1</span>
                <p><strong>好公司 ≠ 今天的好价格。</strong>晨报里情绪很满的传闻，可能只是情绪。</p>
              </li>
              <li>
                <span>2</span>
                <p><strong>挂单不是许愿，是排队。</strong>没成交不收费，收盘会自动失效。</p>
              </li>
              <li>
                <span>3</span>
                <p><strong>只有落袋的净盈利能收手。</strong>浮盈是风景，收进生活钱包的才是小日子。</p>
              </li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  )
}

function presetHint(days: number): string {
  if (days <= 5) return '一杯茶的功夫，适合先认认规则。'
  if (days <= 20) return '大约两三段午休，够经历一次像样的起伏。'
  if (days <= 60) return '一个完整的小赛季，适合验证纪律。'
  return '长线陪跑局。别急，慢慢来。'
}
