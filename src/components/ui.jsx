import { useEffect, useState } from 'react'
import { parseMoney } from '../lib/store.js'

/* ── Franja del poste de barbero ───────────────────────────────── */
export function PoleStripe() {
  return (
    <div
      aria-hidden="true"
      className="h-1 w-full"
      style={{
        background:
          'repeating-linear-gradient(-45deg, var(--color-pole-red) 0 10px, var(--color-cream) 10px 20px, var(--color-pole-blue) 20px 30px, var(--color-cream) 30px 40px)',
      }}
    />
  )
}

/* ── Marcas de conteo: cortes de un plan ───────────────────────── */
export function TallyMarks({ total, used, size = 18 }) {
  const marks = []
  for (let i = 0; i < total; i++) {
    marks.push(
      <span
        key={i}
        aria-hidden="true"
        className="inline-block w-[3px] rounded-full"
        style={{
          height: size + 'px',
          transform: 'rotate(8deg)',
          background: i < used ? 'var(--color-line)' : 'var(--color-brass)',
          marginRight: (i + 1) % 5 === 0 ? '10px' : '4px',
        }}
      />,
    )
  }
  return (
    <span
      className="inline-flex items-end"
      role="img"
      aria-label={`${Math.max(total - used, 0)} de ${total} cortes disponibles`}
    >
      {marks}
    </span>
  )
}

/* ── Sheet: panel que sube desde abajo (formularios) ───────────── */
export function Sheet({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        aria-label="Cerrar"
        onClick={onClose}
        className="absolute inset-0 bg-black/60"
      />
      <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-surface border-t border-line p-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" aria-hidden="true" />
        <div className="flex items-center justify-between mb-4">
          <h2 className="display text-xl text-cream">{title}</h2>
          <button
            onClick={onClose}
            className="text-muted text-sm font-semibold px-2 py-1"
          >
            Cerrar
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/* ── Campos de formulario ──────────────────────────────────────── */
export function Field({ label, children }) {
  return (
    <label className="block mb-4">
      <span className="block text-xs font-bold text-muted mb-1.5 uppercase tracking-wide">
        {label}
      </span>
      {children}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl bg-surface-2 border border-line px-4 py-3 text-cream placeholder:text-muted/60 text-base'

export function TextInput(props) {
  return <input {...props} className={inputCls + ' ' + (props.className || '')} />
}

/* Input de dinero: guarda número, muestra con puntos de miles */
export function MoneyInput({ value, onChange, placeholder = '0' }) {
  const display = value ? value.toLocaleString('es-CO') : ''
  return (
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">$</span>
      <input
        inputMode="numeric"
        className={inputCls + ' pl-8'}
        value={display}
        placeholder={placeholder}
        onChange={(e) => onChange(parseMoney(e.target.value))}
      />
    </div>
  )
}

/* Selector segmentado (2-3 opciones) */
export function Segmented({ options, value, onChange }) {
  return (
    <div className="flex rounded-xl bg-surface-2 border border-line p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-lg py-2 text-sm font-bold transition-colors ${
            value === o.value ? 'bg-brass text-ink' : 'text-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* Selector de chips (métodos de pago, categorías) */
export function Chips({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold border transition-colors ${
            value === o
              ? 'bg-brass text-ink border-brass'
              : 'bg-surface-2 text-muted border-line'
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  )
}

/* Botón principal */
export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`w-full rounded-xl bg-brass text-ink font-extrabold py-3.5 text-base active:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  )
}

export function GhostButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`w-full rounded-xl border border-line text-cream font-bold py-3 text-sm active:opacity-70 ${className}`}
    >
      {children}
    </button>
  )
}

/* Estado vacío */
export function EmptyState({ icon, title, text }) {
  return (
    <div className="rounded-2xl border border-dashed border-line p-8 text-center">
      <div className="text-3xl mb-2" aria-hidden="true">{icon}</div>
      <p className="font-bold text-cream">{title}</p>
      <p className="text-sm text-muted mt-1 leading-relaxed">{text}</p>
    </div>
  )
}

/* Confirmación simple en dos toques (evita borrados accidentales) */
export function DangerButton({ label, confirmLabel = '¿Seguro? Toca de nuevo', onConfirm }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <button
      type="button"
      onClick={() => {
        if (armed) {
          setArmed(false)
          onConfirm()
        } else setArmed(true)
      }}
      className={`w-full rounded-xl py-3 text-sm font-bold border transition-colors ${
        armed
          ? 'bg-pole-red text-cream border-pole-red'
          : 'border-pole-red/50 text-pole-red'
      }`}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}
