# HEALTHY + BRAIN — PROJECT BRIEF (fuente única para NotebookLM)
> Agencia: C.l.t.v Data · Último sync: 2026-12-23 · Estado: PRODUCCIÓN
> Este archivo es LA fuente de verdad. Si contradice otro documento, gana este.
> No contiene secrets (keys, tokens, passwords) por diseño.

## 1. Qué es el producto
Plataforma web de **soberanía biológica y longevidad** (12 pestañas):
Bio-Score (21 métricas), Bio-AI Coach (Gemini, espejo local si sin API),
Lens IA, World Monitor (4 feeds), Neuro-Breathwork (Web Audio 432/528 Hz),
Active Workout, Body Scan (9 zonas), AI Insights, Neuro-Focus (90 min),
Mood Log, NTK Economy (Squads/Tournaments/sinergias), Health Hub.
PWA instalable + APK Android. **Solo educativo/bienestar — NUNCA diagnósticos.**

## 2. Pricing (CERRADO, no negociable en UI)
| Plan | Precio | Dólar/día | Nota |
|---|---|---|---|
| Pase Diario | **$1.00** | $1.00 | |
| Pase Mensual | **$19.99** | $0.66 | MÁS POPULAR |
| Soberanía Anual | **$89.00** | $0.24 | AHORRO 62% |
| Pack 1,000 NTK | $4.99 | — | economía interna |

Prohibidos: $9.99, $79.99, cualquier otro valor.
Nunca: Stripe, PayPal, u otro procesador no autorizado.

## 3. Cobro (2026-12-23 en adelante)
- **ÚNICOS métodos activos HOY**: **Bitcoin** y **Bre-B (Bancolombia)**.
- Bitcoin: dirección `bc1qf90fnmk5mg6agmxww80esd9r8yjenv73ar3fqj` (QR: /qr-pay-bitcoin.png).
- Bre-B: **Llave `@german8142`** (QR: /qr-pay-breb.png).
- Zelle y Square: **desactivados temporalmente** mientras se configuran las
  cuentas de cobro con el correo nuevo. Se reactivan cuando el dueño lo diga.
- **Flujo de pago (OBLIGATORIO)**: el cliente paga → marca "Ya pagué" →
  estado PENDIENTE → el admin confirma en Firestore
  (`users/<uid>: isPremium=true, isPaymentApproved=true`) → el acceso se
  habilita solo, en vivo, en el dispositivo del usuario.
- **NUNCA auto-approve** desde el cliente ni con timers simulados (esto era
  un P0 de seguridad: cualquiera podía auto-desbloquearse).

## 4. Arquitectura
- React 18 + Vite 6 + TypeScript + Tailwind 4 + Zustand.
- **Mono-SPA**: el único sitio es `index.html`. Las ~98 páginas .html legacy
  (deals, macros, precios, etc.) NO se empaquetan (varias tenían Stripe).
- Motor de audio singleton global (Bio-Audio): `visibilitychange`/`pagehide`
  → stop+dispose; `onError` → cleanup + `onEnd` (sin duplicar);
  Web Audio API fallback (osciladores 432/528 Hz) si fallan los MP3;
  `play()` SIN `await` previo (iOS/WebKit).
- LLM: Gemini 3.5 Flash-Lite vía proxy serverless `/api/chat`
  (la API key vive SOLO en Vercel Env, nunca en el bundle — la define de Vite
  quedó neutralizada). Sin clave → "Motor Local Científico" (espejo de ai-studio/).
- Auth: Firebase (Email/Pass + Google). Datos: Firestore (proyecto `healthy-brain-id`).
- Hosting dual: **Firebase (canónico)** + **Vercel (respaldo)**.

## 5. URLs vivas
| Rol | URL |
|---|---|
| PRODUCCIÓN (canónica) | `https://healthy-brain-seven.vercel.app` |
| PRODUCCIÓN (respaldo) | `https://healthy-brain-id.web.app` |

- APK: `/healthy-brain.dat` → Content-Disposition `healthy-brain.apk`
  (Spark/Firebase bloquea servir `.apk` directo; el archivo real pesa 3.6 MB).
- QRs: `/qr-pay-bitcoin.png`, `/qr-pay-breb.png`.
- Legacy (404 correcto): `precios.html`, `deals.html`, etc. — fuera del build.

## 6. Cuentas (sin credenciales)
- **Correo oficial (nuevo, a futuro)**: `healthyplusbrain@gmail.com`
  — migración GitHub+Vercel+Firebase en curso.
- **Correo (actual)**: `cltv.data@gmail.com` — se cierra al terminar la migración.
- Soberano (pago): @german8142 (Bre-B Bancolombia); Bitcoin wallet propia.
- Vercel: cuenta `healthyplusbrain` / equipo `fs-go-d` (tokens en .env.local, fuera del repo).
- GitHub: fork `healthyplusbrain-pixel/healthy-plus-brain` + upstream `cltvdata/healthy-brain`.
- Firebase: proyecto `healthy-brain-id` (SA en assets/, fuera del repo).

## 7. Reglas inquebrantables (extracto AGENTS.md)
1. Nunca expongas una GEMINI_API_KEY en el cliente.
2. Pricing exacto: $1 / $19.99 / $89. Sin desviaciones.
3. Solo pasarelas autorizadas (hoy: BTC + Bre-B).
4. Legal: solo bienestar/educación; cero diagnósticos.
5. Rutas de audio exactas: /audio/cancion1.mp3 … /audio/UndertheRiveBreath.mp3
6. Motor de audio: singleton + cleanup estricto (ver §4).
7. Idiomas: ES (default) / EN / PT en toda UI pública.

## 8. Seguridad aplicada (2026-12-23)
- [x] Auto-pase eliminado del client (App.tsx + RegistrationModal).
- [x] Firestore rules endurecido: `users` solo dueño+admin;
      `isPremium`/`isPaymentApproved`/`ntkBalance` SOLO admin los toca.
- [x] CORS /api/chat acotado a los 2 orígenes oficiales.
- [x] Keys fuera del bundle (define de Vite neutralizado).
- [x] Inputs de tarjeta eliminados de toda la UI.
- [x] Firestore rules endurecidos — **publicadas 2026-12-24 por owner**
      (versión final con `$(database)` y guards de campos).
- [ ] PENDING: crear el doc `admins/<admin-uid>` en Firestore (owner lo hace
      en Firebase Console) para poder activar pases.
- [ ] PENDING: reactivar Zelle/Square cuando las cuentas nuevas queden.

## 9. Pending / próximo sprint
1. Migración cuentas a `healthyplusbrain@gmail.com` (GitHub → Vercel → Firebase).
2. Confirmar que la SA de Firebase sigue viva tras el cambio de owner.
3. Crear `admins/<uid>` → probar flujo de pago real (BTC $1 diario) end-to-end.
4. Reactivar Zelle/Square (UI already coded en ShopTab/Paywall, solo re-enable).
5. NotebookLM: importar este brief + cuadernos → decisiones cruzadas → implemento.

## 10. Cómo usar este brief en NotebookLM
- Agrega este archivo (MD) como fuente.
- Agrega `AUDIT_2026-12-23.md` (mismo repo) como fuente de hallazgos.
- Agrega los 4-5 cuadernos del usuario como fuentes separadas.
- Prueba de estrés sugerida: "¿El flujo de pago de §3 es consistente con el
  audit P0 de §8? ¿Qué falta en el pendiente de §9 que mi cuaderno X menciona?"
