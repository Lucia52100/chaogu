import { useEffect, useId, useRef, type ReactNode } from 'react'

export type IconName =
  | 'leaf'
  | 'chart'
  | 'wallet'
  | 'home'
  | 'shop'
  | 'book'
  | 'refresh'
  | 'logout'
  | 'clock'
  | 'play'
  | 'pause'
  | 'step'
  | 'info'
  | 'shield'
  | 'sparkles'
  | 'gift'
  | 'bag'
  | 'check'
  | 'x'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'lock'
  | 'user'
  | 'arrowUp'
  | 'arrowDown'
  | 'arrowRight'
  | 'heart'
  | 'sun'
  | 'star'
  | 'trophy'
  | 'receipt'
  | 'alert'
  | 'plus'
  | 'minus'
  | 'compass'
  | 'homeHeart'
  | 'bell'

interface IconProps {
  name: IconName
  size?: number
  strokeWidth?: number
  className?: string
}

export function Icon({ name, size = 18, strokeWidth = 1.8, className }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
  }
  switch (name) {
    case 'leaf':
      return (
        <svg {...common}>
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z" />
          <path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12" />
        </svg>
      )
    case 'chart':
      return (
        <svg {...common}>
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
        </svg>
      )
    case 'wallet':
      return (
        <svg {...common}>
          <path d="M20 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6" />
          <path d="M16 12h3v4h-3a2 2 0 0 1 0-4Z" />
        </svg>
      )
    case 'home':
      return (
        <svg {...common}>
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <path d="M9 22V12h6v10" />
        </svg>
      )
    case 'shop':
    case 'bag':
      return (
        <svg {...common}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      )
    case 'book':
      return (
        <svg {...common}>
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      )
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
          <path d="M3 21v-5h5" />
        </svg>
      )
    case 'logout':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      )
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 6v6l4 2" />
        </svg>
      )
    case 'play':
      return (
        <svg {...common}>
          <path d="m6 3 14 9-14 9z" />
        </svg>
      )
    case 'pause':
      return (
        <svg {...common}>
          <path d="M8 4v16" />
          <path d="M16 4v16" />
        </svg>
      )
    case 'step':
      return (
        <svg {...common}>
          <path d="m5 4 10 8-10 8z" />
          <path d="M19 5v14" />
        </svg>
      )
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...common}>
          <path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    case 'sparkles':
      return (
        <svg {...common}>
          <path d="m12 3-1.9 5.8L4 10.7l6.1 1.9L12 18.4l1.9-5.8 6.1-1.9-6.1-1.9Z" />
          <path d="M5 3v4" />
          <path d="M3 5h4" />
        </svg>
      )
    case 'gift':
      return (
        <svg {...common}>
          <rect x="3" y="8" width="18" height="4" rx="1" />
          <path d="M12 8v13" />
          <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
          <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
        </svg>
      )
    case 'check':
      return (
        <svg {...common}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      )
    case 'x':
      return (
        <svg {...common}>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      )
    case 'chevronRight':
      return (
        <svg {...common}>
          <path d="m9 18 6-6-6-6" />
        </svg>
      )
    case 'chevronLeft':
      return (
        <svg {...common}>
          <path d="m15 18-6-6 6-6" />
        </svg>
      )
    case 'chevronDown':
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      )
    case 'lock':
      return (
        <svg {...common}>
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      )
    case 'user':
      return (
        <svg {...common}>
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      )
    case 'arrowUp':
      return (
        <svg {...common}>
          <path d="M12 19V5" />
          <path d="m5 12 7-7 7 7" />
        </svg>
      )
    case 'arrowDown':
      return (
        <svg {...common}>
          <path d="M12 5v14" />
          <path d="m19 12-7 7-7-7" />
        </svg>
      )
    case 'arrowRight':
      return (
        <svg {...common}>
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      )
    case 'heart':
      return (
        <svg {...common}>
          <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5C2 10.8 3.5 12.5 5 14l7 7Z" />
        </svg>
      )
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      )
    case 'star':
      return (
        <svg {...common}>
          <path d="m12 2 3.1 6.3L22 9.3l-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1L12 2Z" />
        </svg>
      )
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.1.6 2 2 2 3.8" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      )
    case 'receipt':
      return (
        <svg {...common}>
          <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      )
    case 'alert':
      return (
        <svg {...common}>
          <path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
      )
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      )
    case 'minus':
      return (
        <svg {...common}>
          <path d="M5 12h14" />
        </svg>
      )
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="m16.2 7.8-2.1 6.4-6.4 2.1 2.1-6.4z" />
        </svg>
      )
    case 'homeHeart':
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
          <path d="M12 17.5s-3-1.8-3-4a1.8 1.8 0 0 1 3-1.3 1.8 1.8 0 0 1 3 1.3c0 2.2-3 4-3 4Z" />
        </svg>
      )
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      )
    default:
      return null
  }
}

interface ModalProps {
  open: boolean
  onClose: () => void
  eyebrow?: string
  title: string
  icon?: IconName
  size?: 'sm' | 'md' | 'lg'
  children: ReactNode
  footer?: ReactNode
  closeLabel?: string
  dismissable?: boolean
}

