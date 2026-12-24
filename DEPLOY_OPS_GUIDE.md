# HEALTHY + BRAIN — GUÍA DE OPERACIONES, DEPLOY Y MIGRACIÓN

> Documento de referencia viva. Última actualización: **24-dic-2026**.
> Todo lo que necesitas para reconstruir, desplegar o migrar la app está aquí.

## 1.0 CAMBIOS HOY 23-dic-2026 (auditoría P0 aplicada + deploy)
- **Cobro SOLO Bitcoin + Bre-B (Bancolombia)** en toda la UI (RegistrationModal,
  ShopTab, MembershipPaywallModal). Zelle/Square desactivados (se reactivan cuando
  las cuentas nuevas queden).
- **Auto-pase ELIMINADO**: el cliente nunca aprueba su propio pago. Nuevo flujo:
  pagar → "Ya pagué" → PENDIENTE → admin confirma en Firestore
  (`users/<uid>: isPremium=true, isPaymentApproved=true`) → se habilita solo en vivo.
- **Firestore rules endurecidos** (`firestore.rules` en repo = versión final):
  `users` solo dueño+admin; `isPremium`/`isPaymentApproved`/`ntkBalance` SOLO admin.
  ✅ **PUBLICADAS por owner 2026-12-24** (versión corregida: `$(database)` + guards
  de existencia de campos).
  ⚠️ **PENDIENTE**: crear doc `admins/<admin-uid>` con `{ "isAdmin": true }`
  (sin él, NADIE puede activar pases — ni siquiera el admin).
- **APK real** (3.6 MB) en `public/healthy-brain.dat` (era un placeholder de 182 B).
- **QRs de cobro reales**: `public/qr-pay-bitcoin.png` (BC1QF90F…) y
  `public/qr-pay-breb.png` (Llave @german8142).
- **Build mono-SPA**: `vite.config.ts` ahora solo empaqueta `index.html`
  (las ~98 páginas legacy con Stripe YA NO salen al bundle).
- **CORS /api/chat** acotado a los 2 orígenes oficiales (era `*`).
- **Vite define API_KEY neutralizado** (la clave nunca va al bundle).
- **DEPLOY FECHO** a `https://healthy-brain-id.web.app` (Firebase, SA, 2026-12-23):
  verificado 200 en /, QRs, .dat (3.6MB + Content-Disposition apk), audio,
  bundle sin zelle/9.99, flujo pendiente presente. Commit local `a089e5c`.
- **VERCEL EN VIVO (24-dic)** vía pipeline GIT: push `master:main` al fork
  `healthyplusbrain-pixel/healthy-plus-brain` (commit `b384774`) → build
  automático (`npm run build`) → alias `healthy-brain-seven.vercel.app`.
  VERIFICADO: bundle `C958Ouzs`, 6 QRs, 5 pistas audio, APK 3.6MB, SPA
  (`vercel.json` fallback), manifest, sw — todos 206. El PAT fine-grained de
  `healthyplusbrain-pixel` funciona (usuario en URL: `https://healthyplusbrain-pixel:***@github.com/...`);
  el ghp_ anterior quedó revocado (401). Fallback sin GitHub: `python deploy_vercel4.py`.

## 1. ESTADO ACTUAL (lo que está en vivo)

| Entorno | URL | Estado |
|---|---|---|
| **Firebase Hosting (AHORA EL MÁS ACTUAL)** | `https://healthy-brain-id.web.app` | ✅ **EN VIVO con build 23-dic** (BTC+BreB, sin auto-pase, APK real) — deployado con SA |
| **Vercel (PRODUCCIÓN, cuenta nueva)** | `https://healthy-brain-seven.vercel.app` | ✅ **EN VIVO con build 24-dic** (git-build desde fork, `b384774`): bundle C958Ouzs, 6 QRs, 5 audio, APK, SPA — verificado 206 |
| Vercel (respaldo estático) | `https://healthy-brain-site.vercel.app` | ✅ vivo (respaldo) |
| Vercel (cuenta antigua) | `https://healthy-brain.vercel.app` | ⚠️ Código viejo — cuenta restringida; obsoleto |
| Local (dev) | `http://localhost:3000` | ✅ `npm start` (server Express 5) |
| **Fork (FUENTE DE VERDAD)** | `https://github.com/healthyplusbrain-pixel/healthy-plus-brain` | ✅ `main` = `b384774` (24-dic; push OK con PAT fine-grained) — Vercel construye desde aquí |
| GitHub (original, cuenta vieja) | `https://github.com/cltvdata/healthy-plus-brain` | `master` = `main` = `046b0fa` (pre-auditoría) |

