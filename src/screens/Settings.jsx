import { useRef, useState } from 'react'
import { todayISO, validateImport } from '../lib/store.js'
import { DangerButton, GhostButton } from '../components/ui.jsx'

export default function SettingsScreen({ data, actions }) {
  const fileRef = useRef(null)
  const [message, setMessage] = useState(null)

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dreamcuts-backup-${todayISO()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage({ ok: true, text: 'Copia descargada. Guárdala en Drive, WhatsApp o el correo.' })
  }

  const importBackup = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        if (!validateImport(parsed)) throw new Error('formato')
        actions.importData(parsed)
        setMessage({ ok: true, text: 'Copia restaurada. Todos los datos fueron reemplazados.' })
      } catch {
        setMessage({
          ok: false,
          text: 'Ese archivo no es una copia válida de DreamCuts. Nada fue modificado.',
        })
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl bg-surface border border-line p-5">
        <h2 className="text-xs font-bold text-muted uppercase tracking-wide mb-1">
          Copia de seguridad
        </h2>
        <p className="text-sm text-muted leading-relaxed mb-4">
          Los datos viven solo en este dispositivo. Descarga una copia de vez en
          cuando: si cambias de celular o se borran los datos del navegador, la
          restauras y quedas igual que antes.
        </p>
        <div className="space-y-2.5">
          <GhostButton onClick={exportBackup}>⬇ Descargar copia (.json)</GhostButton>
          <GhostButton onClick={() => fileRef.current?.click()}>⬆ Restaurar una copia</GhostButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={importBackup}
          />
        </div>
        {message && (
          <p className={`text-sm font-semibold mt-3 ${message.ok ? 'text-green' : 'text-pole-red'}`}>
            {message.text}
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-surface border border-line p-5">
        <h2 className="text-xs font-bold text-muted uppercase tracking-wide mb-1">Zona de riesgo</h2>
        <p className="text-sm text-muted leading-relaxed mb-4">
          Borra todos los clientes y movimientos de este dispositivo. No se puede
          deshacer, así que descarga una copia antes.
        </p>
        <DangerButton
          label="Borrar todos los datos"
          confirmLabel="¿Seguro? Se pierde todo. Toca de nuevo"
          onConfirm={() => {
            actions.resetAll()
            setMessage({ ok: true, text: 'Datos borrados. La app quedó como nueva.' })
          }}
        />
      </div>

      <p className="text-center text-xs text-muted pb-2">
        DreamCuts 💈 · hecha con cariño para Dream Cuts
      </p>
    </section>
  )
}
