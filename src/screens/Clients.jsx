import { useMemo, useState } from 'react'
import {
  PAYMENT_METHODS,
  clientStatus,
  fmtDate,
  fmtMoney,
  todayISO,
} from '../lib/store.js'
import {
  Chips,
  DangerButton,
  EmptyState,
  Field,
  GhostButton,
  MoneyInput,
  PrimaryButton,
  Segmented,
  Sheet,
  TallyMarks,
  TextInput,
  inputCls,
} from '../components/ui.jsx'

/* ── Etiqueta de estado ────────────────────────────────────────── */
function StatusBadge({ client }) {
  const s = clientStatus(client)
  const styles = {
    ok: 'text-muted',
    porVencer: 'text-brass-soft',
    vencida: 'text-pole-red',
    agotado: 'text-pole-red',
  }
  return <span className={`text-xs font-semibold ${styles[s.kind]}`}>{s.label}</span>
}

/* ── Formulario crear / editar cliente ─────────────────────────── */
export function ClientFormSheet({ open, onClose, onSave, client }) {
  const editing = Boolean(client)
  const [name, setName] = useState(client?.name || '')
  const [phone, setPhone] = useState(client?.phone || '')
  const [planType, setPlanType] = useState(client?.planType || 'package')
  const [cutsTotal, setCutsTotal] = useState(client?.cutsTotal || 4)
  const [price, setPrice] = useState(client?.price || 0)

  const valid = name.trim() && price > 0 && (planType === 'unlimited' || cutsTotal > 0)

  const submit = () => {
    onSave({
      name: name.trim(),
      phone: phone.trim(),
      planType,
      cutsTotal: planType === 'package' ? Number(cutsTotal) : null,
      price,
    })
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={editing ? 'Editar cliente' : 'Nuevo cliente'}>
      <Field label="Nombre">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del cliente" autoFocus />
      </Field>
      <Field label="Teléfono (opcional)">
        <TextInput value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="300 000 0000" inputMode="tel" />
      </Field>
      <Field label="Tipo de plan">
        <Segmented
          value={planType}
          onChange={setPlanType}
          options={[
            { value: 'package', label: 'Por cortes' },
            { value: 'unlimited', label: 'Ilimitado' },
          ]}
        />
      </Field>
      {planType === 'package' && (
        <Field label="Cortes del plan">
          <input
            type="number"
            min="1"
            max="31"
            className={inputCls}
            value={cutsTotal}
            onChange={(e) => setCutsTotal(e.target.value)}
          />
        </Field>
      )}
      <Field label="Precio de la mensualidad">
        <MoneyInput value={price} onChange={setPrice} />
      </Field>
      {!editing && (
        <p className="text-xs text-muted mb-4 leading-relaxed">
          Al crear el cliente se registra el primer pago de la mensualidad como
          ingreso de hoy, y el plan vence en un mes.
        </p>
      )}
      <PrimaryButton disabled={!valid} onClick={submit}>
        {editing ? 'Guardar cambios' : 'Crear cliente y cobrar'}
      </PrimaryButton>
    </Sheet>
  )
}

/* ── Registrar corte de un cliente con plan ────────────────────── */
function RegisterCutSheet({ open, onClose, client, onRegister }) {
  const [note, setNote] = useState('')
  if (!client) return null
  const s = clientStatus(client)
  const blocked = s.kind === 'agotado'
  return (
    <Sheet open={open} onClose={onClose} title="Registrar corte">
      <p className="text-cream font-bold text-lg mb-1">{client.name}</p>
      {client.planType === 'package' ? (
        <div className="mb-4">
          <TallyMarks total={client.cutsTotal} used={client.cutsUsed} />
          <p className="text-xs text-muted mt-1.5">
            {Math.max(client.cutsTotal - client.cutsUsed, 0)} restantes de {client.cutsTotal}
          </p>
        </div>
      ) : (
        <p className="text-xs text-muted mb-4">Plan ilimitado · {clientStatus(client).label}</p>
      )}
      {s.kind === 'vencida' && (
        <p className="text-sm text-pole-red font-semibold mb-4">
          Ojo: la mensualidad está vencida. Puedes registrar el corte igual, o renovar primero.
        </p>
      )}
      {blocked ? (
        <p className="text-sm text-pole-red font-semibold mb-4">
          Este cliente ya usó todos sus cortes. Renueva la mensualidad para seguir descontando.
        </p>
      ) : (
        <>
          <Field label="Observación (opcional)">
            <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Barba incluida, cejas..." />
          </Field>
          <PrimaryButton
            onClick={() => {
              onRegister(client.id, note.trim())
              setNote('')
              onClose()
            }}
          >
            ✂ Descontar corte de hoy
          </PrimaryButton>
        </>
      )}
    </Sheet>
  )
}