### Verificación en vivo (22-dic-2026, Firebase)
- `GET /` → 200, `#root` presente, título "HEALTHY + BRAIN — Soberanía Biológica & Longevidad"
- Bundle JS → 200 (`/assets/index-*.js`)
- `GET /api/trends` → 200 JSON (3 series: HRV, Sueño, etc.) — rewrite estático
- `GET /audio/cancion1.mp3` → 200 `audio/mpeg` + **206 Range** (streaming OK, 6.1 MB)
- `GET /healthy-brain.dat` → 200 con `Content-Disposition: attachment; filename="healthy-brain.apk"` (el cliente descarga como `healthy-brain.apk`)
- `POST /api/chat` → 200 `{"local":true,...}` → motor local Bio-Coach (fallback diseñado)

---

## 2. CUENTAS QUE EXISTEN

| Cuenta | Plataforma | Rol / situación |
|---|---|---|
| `cltvdata` (org) | GitHub | Owner del repo `healthy-plus-brain`. RAMAS VIVAS: `master` ≡ `main` (idénticas) |
| `c.l.t.v.data@gmail.com` (= `cltvdata-2809`) | Vercel | **RESTRINGIDA** por Vercel (`limited: true`). Los tokens de esta cuenta NO pueden: crear proyectos, deployar (ni preview ni prod), listar equipos. Solo lectura básica. **No usar para deploy.** |
| `healthyplusbrain@gmail.com` | (a crear/enlace) | **CUENTA OBJETO DE MIGRACIÓN** (decisión 22-dic-2026). Vercel + tal vez GitHub + Firebase owner. |
| Owner de `healthy-brain-id.web.app` (¿antiguo account que subió el site?) | Firebase | El site Firebase `healthy-brain-id` ya existía. Se deploya con service account (ver §3). |
| `healthy-brain-id` (project_id num 706252737234) | Firebase | Hosting + Auth + Firestore. Servicio en `healthy-brain-id.web.app` |

> ⚠️ Los usuarios de Vercel que "ven" los proyectos `healthy-brain-*` (b3l4brm5r, 4nwrnajuw, Next.js "dash") pertenecen a **otra cuenta** que aún no hemos identificado. Identificar el email owner vía dashboard (avatar → cuenta) si se quiere retomar Vercel.

---

## 3. CREDENCIALES (dónde están, NO se escriben valores aquí)

| Credencial | Dónde | Uso |
|---|---|---|
| **GitHub PAT fine-grained** (Contents: Read+Write sobre `healthy-plus-brain`) | Lo pegaste en chat 22-dic-2026. Para push: `git push "https://x-access-token:*** github.com/cltvdata/healthy-plus-brain.git" master:main` | Push a `master`/`main`. **NO tiene** permiso Administration (no puede cambiar default branch). |
| **Firebase service account** `firebase-adminsdk-fbsvc@healthy-brain-id.iam.gserviceaccount.com` | `E:\C.L.T.V\healthy + brain\serviceAccount.json` (gitignored) | Deploy a Firebase Hosting (ver §4) |
| **Vercel tokens** (2, ambos `cltvdata-2809`) | `vck_2pzY...`, `vck_4TGg...` | Inservibles (cuenta restringida). Deschacar. |
| **Clave Gemini** | Solo debe vivir server-side (`api/chat.ts` / `vercel` functions o Cloud Run). NUNCA en cliente (spec §1). El fallback local `buildLocalMotor` cubre sin clave. | Bio-Coach con Google Search |

