import { useMemo, useState } from 'react'
import {
  clientStatus,
  cutsOnDate,
  fmtMoney,
  needsAttention,
  summarize,
  todayISO,
} from '../lib/store.js'
import { PrimaryButton, Sheet, TallyMarks, TextInput } from '../components/ui.jsx'
import { OccasionalCutSheet } from './Clients.jsx'

/* ── Selector rápido: ¿a quién le hago el corte? ───────────────── */
function QuickCutSheet({ open, onClose, clients, onPick, onOccasional }) {
  const [query, setQuery] = useState('')
  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q ? clients.filter((c) => c.name.toLowerCase().includes(q)) : clients
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'es'))
  }, [clients, query])

  return (
    <Sheet open={open} onClose={onClose} title="¿Corte para quién?">
      <button
        onClick={() => {
          onClose()
          onOccasional()
        }}
        className="w-full text-left rounded-xl border border-line bg-surface-2 p-4 mb-3 active:opacity-80"
      >
        <p className="font-bold text-cream">✂ Cliente ocasional</p>
        <p className="text-xs text-muted mt-0.5">Sin plan · se cobra y va directo al balance</p>
      </button>

      {clients.length > 0 && (
        <>
          <p className="text-xs font-bold text-muted uppercase tracking-wide mb-2">Con plan</p>
          {clients.length > 3 && (
            <TextInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar..."
              type="search"
              className="mb-2"
            />
          )}
          <ul className="space-y-2">
            {list.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => {
                    onClose()
                    onPick(c.id)
                  }}
                  className="w-full text-left rounded-xl border border-line bg-surface-2 p-3.5 active:opacity-80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-cream">{c.name}</p>
                    {c.planType === 'package' ? (
                      <TallyMarks total={c.cutsTotal} used={c.cutsUsed} size={12} />
                    ) : (
                      <span className="text-xs font-semibold text-pole-blue">Ilimitado</span>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  )
}

/* ── Pantalla de inicio ────────────────────────────────────────── */
export default function HomeScreen({ data, onOpenClient, actions }) {
  const [sheet, setSheet] = useState(null) // 'quickcut' | 'occasional'
  const today = todayISO()
  const s = summarize(data.transactions, (t) => t.date === today)
  const cuts = cutsOnDate(data, today)
  const alerts = data.clients.filter(needsAttention)

  return (
    <section className="space-y-4">
      {/* Resumen del día */}
      <div className="rounded-2xl bg-surface border border-line p-5">
        <p className="text-xs font-bold text-muted uppercase tracking-wide">Hoy en la barbería</p>
        <p className="display text-4xl mt-1 text-brass">{fmtMoney(s.income)}</p>
        <p className="text-sm text-muted mt-1">
          {cuts === 0 ? 'Sin cortes todavía' : `${cuts} corte${cuts === 1 ? '' : 's'} registrado${cuts === 1 ? '' : 's'}`}
          {s.expense > 0 && ` · ${fmtMoney(s.expense)} en gastos`}
        </p>
      </div>

      {/* Acción principal del día a día */}
      <PrimaryButton onClick={() => setSheet('quickcut')} className="!py-4 !text-lg">
        ✂ Registrar un corte
      </PrimaryButton>

      {/* Alertas de mensualidades */}
      {alerts.length > 0 && (
        <div className="rounded-2xl bg-surface border border-line p-4">
          <p className="text-xs font-bold text-muted uppercase tracking-wide mb-2">
            Para cobrar
          </p>
          <ul className="space-y-2">
            {alerts.map((c) => {
              const st = clientStatus(c)
              return (
                <li key={c.id}>
                  <button
                    onClick={() => onOpenClient(c.id)}
                    className="w-full flex items-center justify-between gap-3 text-left rounded-xl bg-surface-2 border border-line px-3.5 py-3 active:opacity-80"
                  >
                    <span className="font-bold text-cream text-sm">{c.name}</span>
                    <span
                      className={`text-xs font-semibold ${
                        st.kind === 'porVencer' ? 'text-brass-soft' : 'text-pole-red'
                      }`}
                    >
                      {st.label}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <QuickCutSheet
        open={sheet === 'quickcut'}
        onClose={() => setSheet(null)}
        clients={data.clients}
        onPick={onOpenClient}
        onOccasional={() => setSheet('occasional')}
      />
      <OccasionalCutSheet
        open={sheet === 'occasional'}
        onClose={() => setSheet(null)}
        onSave={actions.addOccasionalCut}
      />
    </section>
  )
}
