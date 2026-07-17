import { useEffect, useMemo, useState } from 'react'
import {
  addMonths,
  loadData,
  saveData,
  todayISO,
  uid,
} from './lib/store.js'
import { PoleStripe } from './components/ui.jsx'
import HomeScreen from './screens/Home.jsx'
import ClientsScreen, { ClientDetail } from './screens/Clients.jsx'
import BalanceScreen from './screens/Balance.jsx'
import SettingsScreen from './screens/Settings.jsx'

const TABS = [
  { id: 'inicio', label: 'Inicio', icon: '⌂' },
  { id: 'clientes', label: 'Clientes', icon: '✂' },
  { id: 'balance', label: 'Balance', icon: '$' },
  { id: 'ajustes', label: 'Ajustes', icon: '⚙' },
]

export default function App() {
  const [data, setData] = useState(loadData)
  const [tab, setTab] = useState('inicio')
  const [openClientId, setOpenClientId] = useState(null)

  useEffect(() => saveData(data), [data])

  /* ── Acciones sobre los datos ──────────────────────────────── */
  const actions = useMemo(() => {
    const mutate = (fn) => setData((d) => fn(structuredClone(d)))

    return {
      /* Crea el cliente y registra el primer pago como ingreso */
      addClient(fields) {
        mutate((d) => {
          const today = todayISO()
          d.clients.push({
            id: uid(),
            name: fields.name,
            phone: fields.phone,
            planType: fields.planType,
            cutsTotal: fields.cutsTotal,
            cutsUsed: 0,
            renewCuts: fields.cutsTotal,
            price: fields.price,
            renewedAt: today,
            expiresAt: addMonths(today, 1),
            history: [],
            createdAt: Date.now(),
          })
          d.transactions.push({
            id: uid(),
            type: 'income',
            category: 'Mensualidad',
            note: fields.name,
            amount: fields.price,
            method: 'Efectivo',
            date: today,
            createdAt: Date.now(),
          })
          return d
        })
      },

      updateClient(id, fields) {
        mutate((d) => {
          const c = d.clients.find((x) => x.id === id)
          if (c) Object.assign(c, fields)
          return d
        })
      },

      deleteClient(id) {
        mutate((d) => {
          d.clients = d.clients.filter((x) => x.id !== id)
          return d
        })
      },

      /* Descuenta un corte del plan (queda en el historial con fecha) */
      registerCut(id, note) {
        mutate((d) => {
          const c = d.clients.find((x) => x.id === id)
          if (!c) return d
          c.cutsUsed += 1
          c.history.push({ id: uid(), date: todayISO(), note })
          return d
        })
      },

      /* Renueva: los cortes pendientes se conservan y se suman los nuevos */
      renewMembership(id, { price, method, addCuts }) {
        mutate((d) => {
          const c = d.clients.find((x) => x.id === id)
          if (!c) return d
          const today = todayISO()
          if (c.planType === 'package') {
            const remaining = Math.max(c.cutsTotal - c.cutsUsed, 0)
            const add = Math.max(Number(addCuts) || 0, 0)
            c.cutsTotal = remaining + add
            c.cutsUsed = 0
            c.renewCuts = add // recuerda cuántos suele agregar, para la próxima
          }
          c.renewedAt = today
          c.expiresAt = addMonths(today, 1)
          c.price = price
          d.transactions.push({
            id: uid(),
            type: 'income',
            category: 'Mensualidad',
            note: c.name,
            amount: price,
            method,
            date: today,
            createdAt: Date.now(),
          })
          return d
        })
      },

      /* Corte de cliente sin plan: ingreso directo */
      addOccasionalCut({ name, price, method }) {
        mutate((d) => {
          d.transactions.push({
            id: uid(),
            type: 'income',
            category: 'Corte',
            note: name,
            amount: price,
            method,
            date: todayISO(),
            createdAt: Date.now(),
          })
          return d
        })
      },

      addIncome({ category, amount, method, note }) {
        mutate((d) => {
          d.transactions.push({
            id: uid(),
            type: 'income',
            category,
            amount,
            method,
            note,
            date: todayISO(),
            createdAt: Date.now(),
          })
          return d
        })
      },

      addExpense({ category, amount, note }) {
        mutate((d) => {
          d.transactions.push({
            id: uid(),
            type: 'expense',
            category,
            amount,
            note,
            date: todayISO(),
            createdAt: Date.now(),
          })
          return d
        })
      },

      deleteTransaction(id) {
        mutate((d) => {
          d.transactions = d.transactions.filter((t) => t.id !== id)
          return d
        })
      },

      importData(parsed) {
        setData({ version: 1, clients: [], transactions: [], ...parsed })
      },

      resetAll() {
        setData({ version: 1, clients: [], transactions: [] })
      },
    }
  }, [])

  const openClient = (id) => {
    setOpenClientId(id)
    setTab('clientes')
  }

  const currentClient = data.clients.find((c) => c.id === openClientId)

  return (
    <div className="min-h-dvh bg-ink flex flex-col max-w-md mx-auto">
      <header className="sticky top-0 z-10 bg-ink/95 backdrop-blur">
        <PoleStripe />
        <div className="px-5 pt-4 pb-3">
          <h1 className="display text-2xl text-cream">
            Dream<span className="text-brass">Cuts</span>
          </h1>
        </div>
      </header>

      <main className="flex-1 px-5 pb-28 pt-2">
        {tab === 'inicio' && (
          <HomeScreen data={data} actions={actions} onOpenClient={openClient} />
        )}
        {tab === 'clientes' &&
          (currentClient ? (
            <ClientDetail
              client={currentClient}
              actions={actions}
              onBack={() => setOpenClientId(null)}
            />
          ) : (
            <ClientsScreen data={data} actions={actions} onOpenClient={setOpenClientId} />
          ))}
        {tab === 'balance' && <BalanceScreen data={data} actions={actions} />}
        {tab === 'ajustes' && <SettingsScreen data={data} actions={actions} />}
      </main>

      <nav className="fixed bottom-0 inset-x-0 max-w-md mx-auto bg-surface border-t border-line pb-[env(safe-area-inset-bottom)]">
        <ul className="flex">
          {TABS.map((t) => (
            <li key={t.id} className="flex-1">
              <button
                onClick={() => {
                  setTab(t.id)
                  if (t.id !== 'clientes') setOpenClientId(null)
                }}
                aria-current={tab === t.id ? 'page' : undefined}
                className={`w-full py-3 flex flex-col items-center gap-0.5 text-xs font-semibold transition-colors ${
                  tab === t.id ? 'text-brass' : 'text-muted'
                }`}
              >
                <span className="text-base leading-none" aria-hidden="true">{t.icon}</span>
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