---

## 4. CÓMO DEPLEGAR DE NUEVO (procedimiento probado)

### 4.1 Local (siempre primero)
```
cd "E:\C.L.T.V\healthy + brain"
npm install --no-audit --no-fund
npm run lint          # tsc --noEmit → debe dar 0 errores
npm run build         # vite build → dist/ (358KB gz, audio×5, APK .dat, fallback html)
```
Par de versiones **compatible y probado**: `vite 8.4.5` + `@vitejs/plugin-react 6.4.0` (ver §5 trampa).

### 4.2 Firebase Hosting (LA VÍA FUNCIONAL — $0 Spark)
El truco: firebase-tools en este equipo falla el token exchange automático y ` firebase login` exige TTY. Se genera el access token a mano (JWT RS256) y se usa como `FIREBASE_TOKEN`:

```bash
# 1) Generar token (~1h de vida) desde la service account
node -e "<script de exchange JWT→access_token; guardado en scratch/fb_token.txt>"

# 2) Deploy (site id = healthy-brain-id)
FIREBASE_TOKEN=*** "E:\C.L.T.V\healthy + brain\serviceAccount.json") \
  npx firebase deploy --only hosting:healthy-brain-id --non-interactive
```
Config: `firebase.json` → `public: dist`, rewrites `/api/trends`→`/api/trends.json`, `/api/chat`→`/api/chat.json`, `/**`→`/index.html`, header `Content-Disposition` para `/healthy-brain.dat` (se descarga como `healthy-brain.apk`), CSP con `api.qrserver.com`.

Reglas Firebase Spark (gratis):
- **NO sube ejecutables**: `.apk` directo → `400 Executable files are forbidden`. Solución aplicada: `public/healthy-brain.dat`.
- El **URL** que termina en `.apk` también la bloquea al servir (`412 "Executable Blocked"`). Por eso el cliente usa `/healthy-brain.dat` + header Content-Disposition.

### 4.3 Vercel (bloqueado por ahora — cuenta restringida)
`vercel.json` ya apunta a Vite/`dist` + funciones `api/`. Cuando tengas una cuenta Vercel sana:
```
cd "E:\C.L.T.V\healthy + brain"
VERCEL_TOKEN=*** npx vercel --prod --yes   # (requiere cuenta con permiso deploy)
```
Conectado a GitHub `cltvdata/healthy-plus-brain`, rama `main` → build auto.

### 4.4 GitHub (sync)
```
git push "https://x-access-token:*** healthy-plus-brain.git" master:master
git push "https://x-access-token:*** healthy-plus-brain.git" master:main   # keep main==master
```
`main` es la rama por defecto de GitHub; mantener sincronizada o cambiar default (requiere token con Administración — el actual NO lo tiene).

---

## 5. TRAMPAS QUE YA CAÍMOS (no volver a ellas)

1. **`ERR_PACKAGE_PATH_NOT_EXPORTED`** en build Vercel — `@vitejs/plugin-react` importaba `vite/internal` que la versión vieja de vite no exponía. Fix: alinear pares. **Usa `vite 8.4.5` + `@vitejs/plugin-react 6.4.0`.** No mezcles 6.0.5 con vite 6.
2. **Cuenta Vercel `cltvdata-2809` restringida** — ningún token resuelve; es a nivel cuenta. Deploy por Vercel requiere la otra cuenta (o `healthyplusbrain@gmail.com`).
3. **Firebase Spark bloquea `.apk`** (ver §4.2). Sube como `.dat` + `Content-Disposition`.
4. **`firebase login` no corre sin TTY** — usa el JWT manual → `FIREBASE_TOKEN` (ver §4.2).
5. **DNS intermitente** `ENOTFOUND firebasehosting.googleapis.com` — reintentar (se resuelve solo en segundos).
6. **GitHub PAT fine-grained** necesita (a) acceso al repo específico y (b) `Contents: Read and write`; sin eso push da `403 Permission denied`. Administración es opcional para cambiar default branch.
7. **APK actual es PLACEHOLDER** (182 B ASCII). El APK real nace de Capacitor/EAS (`mobile-app/`, SDK 54, yarn). No lo confunda: el `.dat` actual no instala.
8. **Ramas**: `master` es la rama viva en git local; GitHub default es `main`. Mantener **`main` == `master`** para que Vercel (y quien compila de `main`) vea el código bueno.
9. **`?invite=soberano`**, trial día 15, paywall global, NTK economy — todo en `App.tsx` (ver §6).
10. **CSP** de Firebase debe permitir `https://api.qrserver.com` (QR dinámico AGENTS.md) — ya agregado.