/* ── Renovar mensualidad ───────────────────────────────────────── */
function RenewSheet({ open, onClose, client, onRenew }) {
  const [method, setMethod] = useState('Efectivo')
  const [price, setPrice] = useState(client?.price || 0)
  const [addCuts, setAddCuts] = useState(client?.renewCuts ?? client?.cutsTotal ?? 4)
  if (!client) return null

  const isPackage = client.planType === 'package'
  const remaining = isPackage ? Math.max(client.cutsTotal - client.cutsUsed, 0) : 0
  const adding = Math.max(parseInt(addCuts, 10) || 0, 0)

  return (
    <Sheet open={open} onClose={onClose} title="Renovar mensualidad">
      <p className="text-cream font-bold text-lg mb-4">{client.name}</p>
      <Field label="Valor cobrado">
        <MoneyInput value={price} onChange={setPrice} />
      </Field>
      {isPackage && (
        <Field label="Cortes que agregas">
          <input
            type="number"
            min="1"
            max="31"
            className={inputCls}
            value={addCuts}
            onChange={(e) => setAddCuts(e.target.value)}
          />
        </Field>
      )}
      <Field label="Método de pago">
        <Chips options={PAYMENT_METHODS} value={method} onChange={setMethod} />
      </Field>
      {isPackage ? (
        <p className="text-xs text-muted mb-4 leading-relaxed">
          {remaining > 0 ? (
            <>
              Tiene <span className="text-cream font-bold">{remaining} pendiente{remaining === 1 ? '' : 's'}</span>{' '}
              que no se pierden: quedará con{' '}
              <span className="text-brass font-bold">{remaining + adding} cortes</span>.
            </>
          ) : (
            <>Quedará con <span className="text-brass font-bold">{adding} cortes</span>.</>
          )}{' '}
          El vencimiento pasa a un mes desde hoy y el pago se suma al balance.
        </p>
      ) : (
        <p className="text-xs text-muted mb-4 leading-relaxed">
          El vencimiento pasa a un mes desde hoy y el pago se suma al balance
          como ingreso.
        </p>
      )}
      <PrimaryButton
        disabled={!price || (isPackage && adding < 1)}
        onClick={() => {
          onRenew(client.id, { price, method, addCuts: adding })
          onClose()
        }}
      >
        Cobrar {fmtMoney(price)} y renovar
      </PrimaryButton>
    </Sheet>
  )
}

/* ── Corte de cliente ocasional (sin plan) ─────────────────────── */
export function OccasionalCutSheet({ open, onClose, onSave }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState(0)
  const [method, setMethod] = useState('Efectivo')
  return (
    <Sheet open={open} onClose={onClose} title="Corte ocasional">
      <Field label="Cliente (opcional)">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre" />
      </Field>
      <Field label="Precio del corte">
        <MoneyInput value={price} onChange={setPrice} />
      </Field>
      <Field label="Método de pago">
        <Chips options={PAYMENT_METHODS} value={method} onChange={setMethod} />
      </Field>
      <PrimaryButton
        disabled={!price}
        onClick={() => {
          onSave({ name: name.trim(), price, method })
          setName('')
          setPrice(0)
          onClose()
        }}
      >
        Cobrar {fmtMoney(price)}
      </PrimaryButton>
    </Sheet>
  )
}

