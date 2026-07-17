# DreamCuts 💈

App de gestión para la barbería **Dream Cuts**: clientes por mensualidad, cortes restantes y balance de ingresos y gastos. 100% estática y gratis en GitHub Pages. Los datos viven en el dispositivo (localStorage) y se respaldan con un archivo JSON.

## Qué hace

- **Clientes con plan**: ilimitado mensual o paquete de N cortes. Los cortes restantes se ven como rayitas de conteo.
- **Registrar corte**: descuenta del plan y queda en el historial con fecha y observación. Nunca más el "¿cuántos cortes me debes?".
- **Renovar mensualidad**: reinicia el plan, corre el vencimiento un mes y suma el pago al balance.
- **Cliente ocasional**: corte sin plan que se cobra y entra directo al balance.
- **Balance**: ingresos (mensualidades, cortes, ventas) y gastos por categoría, con resumen de hoy y del mes. Métodos de pago: Efectivo, Nequi, Daviplata, Transferencia, Tarjeta.
- **Inicio**: plata del día, cortes hechos y alertas de mensualidades vencidas / por vencer / sin cortes.
- **Backup**: exportar e importar todos los datos en un `.json`.
- **PWA**: se instala en el celular como app y funciona sin internet.

## Correr en local

```bash
npm install
npm run dev
```

## Desplegar en GitHub Pages (una sola vez)

1. Crea un repo en GitHub llamado `dreamcuts` (público).
2. Sube el código:
   ```bash
   git init
   git add .
   git commit -m "DreamCuts v1"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/dreamcuts.git
   git push -u origin main
   ```
3. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Cada `git push` a `main` despliega solo. URL: `https://TU_USUARIO.github.io/dreamcuts/`

## Instalarla en el celular del barbero

1. Abrir la URL en Chrome (Android) o Safari (iPhone).
2. Menú → **"Añadir a pantalla de inicio"** / **"Instalar app"**.
3. Queda con ícono propio y abre a pantalla completa.

## Importante: los datos

Los datos quedan **solo en ese navegador de ese dispositivo**. Recomendarle al barbero descargar una copia (Ajustes → Descargar copia) cada tanto y guardarla en Drive o WhatsApp. Si cambia de celular: instalar la app y restaurar la copia.

## Stack

React + Vite · Tailwind CSS v4 · localStorage · vite-plugin-pwa · GitHub Actions → Pages