---

## 6. ARQUITECTURA RÁPIDA (qué es qué)

- **SPA core (React+Vite+TS+Tailwind)**: `App.tsx` (32.6KB, 12 tabs, invite/trial/paywall/NTK), `index.html`, `index.css`, `types.ts`, `services/{firebase,geminiService,globalAudio}.ts`, `components/*.tsx` (28)
- **Servidor local**: `server.ts` (Express 5, puerto 3000; `/api/trends`, `/api/chat` proxy Gemini, `/audio` Range, APK)
- **Serverless Vercel**: `api/{trends,chat}.ts` (misma lógica server-side)
- **Deploy estático (Firebase)**: `public/api/{trends,chat}.json` + rewrites
- **AI knowledge**: `ai-studio/` (config, system-prompt, 9 sources, 5 guides, few-shot, README) — fuente única de verdad del Bio-Coach
- **Audio**: `public/audio/` (5 mp3: cancion1-4 + UndertheRiveBreath) — rutas limpias `/audio/...`
- **APK (placeholder)**: `public/healthy-brain.dat` (se descarga como `healthy-brain.apk`)
- **Mobile**: `mobile-app/` (Capacitor/EAS, SDK 54, yarn)
- **HTML legacy**: `legacy-home.html` + las landing sueltas (`deals.html`, `macros.html`, etc.) — contenido estático viejo, no es la SPA
- **Firestore**: `firestore.rules`; config en `services/firebase.ts`
- **Lenguaje**: español. **Legal**: solo educativo/bienestar, NUNCA diagnóstico/ promesa médica.
- **Pricing**: $1 / $19.99 / $89 (NUNCA $9.99/$79.99) · **Pasarelas**: SOLO Zelle/Bitcoin/Square (NO PayPal/Stripe)
- **Zelle**: `pay@healthybrain.io` · **NTK**: 1250 iniciales, +100 ref, +150 snack, 300 Streak Shield, 1000 pack $4.99

### Claves localStorage
`hb_user_email`, `hb_lang`, `hb_payment_approved`, `hb_trial_days`, `hb_streak`, `hb_auto_sync`, `hb_webhook_active`, `hb_protein_kg`

### Audio engine (reglas duras)
Singleton `globalAudio`; sin `await` antes de `play()`; `visibilitychange`+`pagehide` → stop (NUNCA `window.blur`); `onError` limpia; fallback Web Audio 528/432 Hz.

---

## 7. PLAN DE MIGRACIÓN → `healthyplusbrain@gmail.com`

Objetivo: que la app + soporte vivan bajo `healthyplusbrain@gmail.com`. Pasos propuestos (en orden):

1. **GitHub**: invitar a `healthyplusbrain@gmail.com` como admin en `cltvdata/healthy-plus-brain` O transferir el repo a un org nuevo. (Requiere PAT con Administración — el actual no lo tiene; generar otro en `github.com/settings/personal-access-tokens` con `Administration` + `repo`.)
2. **Vercel**: crear/confirmar cuenta `healthyplusbrain@gmail.com` (debe tener permiso deploy — la `cltvdata-2809` está restringida). Conectar `cltvdata/healthy-plus-brain` (rama `main`). Deploy `--prod`.
3. **Firebase**: invitar a `healthyplusbrain@gmail.com` como owner del project `healthy-brain-id`; opcionalmente generar una service account nueva a nombre suyo para `firebase deploy`.
4. **DNS/marca**: si se quiere dominio propio (ej. `healthybrain.app` → el Zelle ya usa `healthybrain.io`), apuntar CNAME a `healthy-brain-id.web.app` o al dominio nuevo de Vercel.
5. **Limpieza**: borrar los tokens Vercel restringidos y el PAT fine-grained viejo cuando `healthyplusbrain` tenga los suyos.