export function Modal({
  open,
  onClose,
  eyebrow,
  title,
  icon,
  size = 'md',
  children,
  footer,
  closeLabel = '关闭',
  dismissable = true,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dismissable) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => dialogRef.current?.focus(), 0)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previous?.focus?.()
    }
  }, [open, onClose, dismissable])
  if (!open) return null
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (dismissable && event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className={`modal-card modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <header className="modal-head">
          <div className="modal-title-wrap">
            {icon && (
              <span className="modal-icon">
                <Icon name={icon} size={22} />
              </span>
            )}
            <div>
              {eyebrow && <div className="eyebrow">{eyebrow}</div>}
              <h2>{title}</h2>
            </div>
          </div>
          {dismissable && (
            <button type="button" className="icon-btn" aria-label={closeLabel} onClick={onClose}>
              <Icon name="x" size={20} />
            </button>
          )}
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  )
}

interface SparklineProps {
  values: number[]
  up: boolean
  width?: number
  height?: number
  className?: string
}

export function Sparkline({ values, up, width = 96, height = 30, className }: SparklineProps) {
  const clean = values.filter((value) => Number.isFinite(value) && value > 0)
  const color = up ? 'var(--red)' : 'var(--green)'
  if (clean.length < 2) {
    return (
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={className} aria-hidden="true">
        <path d={`M2 ${height / 2}H${width - 2}`} stroke={color} strokeWidth="1.5" strokeDasharray="3 4" opacity="0.5" />
      </svg>
    )
  }
  const min = Math.min(...clean)
  const max = Math.max(...clean)
  const span = max - min || 1
  const points = clean
    .map((value, index) => {
      const x = 2 + (index / (clean.length - 1)) * (width - 4)
      const y = height - 3 - ((value - min) / span) * (height - 6)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={className} aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

interface PriceChartProps {
  path: number[]
  prevCloseFen: number
  currentIndex: number
  phase: 'morning' | 'trading' | 'closed' | 'finished'
  height?: number
}

export function PriceChart({ path, prevCloseFen, currentIndex, phase, height = 250 }: PriceChartProps) {
  const gradientId = useId().replace(/:/g, '')
  const hasPath = path.length >= 2
  const closedView = phase === 'closed' || phase === 'finished' || currentIndex >= 18
  const visibleEnd = closedView ? 18 : Math.max(0, Math.min(18, currentIndex))
  const visible = hasPath ? path.slice(0, visibleEnd + 1) : [prevCloseFen, prevCloseFen]
  const values = visible.length > 0 ? visible : [prevCloseFen]
  const last = values[values.length - 1]
  const up = last >= prevCloseFen
  const color = up ? '#d4574b' : '#2d8a74'
  const width = 660
  const padLeft = 22
  const padRight = 58
  const padTop = 24
  const padBottom = 34
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom
  const rawMin = Math.min(prevCloseFen, ...values)
  const rawMax = Math.max(prevCloseFen, ...values)
  const pad = Math.max(1, (rawMax - rawMin) * 0.1, prevCloseFen * 0.004)
  const min = rawMin - pad
  const max = rawMax + pad
  const span = max - min || 1
  const xFor = (index: number) => padLeft + (Math.min(index, 18) / 18) * plotW
  const yFor = (price: number) => padTop + (1 - (price - min) / span) * plotH
  const points = values.map((price, index) => [xFor(index), yFor(price)] as const)
  const linePath = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ')
  const areaPath = `${linePath} L${points[points.length - 1][0].toFixed(2)} ${padTop + plotH} L${points[0][0].toFixed(2)} ${padTop + plotH} Z`
  const yPrev = yFor(prevCloseFen)
  const lastPoint = points[points.length - 1]
  const gridPrices = [max, min + span * 0.66, min + span * 0.33, min]
  return (
    <svg
      className="price-chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="当日分时价格走势"
      style={{ width: '100%', height: 'auto' }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {gridPrices.map((price, index) => {
        const y = yFor(price)
        return (
          <g key={index}>
            <line x1={padLeft} x2={width - padRight} y1={y} y2={y} stroke="var(--line)" strokeWidth="1" strokeDasharray={index === 0 ? undefined : '3 6'} />
            <text x={width - padRight + 8} y={y + 4} className="chart-label" fill="var(--text-faint)">
              {price.toFixed(2)}
            </text>
          </g>
        )
      })}
      <line x1={padLeft} x2={width - padRight} y1={yPrev} y2={yPrev} stroke="var(--ochre)" strokeWidth="1.1" strokeDasharray="5 5" opacity="0.75" />
      <text x={padLeft + 4} y={yPrev - 5} className="chart-label" fill="var(--ochre-deep)">
        昨收 {prevCloseFen.toFixed(2)}
      </text>
      {hasPath && (
        <>
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path d={linePath} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={lastPoint[0]} cy={lastPoint[1]} r="8" fill={color} opacity="0.14" />
          <circle cx={lastPoint[0]} cy={lastPoint[1]} r="3.7" fill={color} stroke="var(--paper)" strokeWidth="2" />
          <line x1={lastPoint[0]} x2={lastPoint[0]} y1={padTop} y2={padTop + plotH} stroke={color} strokeWidth="1" strokeDasharray="2 5" opacity="0.28" />
        </>
      )}
      <text x={padLeft} y={height - 9} className="chart-axis-label">
        09:30
      </text>
      <text x={padLeft + plotW / 2} y={height - 9} textAnchor="middle" className="chart-axis-label">
        午间
      </text>
      <text x={width - padRight} y={height - 9} textAnchor="end" className="chart-axis-label">
        15:00
      </text>
    </svg>
  )
}

export interface ToastMessage {
  id: number
  kind: 'success' | 'error' | 'info'
  text: string
}

export function Toast({ toast, onClose }: { toast: ToastMessage | null; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(onClose, 5200)
    return () => window.clearTimeout(timer)
  }, [toast, onClose])
  if (!toast) return null
  return (
    <div className={`toast toast-${toast.kind}`} role="status" aria-live="polite">
      <span className="toast-dot" />
      <span>{toast.text}</span>
      <button type="button" className="toast-close" aria-label="关闭提示" onClick={onClose}>
        <Icon name="x" size={14} />
      </button>
    </div>
  )
}
