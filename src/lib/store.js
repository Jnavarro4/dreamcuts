/* ── DreamCuts · capa de datos ─────────────────────────────────────
   Todo se guarda en localStorage bajo una sola llave versionada.
   El backup exporta/importa exactamente este mismo objeto. */

const KEY = 'dreamcuts:data:v1'

export const PAYMENT_METHODS = ['Efectivo', 'Nequi', 'Daviplata', 'Transferencia', 'Tarjeta']
export const EXPENSE_CATEGORIES = ['Arriendo', 'Insumos', 'Máquinas', 'Servicios', 'Personal', 'Otro']
export const INCOME_CATEGORIES = ['Corte', 'Venta', 'Otro'] // Mensualidad se crea sola al renovar

export const uid = () =>
  Math.random().toString(36).slice(2, 8) + Date.now().toString(36)

const empty = () => ({ version: 1, clients: [], transactions: [] })

export function loadData() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty()
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return empty()
    return { ...empty(), ...parsed }
  } catch {
    return empty()
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* almacenamiento lleno o bloqueado: la app sigue funcionando en memoria */
  }
}

export function validateImport(obj) {
  return (
    obj &&
    typeof obj === 'object' &&
    Array.isArray(obj.clients) &&
    Array.isArray(obj.transactions)
  )
}

/* ── Fechas (siempre YYYY-MM-DD en hora local) ──────────────────── */

const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const todayISO = () => toISO(new Date())

export const thisMonth = () => todayISO().slice(0, 7)

export function addMonths(iso, n) {
  const [y, m, day] = iso.split('-').map(Number)
  const d = new Date(y, m - 1 + n, day)
  // Si el día no existe en el mes destino (31 ene + 1 mes), cae al último día
  if (d.getDate() !== day) d.setDate(0)
  return toISO(d)
}

export function daysUntil(iso) {
  const target = new Date(iso + 'T12:00:00')
  const today = new Date(todayISO() + 'T12:00:00')
  return Math.round((target - today) / 86400000)
}

export const fmtDate = (iso) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
  })

export const fmtDateLong = (iso) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

/* ── Dinero (COP, sin decimales) ────────────────────────────────── */

export const fmtMoney = (n) => '$ ' + Math.round(n || 0).toLocaleString('es-CO')

export const parseMoney = (str) => {
  const digits = String(str).replace(/[^\d]/g, '')
  return digits ? parseInt(digits, 10) : 0
}

/* ── Estado de una membresía ────────────────────────────────────── */
/* kind: 'agotado' | 'vencida' | 'porVencer' | 'ok'                  */

export function clientStatus(c) {
  if (c.planType === 'package' && c.cutsUsed >= c.cutsTotal) {
    return { kind: 'agotado', label: 'Cortes agotados' }
  }
  const d = daysUntil(c.expiresAt)
  if (d < 0) return { kind: 'vencida', label: 'Mensualidad vencida' }
  if (d === 0) return { kind: 'porVencer', label: 'Vence hoy' }
  if (d <= 3) return { kind: 'porVencer', label: `Vence en ${d} día${d === 1 ? '' : 's'}` }
  return { kind: 'ok', label: `Vence ${fmtDate(c.expiresAt)}` }
}

export const needsAttention = (c) => clientStatus(c).kind !== 'ok'

/* ── Resúmenes de balance ───────────────────────────────────────── */

export function summarize(transactions, filterFn) {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (!filterFn(t)) continue
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense, profit: income - expense }
}

export function cutsOnDate(data, iso) {
  let count = 0
  for (const c of data.clients) {
    count += c.history.filter((h) => h.date === iso).length
  }
  count += data.transactions.filter(
    (t) => t.type === 'income' && t.category === 'Corte' && t.date === iso,
  ).length
  return count
}