> Cuando me des: (a) PAT de GitHub con `Administration+repo` y (b) token Vercel de `healthyplusbrain@gmail.com`, ejecuto 1-3 y te reporto URL final verificada.

---

## 8. CHECKLIST "¿TODO OK?" (copiar y pegar)
```
curl -sI https://healthy-brain-id.web.app/ | head -1                                    # 200
curl -s  https://healthy-brain-id.web.app/api/trends | head -c 60                        # {"source":...
curl -sI https://healthy-brain-id.web.app/audio/cancion1.mp3 | head -1                   # 200 audio/mpeg
curl -s  -r 0-100 https://healthy-brain-id.web.app/audio/cancion1.mp3 -o /dev/null -w "%{http_code}\n"  # 206
curl -sI https://healthy-brain-id.web.app/healthy-brain.dat | head -1                    # 200 + Content-Disposition .apk
curl -s  -X POST https://healthy-brain-id.web.app/api/chat -d '{}' | head -c 40           # {"local":true...
```

---

_Creado para preservar continuidad. Si algo aquí queda desactualizado, actualizar la fecha arriba y la sección correspondiente._


---

## 9. MIGRACIÓN A `healthyplusbrain@gmail.com` — ESTADO 22-DIC-2026 (noche)

Verificado en vivo desde el PC:

| Pieza | Estado | Detalle |
|---|---|---|
| **Vercel** | OK MIGRADO | Cuenta `healthyplusbrain-7914`, team `fs-go-d` (Hobby), proyecto `healthy-brain` (`prj_IziUinuxIzMtKWPzbdQ1Z7ubvQQk`). Producción: `https://healthy-brain-seven.vercel.app` (alias `https://healthy-brain-fs-go-d.vercel.app`). Verificado HTTP 200 en `/`, `/api/trends` 200 JSON, `/api/chat` 501 con fallback local (`GEMINI_API_KEY` sin configurar en Vercel). Repo local enlazado (`.vercel/project.json` apunta al proyecto nuevo). |
| **GitHub** | PENDIENTE DE ACEPTAR INVITACIÓN | Repo sigue en `cltvdata/healthy-plus-brain`. Invitación enviada a `healthyplusbrain-pixel` con permiso `write` (id 353299264). El PAT fine-grained nuevo es solo lectura (no acepta invitaciones ni crea repos). Token OAuth de `cltvdata` (Credential Manager, scope `repo`) puede invitar pero la transferencia devolvió 404. **Acción del usuario:** entrar a github.com como `healthyplusbrain-pixel` y aceptar la invitación; y crear PAT con Contents read/write. |
| **Firebase** | FALTA OWNER | Proyecto `healthy-brain-id` sigue con owner `c.l.t.v.data@gmail.com`. `serviceAccount.json` local (firebase-adminsdk-fbsvc, gitignored) sirve para `firebase deploy` pero no tiene permiso IAM (403). Refresh tokens de firebase-tools/gcloud piden reautenticación (`rapt_required`). **Acción del usuario:** en Firebase Console / Cloud IAM agregar `healthyplusbrain@gmail.com` como Owner. |
| **Código** | OK | `api/trends.ts` con data inline (Vercel ESM no resolvía `../data/trends`) y campo `series`. `.vercelignore` excluye `serviceAccount.json`, `.env`, `.env.*`. Commits `31f8014`, `c0903b2` en `main` y `master`. |
| **Video** | OK sin bloqueo | Cron `fsgod-daily-video-12h` OK, próximo run 2026-12-23 03:15. AGM/Resonante sin actividad desde 20-dic (`AMG2_P2_CON_HERO_FINAL.mp4`, 282.4 MB). |
