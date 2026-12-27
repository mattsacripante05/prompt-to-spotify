# Prompt → Spotify

> **TL;DR (EN):** A tiny, honest weekend project (~700 lines of TypeScript, zero database) that turns a free-text prompt into a Spotify playlist using **Gemini API** + **Spotify Web API** on **Cloudflare Workers**. Built for personal use and up to 5 friends (while Spotify's native *Prompted Playlists* isn't rolled out everywhere yet).

Un progettino volutamente **semplice, leggero e trasparente**: niente framework giganti, niente database e niente pretese da startup. Solo una piccola web app su **Cloudflare Workers** che trasforma un prompt in linguaggio naturale (es. *"blues alla Rolling Stones"*, *"tra Clash, Police e Stones"*, oppure una lista dettagliata di album e brani) in una playlist vera sul tuo account Spotify.

---

## Perché esiste (con tutta onestà)

Tecnicamente è un'integrazione semplice — mette insieme due API pubbliche in poche centinaia di righe di codice.  
L'ho costruita perché:
- In Italia la funzione nativa *Prompted Playlists* di Spotify non è ancora disponibile per tutti.
- Volevo un link veloce, gratis e condivisibile con qualche amico, con **anteprima modificabile** (rimuovere singoli brani prima di salvare, scegliere privata/pubblica, vedere eventuali brani non trovati) e supporto anche per **liste dirette** `Artista - Titolo` senza passare dall'AI.

---

## Come funziona

```text
Browser (UI single-page)
  ├── 1. Login Spotify OAuth ──▶ Cookie HttpOnly cifrato AES-256-GCM (zero DB)
  ├── 2. POST /api/plan      ──▶ Gemini API (gemini-3.5-flash-lite, JSON schema)
  ├── 3. POST /api/resolve   ──▶ Spotify /v1/search in blocchi da 12 brani (progress live)
  └── 4. POST /api/create    ──▶ Spotify /v1/me/playlists + /v1/playlists/{id}/items
```

### Scelte tecniche degne di nota
- **Zero database:** la sessione OAuth (access/refresh token) vive in un cookie `HttpOnly; SameSite=Lax; Secure` cifrato lato Worker con Web Crypto (`AES-256-GCM`), con refresh automatico del token e verifica `state` timing-safe.
- **Compatibile col piano gratuito Cloudflare Workers:** la ricerca su Spotify è spezzata lato client in batch da 12 brani (`/api/resolve`), così non si sfora mai il limite di 50 subrequest per singola invocazione neanche con playlist da 50–100+ brani.
- **Chiave Gemini protetta:** gli endpoint `/api/plan` e `/api/resolve` richiedono una sessione Spotify autenticata. In *Personal Tier* Spotify consente l'accesso solo al proprietario dell'app e a un massimo di 5 utenti inseriti manualmente: nessun estraneo può usare la tua chiave Gemini.
- **Matching pulito:** scoring locale che preferisce versioni da studio rispetto a live/karaoke/tribute, premia la corrispondenza con l'album richiesto e rimuove duplicati sia per `track URI` sia per coppia normalizzata `(artista, titolo)`.

---

## Limiti noti (da sapere prima di fare self-hosting)

- **Spotify Developer Personal Tier:** richiede un account Spotify **Premium** per creare l'app e consente di abilitare fino a **5 amici** tramite email nella sezione *User Management* della Spotify Developer Dashboard. Non è pensata come servizio pubblico aperto a chiunque (che richiederebbe approvazione commerciale *Business / Extended Quota* da parte di Spotify).
- **Disponibilità catalogo:** se un brano suggerito dall'AI non esiste su Spotify (o ha restrizioni regionali), viene elencato chiaramente nel box *Brani non trovati*.

---

## Struttura del progetto

```text
├── cloudflare.config.ts   # Configurazione Cloudflare Workers (cf CLI) + observability
├── vite.config.ts         # Cloudflare Vite plugin
├── src/
│   ├── index.ts           # Router HTTP, auth OAuth e API endpoints
│   ├── gemini.ts          # Generazione scaletta JSON con @google/genai + parser lista diretta
│   ├── spotify.ts         # OAuth, ricerca parallela con scoring, dedup e creazione playlist
│   ├── session.ts         # Cookie cifrati AES-256-GCM e helper Web Crypto
│   ├── ui.ts              # Frontend HTML/CSS/JS responsive
│   └── types.ts           # Tipi TypeScript
└── .dev.vars.example      # Template variabili/secret
```

---

## Avvio rapido (self-hosting gratuito)

### Prerequisiti
- **Node.js 22.18+** (testato su Node 26 LTS)
- Un account **Spotify Premium** + app creata su [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
- Una chiave gratuita **Gemini API** da [Google AI Studio](https://aistudio.google.com/api-keys)
- Un account **Cloudflare** gratuito (nessuna carta richiesta per `*.workers.dev`)

### 1. Clona e installa
```bash
git clone https://github.com/mattsacripante05/prompt-to-spotify.git
cd prompt-to-spotify
npm install
```

### 2. Configura i secret locali
Copia `.dev.vars.example` in `.dev.vars` e compila i 4 valori:

```env
SPOTIFY_CLIENT_ID=...
SPOTIFY_CLIENT_SECRET=...
GEMINI_API_KEY=...
SESSION_SECRET=genera_una_stringa_casuale_di_almeno_32_caratteri
```

Nella Spotify Developer Dashboard aggiungi come **Redirect URI** locale:
```text
http://127.0.0.1:8888/callback
```

### 3. Prova in locale
```bash
npm run dev
```
Apri `http://127.0.0.1:8888`.

### 4. Pubblica online su Cloudflare Workers (gratis)
```bash
npx cf auth login
npx cf deploy --secrets-file .dev.vars
```
Al termine otterrai un URL del tipo `https://prompt-to-spotify.<tuo-sottodominio>.workers.dev`.

Poi nella Spotify Developer Dashboard:
1. In **App details → Redirect URIs** aggiungi:
   `https://prompt-to-spotify.<tuo-sottodominio>.workers.dev/callback`
2. In **User Management** aggiungi nome ed email Spotify dei tuoi amici (max 5).

---

## Note su costi e observability

- **Cloudflare Workers / Observability:** il progetto attiva Workers Logs e Traces (campionamento 5%). Per uso personale e pochi amici rientra ampiamente nel piano gratuito; oltre le quote incluse si applica il [listino Cloudflare Observability](https://developers.cloudflare.com/observability/pricing/).
- **Gemini API:** usa `gemini-3.5-flash-lite` (`thinking_level: "minimal"`), disponibile nel free tier di Google AI Studio.

## Licenza

[MIT](./LICENSE)