/* ── Detalle de un cliente ─────────────────────────────────────── */
export function ClientDetail({ client, actions, onBack }) {
  const [sheet, setSheet] = useState(null) // 'cut' | 'renew' | 'edit'
  const s = clientStatus(client)
  const history = [...client.history].sort((a, b) => (a.date < b.date ? 1 : -1))

  return (
    <section className="space-y-4">
      <button onClick={onBack} className="text-muted text-sm font-bold">
        ← Clientes
      </button>

      <div className="rounded-2xl bg-surface border border-line p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="display text-2xl text-cream">{client.name}</h2>
            {client.phone && <p className="text-sm text-muted mt-0.5">{client.phone}</p>}
          </div>
          <button onClick={() => setSheet('edit')} className="text-brass text-sm font-bold shrink-0">
            Editar
          </button>
        </div>

        <div className="mt-4">
          {client.planType === 'package' ? (
            <>
              <TallyMarks total={client.cutsTotal} used={client.cutsUsed} size={24} />
              <p className="text-sm text-muted mt-2">
                <span className="text-cream font-bold">
                  {Math.max(client.cutsTotal - client.cutsUsed, 0)} restantes
                </span>{' '}
                de {client.cutsTotal} cortes · {fmtMoney(client.price)}/mes
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">
              <span className="text-cream font-bold">Plan ilimitado</span> · {fmtMoney(client.price)}/mes
            </p>
          )}
          <p className="mt-1"><StatusBadge client={client} /></p>
        </div>

        <div className="mt-5 space-y-2.5">
          <PrimaryButton onClick={() => setSheet('cut')}>✂ Registrar corte</PrimaryButton>
          <GhostButton onClick={() => setSheet('renew')}>Renovar mensualidad</GhostButton>
        </div>
      </div>

      <div className="rounded-2xl bg-surface border border-line p-5">
        <h3 className="text-xs font-bold text-muted uppercase tracking-wide mb-3">
          Historial de cortes
        </h3>
        {history.length === 0 ? (
          <p className="text-sm text-muted">Todavía no hay cortes registrados.</p>
        ) : (
          <ul className="space-y-2.5">
            {history.map((h) => (
              <li key={h.id} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-cream">✔ {fmtDate(h.date)}</span>
                <span className="text-muted text-right">{h.note}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <DangerButton
        label="Eliminar cliente"
        onConfirm={() => {
          actions.deleteClient(client.id)
          onBack()
        }}
      />

      <RegisterCutSheet
        open={sheet === 'cut'}
        onClose={() => setSheet(null)}
        client={client}
        onRegister={actions.registerCut}
      />
      <RenewSheet
        open={sheet === 'renew'}
        onClose={() => setSheet(null)}
        client={client}
        onRenew={actions.renewMembership}
      />
      {sheet === 'edit' && (
        <ClientFormSheet
          open
          onClose={() => setSheet(null)}
          client={client}
          onSave={(fields) => actions.updateClient(client.id, fields)}
        />
      )}
    </section>
  )
}

/* ── Lista de clientes ─────────────────────────────────────────── */
export default function ClientsScreen({ data, actions, onOpenClient }) {
  const [query, setQuery] = useState('')
  const [sheet, setSheet] = useState(null) // 'new' | 'occasional'

  const clients = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? data.clients.filter((c) => c.name.toLowerCase().includes(q))
      : data.clients
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'))
  }, [data.clients, query])

  return (
    <section className="space-y-4">
      <div className="flex gap-2.5">
        <PrimaryButton className="!py-3" onClick={() => setSheet('new')}>
          + Cliente con plan
        </PrimaryButton>
        <GhostButton className="!py-3" onClick={() => setSheet('occasional')}>
          ✂ Ocasional
        </GhostButton>
      </div>

      {data.clients.length > 3 && (
        <TextInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar cliente..."
          type="search"
        />
      )}

      {data.clients.length === 0 ? (
        <EmptyState
          icon="💈"
          title="Aún no hay clientes"
          text="Crea el primer cliente con plan, o registra un corte ocasional que va directo al balance."
        />
      ) : clients.length === 0 ? (
        <p className="text-sm text-muted text-center py-4">Ningún cliente coincide con "{query}".</p>
      ) : (
        <ul className="space-y-2.5">
          {clients.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => onOpenClient(c.id)}
                className="w-full text-left rounded-2xl bg-surface border border-line p-4 active:opacity-80"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-cream">{c.name}</p>
                  <StatusBadge client={c} />
                </div>
                <div className="mt-2">
                  {c.planType === 'package' ? (
                    <TallyMarks total={c.cutsTotal} used={c.cutsUsed} size={14} />
                  ) : (
                    <span className="text-xs font-semibold text-pole-blue">Ilimitado</span>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {sheet === 'new' && (
        <ClientFormSheet open onClose={() => setSheet(null)} onSave={actions.addClient} />
      )}
      <OccasionalCutSheet
        open={sheet === 'occasional'}
        onClose={() => setSheet(null)}
        onSave={actions.addOccasionalCut}
      />
    </section>
  )
}
