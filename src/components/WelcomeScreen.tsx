import { useState, type FormEvent } from 'react'
import { Icon } from './ui'

interface WelcomeScreenProps {
  onEnter: (name: string) => string | null
  storageWarning?: boolean
}

export function WelcomeScreen({ onEnter, storageWarning }: WelcomeScreenProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const message = onEnter(name)
    setError(message ?? '')
  }

  return (
    <main className="v3-welcome">
      <section className="v3-welcome-visual" aria-label="房间照片">
        <figure className="v3-welcome-shot shot-a">
          <img src="./images/life/rest-3.jpg" alt="" />
        </figure>
        <figure className="v3-welcome-shot shot-b">
          <img src="./images/life/hobby-3.jpg" alt="" />
        </figure>
        <figure className="v3-welcome-shot shot-c">
          <img src="./images/life/green-1.jpg" alt="" />
        </figure>
        <div className="v3-welcome-stamp" aria-hidden="true">
          <span>红绿</span>
          <span>之间</span>
        </div>
        <p className="v3-welcome-disclaimer">虚拟公司 · 虚拟行情 · 不构成投资建议</p>
      </section>

      <section className="v3-welcome-form">
        <div className="v3-welcome-wordmark">
          <span className="v3-roundel"><Icon name="chart" size={20} /></span>
          <span>红绿之间</span>
        </div>

        <form onSubmit={submit} noValidate>
          <label htmlFor="v3-name">给账户起个名字</label>
          <div className="v3-name-row">
            <input
              id="v3-name"
              name="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (error) setError('')
              }}
              placeholder="2–16 位中文、字母、数字"
              autoComplete="off"
              maxLength={16}
              autoFocus
            />
            <button type="submit" className="v3-enter-btn">
              开张 <Icon name="arrowRight" size={18} />
            </button>
          </div>
          {error && <p className="v3-form-error" role="alert">{error}</p>}
        </form>

        <div className="v3-welcome-meta">
          <span><Icon name="shield" size={15} /> 存档只在这台设备的浏览器里</span>
          {storageWarning && <strong>当前浏览器无法写入存档，请关闭无痕模式后再试。</strong>}
        </div>
      </section>
    </main>
  )
}
