import { useMemo, useState } from 'react'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  fmtDateLong,
  fmtMoney,
  summarize,
  thisMonth,
  todayISO,
} from '../lib/store.js'
import {
  Chips,
  EmptyState,
  Field,
  GhostButton,
  MoneyInput,
  PrimaryButton,
  Sheet,
  TextInput,
} from '../components/ui.jsx'

/* ── Tarjeta de resumen ────────────────────────────────────────── */
function SummaryCard({ title, s }) {
  return (
    <div className="rounded-2xl bg-surface border border-line p-4 flex-1">
      <p className="text-xs font-bold text-muted uppercase tracking-wide">{title}</p>
      <p className={`display text-2xl mt-1 ${s.profit >= 0 ? 'text-green' : 'text-pole-red'}`}>
        {fmtMoney(s.profit)}
      </p>
      <div className="mt-2 space-y-0.5 text-xs">
        <p className="text-muted">↑ <span className="text-green font-semibold">{fmtMoney(s.income)}</span> ingresos</p>
        <p className="text-muted">↓ <span className="text-pole-red font-semibold">{fmtMoney(s.expense)}</span> gastos</p>
      </div>
    </div>
  )
}

/* ── Formulario de ingreso (venta / otro) ──────────────────────── */
function IncomeSheet({ open, onClose, onSave }) {
  const [category, setCategory] = useState('Venta')
  const [amount, setAmount] = useState(0)
  const [method, setMethod] = useState('Efectivo')
  const [note, setNote] = useState('')
  return (
    <Sheet open={open} onClose={onClose} title="Nuevo ingreso">
      <Field label="Tipo">
        <Chips options={INCOME_CATEGORIES} value={category} onChange={setCategory} />
      </Field>
      <Field label="Valor">
        <MoneyInput value={amount} onChange={setAmount} />
      </Field>
      <Field label="Método de pago">
        <Chips options={PAYMENT_METHODS} value={method} onChange={setMethod} />
      </Field>
      <Field label="Detalle (opcional)">
        <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cera, gel, bebida..." />
      </Field>
      <PrimaryButton
        disabled={!amount}
        onClick={() => {
          onSave({ category, amount, method, note: note.trim() })
          setAmount(0)
          setNote('')
          onClose()
        }}
      >
        Guardar ingreso
      </PrimaryButton>
    </Sheet>
  )
}

/* ── Formulario de gasto ───────────────────────────────────────── */
function ExpenseSheet({ open, onClose, onSave }) {
  const [category, setCategory] = useState('Insumos')
  const [amount, setAmount] = useState(0)
  const [note, setNote] = useState('')
  return (
    <Sheet open={open} onClose={onClose} title="Nuevo gasto">
      <Field label="Categoría">
        <Chips options={EXPENSE_CATEGORIES} value={category} onChange={setCategory} />
      </Field>
      <Field label="Valor">
        <MoneyInput value={amount} onChange={setAmount} />
      </Field>
      <Field label="Detalle (opcional)">
        <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Navajas, arriendo julio..." />
      </Field>
      <PrimaryButton
        disabled={!amount}
        onClick={() => {
          onSave({ category, amount, note: note.trim() })
          setAmount(0)
          setNote('')
          onClose()
        }}
      >
        Guardar gasto
      </PrimaryButton>
    </Sheet>
  )
}

/* ── Fila de movimiento ────────────────────────────────────────── */
function TxRow({ t, onDelete }) {
  const income = t.type === 'income'
  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-cream truncate">
          {t.category}
          {t.note ? <span className="text-muted font-normal"> · {t.note}</span> : null}
        </p>
        {t.method && <p className="text-xs text-muted">{t.method}</p>}
      </div>
      <p className={`text-sm font-bold shrink-0 ${income ? 'text-green' : 'text-pole-red'}`}>
        {income ? '+' : '−'} {fmtMoney(t.amount)}
      </p>
      <button
        aria-label="Eliminar movimiento"
        onClick={() => onDelete(t.id)}
        className="text-muted/60 text-lg leading-none px-1 shrink-0"
      >
        ×
      </button>
    </li>
  )
}

/* ── Pantalla de balance ───────────────────────────────────────── */
export default function BalanceScreen({ data, actions }) {
  const [sheet, setSheet] = useState(null) // 'income' | 'expense'
  const today = todayISO()
  const month = thisMonth()

  const sToday = summarize(data.transactions, (t) => t.date === today)
  const sMonth = summarize(data.transactions, (t) => t.date.startsWith(month))

  const grouped = useMemo(() => {
    const byDate = new Map()
    const sorted = [...data.transactions].sort((a, b) =>
      a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1,
    )
    for (const t of sorted) {
      if (!byDate.has(t.date)) byDate.set(t.date, [])
      byDate.get(t.date).push(t)
    }
    return [...byDate.entries()]
  }, [data.transactions])

  return (
    <section className="space-y-4">
      <div className="flex gap-2.5">
        <SummaryCard title="Hoy" s={sToday} />
        <SummaryCard title="Este mes" s={sMonth} />
      </div>

      <div className="flex gap-2.5">
        <PrimaryButton className="!py-3" onClick={() => setSheet('income')}>
          + Ingreso
        </PrimaryButton>
        <GhostButton className="!py-3 !border-pole-red/50 !text-pole-red" onClick={() => setSheet('expense')}>
          − Gasto
        </GhostButton>
      </div>

      {data.transactions.length === 0 ? (
        <EmptyState
          icon="🧾"
          title="Sin movimientos todavía"
          text="Los cortes ocasionales, las mensualidades cobradas y los gastos que registres van a aparecer acá."
        />
      ) : (
        grouped.map(([date, txs]) => (
          <div key={date} className="rounded-2xl bg-surface border border-line px-4 py-3">
            <p className="text-xs font-bold text-muted uppercase tracking-wide capitalize">
              {date === today ? 'Hoy' : fmtDateLong(date)}
            </p>
            <ul className="divide-y divide-line/60 mt-1">
              {txs.map((t) => (
                <TxRow key={t.id} t={t} onDelete={actions.deleteTransaction} />
              ))}
            </ul>
          </div>
        ))
      )}

      <IncomeSheet open={sheet === 'income'} onClose={() => setSheet(null)} onSave={actions.addIncome} />
      <ExpenseSheet open={sheet === 'expense'} onClose={() => setSheet(null)} onSave={actions.addExpense} />
    </section>
  )
}
