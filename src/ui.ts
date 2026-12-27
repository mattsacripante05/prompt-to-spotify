export function renderAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Prompt → Spotify · Playlist AI per te e amici</title>
  <style>
    :root {
      --bg: #0b0d10;
      --surface: #14171d;
      --surface-2: #1c2029;
      --border: rgba(255, 255, 255, 0.08);
      --border-strong: rgba(255, 255, 255, 0.16);
      --text: #f3f5f7;
      --muted: #98a2b3;
      --green: #1db954;
      --green-hover: #1ed760;
      --green-soft: rgba(29, 185, 84, 0.14);
      --danger: #f97066;
      --danger-soft: rgba(249, 112, 102, 0.14);
      --warn: #fdb022;
      --warn-soft: rgba(253, 176, 34, 0.14);
      --radius: 16px;
      --radius-sm: 10px;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background:
        radial-gradient(900px 420px at 15% -10%, rgba(29, 185, 84, 0.16), transparent 60%),
        radial-gradient(700px 360px at 85% 0%, rgba(99, 102, 241, 0.12), transparent 60%),
        var(--bg);
      color: var(--text);
      min-height: 100vh;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }

    .container {
      max-width: 880px;
      margin: 0 auto;
      padding: 24px 18px 64px;
    }

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 28px;
      flex-wrap: wrap;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: linear-gradient(135deg, #1db954, #14843b);
      display: grid;
      place-items: center;
      font-weight: 800;
      color: #06140b;
      font-size: 18px;
      box-shadow: 0 8px 24px rgba(29, 185, 84, 0.28);
    }

    .brand h1 {
      margin: 0;
      font-size: 1.15rem;
      letter-spacing: -0.02em;
    }

    .brand-sub {
      font-size: 0.78rem;
      color: var(--muted);
    }

    .user-pill {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 6px 10px 6px 8px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      font-size: 0.88rem;
    }

    .user-avatar {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      object-fit: cover;
      background: var(--surface-2);
      display: grid;
      place-items: center;
      font-weight: 700;
      font-size: 0.8rem;
      color: var(--green);
    }

    .card {
      background: rgba(20, 23, 29, 0.92);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 22px;
      margin-bottom: 20px;
      backdrop-filter: blur(12px);
    }

    .hero-title {
      margin: 0 0 6px;
      font-size: 1.6rem;
      letter-spacing: -0.03em;
    }

    .hero-desc {
      margin: 0 0 18px;
      color: var(--muted);
      font-size: 0.95rem;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border: 0;
      border-radius: 999px;
      padding: 11px 20px;
      font-weight: 600;
      font-size: 0.92rem;
      cursor: pointer;
      transition: transform 0.12s ease, background 0.15s ease, opacity 0.15s ease;
      text-decoration: none;
      font-family: inherit;
    }

    .btn:active { transform: scale(0.98); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

    .btn-primary {
      background: var(--green);
      color: #07140c;
    }
    .btn-primary:hover:not(:disabled) { background: var(--green-hover); }

    .btn-ghost {
      background: transparent;
      color: var(--muted);
      border: 1px solid var(--border);
      padding: 7px 14px;
      font-size: 0.82rem;
    }
    .btn-ghost:hover:not(:disabled) { color: var(--text); border-color: var(--border-strong); }

    .segmented {
      display: inline-flex;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 3px;
      margin-bottom: 14px;
    }

    .segmented button {
      border: 0;
      background: transparent;
      color: var(--muted);
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
    }

    .segmented button.active {
      background: var(--surface-2);
      color: var(--text);
    }

    label.field-label {
      display: block;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 6px;
    }

    textarea, input[type="text"], select {
      width: 100%;
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 12px 14px;
      font-size: 0.95rem;
      font-family: inherit;
      outline: none;
      transition: border-color 0.15s ease;
    }

    textarea:focus, input[type="text"]:focus, select:focus {
      border-color: var(--green);
    }

    textarea {
      min-height: 130px;
      resize: vertical;
    }

    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 12px 0 16px;
    }

    .chip {
      background: var(--surface-2);
      color: var(--muted);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 6px 12px;
      font-size: 0.8rem;
      cursor: pointer;
      transition: color 0.15s, border-color 0.15s;
      font-family: inherit;
    }

    .chip:hover {
      color: var(--text);
      border-color: var(--border-strong);
    }

    .controls-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-top: 14px;
    }

    .control-inline {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 0.86rem;
      color: var(--muted);
    }

    .control-inline select {
      width: auto;
      padding: 8px 12px;
      font-size: 0.86rem;
    }

    .alert {
      border-radius: var(--radius-sm);
      padding: 12px 14px;
      font-size: 0.88rem;
      margin-bottom: 16px;
      display: none;
    }

    .alert.show { display: block; }
    .alert-error { background: var(--danger-soft); border: 1px solid rgba(249,112,102,0.35); color: #fecaca; }
    .alert-warn { background: var(--warn-soft); border: 1px solid rgba(253,176,34,0.35); color: #fde68a; }
    .alert-success { background: var(--green-soft); border: 1px solid rgba(29,185,84,0.4); color: #bbf7d0; }

    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 14px;
    }

    @media (max-width: 640px) {
      .grid-2 { grid-template-columns: 1fr; }
    }

    .meta-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 14px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
      font-size: 0.86rem;
      color: var(--muted);
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--surface-2);
      color: var(--text);
      font-size: 0.8rem;
      font-weight: 600;
    }

    .track-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 460px;
      overflow-y: auto;
      padding-right: 4px;
    }

    .track-row {
      display: grid;
      grid-template-columns: 44px 1fr auto auto;
      align-items: center;
      gap: 12px;
      padding: 8px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid transparent;
    }

    .track-row:hover {
      background: rgba(255, 255, 255, 0.05);
      border-color: var(--border);
    }

    .track-cover {
      width: 44px;
      height: 44px;
      border-radius: 6px;
      object-fit: cover;
      background: var(--surface-2);
    }

    .track-info { min-width: 0; }
    .track-title {
      font-weight: 600;
      font-size: 0.92rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .track-sub {
      font-size: 0.8rem;
      color: var(--muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .track-dur {
      font-size: 0.8rem;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }

    .icon-btn {
      background: transparent;
      border: 0;
      color: var(--muted);
      cursor: pointer;
      width: 30px;
      height: 30px;
      border-radius: 8px;
      display: grid;
      place-items: center;
      font-size: 1rem;
      text-decoration: none;
    }
    .icon-btn:hover { background: rgba(255, 255, 255, 0.08); color: var(--text); }
    .icon-btn.remove:hover { background: var(--danger-soft); color: var(--danger); }

    .spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(7, 20, 12, 0.3);
      border-top-color: #07140c;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
      display: inline-block;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    .hidden { display: none !important; }

    .switch-label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      user-select: none;
      font-size: 0.88rem;
      color: var(--text);
    }

    .not-found-list {
      margin: 8px 0 0;
      padding-left: 18px;
      font-size: 0.84rem;
    }

    .success-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 14px;
    }

    .progress-wrap {
      margin-bottom: 14px;
    }
    .progress-label {
      display: flex;
      justify-content: space-between;
      font-size: 0.82rem;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .progress-track {
      height: 6px;
      background: var(--bg);
      border-radius: 999px;
      overflow: hidden;
      border: 1px solid var(--border);
    }
    .progress-bar {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #1db954, #1ed760);
      transition: width 0.25s ease;
    }

    footer {
      text-align: center;
      color: var(--muted);
      font-size: 0.78rem;
      margin-top: 24px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="brand">
        <div class="logo">♫</div>
        <div>
          <h1>Prompt → Spotify</h1>
          <div class="brand-sub">App privata per te e i tuoi amici · Gemini + Spotify API</div>
        </div>
      </div>

      <div id="authArea">
        <a class="btn btn-primary" href="/api/auth/login" id="loginBtn">Accedi con Spotify</a>
      </div>
    </header>

    <div id="globalError" class="alert alert-error"></div>

    <!-- Stato non autenticato -->
    <section id="loggedOutCard" class="card hidden">
      <h2 class="hero-title">Scrivi un'idea, ottieni la tua playlist Spotify.</h2>
      <p class="hero-desc">
        Descrivi un mood, un mix di band o incolla una lista di album: l'AI seleziona i brani, li trova su Spotify senza duplicati e te li fa rivedere prima di creare la playlist sul tuo account.
      </p>
      <a class="btn btn-primary" href="/api/auth/login">Accedi con Spotify per iniziare</a>
      <p class="brand-sub" style="margin-top:14px;">
        Nota: l'app è riservata al proprietario e agli amici abilitati nella Spotify Developer Dashboard.
      </p>
    </section>

    <!-- App autenticata -->
    <main id="appMain" class="hidden">
      <section class="card">
        <div class="segmented" role="tablist">
          <button type="button" id="modeAiBtn" class="active">✨ Prompt AI (Gemini)</button>
          <button type="button" id="modeDirectBtn">📝 Lista diretta</button>
        </div>

        <div id="aiMissingWarn" class="alert alert-warn">
          Chiave <code>GEMINI_API_KEY</code> non ancora impostata sul server: puoi comunque usare subito la modalità <strong>Lista diretta</strong> (un brano per riga: <code>Artista - Titolo</code>).
        </div>

        <label class="field-label" for="promptInput" id="promptLabel">
          Descrivi la playlist che vuoi creare (va bene sia una frase breve sia una lista di band/album)
        </label>
        <textarea
          id="promptInput"
          placeholder="Es: Crea una playlist tra The Clash, The Police e Rolling Stones con 30 pezzi energici perfetti per un viaggio in macchina..."
        ></textarea>

        <div class="chips" id="exampleChips">
          <button type="button" class="chip" data-prompt="Crea una playlist energica tra The Clash, The Police, The Jam e Rolling Stones: punk melodico, new wave e rock classico inglese">🎸 Clash, Police &amp; Stones</button>
          <button type="button" class="chip" data-prompt="Playlist per correre la mattina: ritmo alto anni 80, synth-pop, new wave e rock energico, zero ballate lente">🏃 Corsa anni '80</button>
          <button type="button" class="chip" data-prompt="Musica calda e rilassata per cucinare la sera con amici: soul classico, jazz groove e funk morbido">🍷 Cena soul &amp; groove</button>
          <button type="button" class="chip" data-prompt="Cantautorato e indie rock italiano notturno per guidare in autostrada">🌙 Notturna italiana</button>
        </div>

        <div class="controls-row">
          <div class="control-inline" id="countWrap">
            <label for="targetCount">Brani:</label>
            <select id="targetCount">
              <option value="0">Automatico (dal prompt)</option>
              <option value="20">Circa 20 brani</option>
              <option value="35" selected>Circa 35 brani</option>
              <option value="50">Circa 50 brani</option>
            </select>
          </div>

          <button type="button" class="btn btn-primary" id="generateBtn">
            Genera anteprima
          </button>
        </div>
      </section>

      <!-- Risultato creazione finale -->
      <section id="createdCard" class="card hidden">
        <div class="alert alert-success show" style="margin-bottom:0;">
          <strong id="createdTitle">Playlist creata su Spotify!</strong>
          <div id="createdMeta" style="margin-top:4px;font-size:0.86rem;"></div>
          <div class="success-actions">
            <a id="createdLink" class="btn btn-primary" href="#" target="_blank" rel="noopener">Apri su Spotify ↗</a>
            <button type="button" class="btn btn-ghost" id="resetBtn">Crea un'altra playlist</button>
          </div>
        </div>
      </section>

      <!-- Anteprima modificabile -->
      <section id="previewCard" class="card hidden">
        <div class="grid-2">
          <div>
            <label class="field-label" for="playlistName">Nome playlist</label>
            <input type="text" id="playlistName" maxlength="100" />
          </div>
          <div>
            <label class="field-label" for="playlistDesc">Descrizione</label>
            <input type="text" id="playlistDesc" maxlength="300" />
          </div>
        </div>

        <div class="meta-bar">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="badge" id="trackCountBadge">0 brani</span>
            <span class="badge" id="durationBadge">0 min</span>
            <span class="badge hidden" id="dupBadge"></span>
          </div>

          <label class="switch-label">
            <input type="checkbox" id="isPublicCheck" />
            Rendi pubblica (di default è privata)
          </label>
        </div>

        <div id="progressWrap" class="progress-wrap hidden">
          <div class="progress-label">
            <span id="progressText">Ricerca su Spotify in corso...</span>
            <span id="progressPct">0%</span>
          </div>
          <div class="progress-track">
            <div id="progressBar" class="progress-bar"></div>
          </div>
        </div>

        <div id="notFoundBox" class="alert alert-warn">
          <strong>Brani non trovati su Spotify:</strong>
          <ul id="notFoundList" class="not-found-list"></ul>
        </div>

        <div id="trackList" class="track-list"></div>

        <div class="controls-row" style="margin-top:18px;">
          <span class="brand-sub">Puoi rimuovere singoli brani cliccando ✕ prima di salvare.</span>
          <button type="button" class="btn btn-primary" id="createBtn">
            Salva playlist su Spotify
          </button>
        </div>
      </section>
    </main>

    <footer>
      Accesso protetto tramite Spotify OAuth · Nessun dato salvato su database esterni.
    </footer>
  </div>

  <script>
    const state = {
      user: null,
      aiConfigured: true,
      mode: "ai",
      tracks: [],
      notFound: [],
      duplicatesSkipped: 0,
    };

    const $ = (id) => document.getElementById(id);

    function showError(msg) {
      const box = $("globalError");
      if (!msg) {
        box.classList.remove("show");
        box.textContent = "";
        return;
      }
      box.textContent = msg;
      box.classList.add("show");
    }

    function formatDuration(ms) {
      const totalSec = Math.floor((ms || 0) / 1000);
      const min = Math.floor(totalSec / 60);
      const sec = totalSec % 60;
      return min + ":" + String(sec).padStart(2, "0");
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function setMode(mode) {
      state.mode = mode;
      $("modeAiBtn").classList.toggle("active", mode === "ai");
      $("modeDirectBtn").classList.toggle("active", mode === "direct");
      $("countWrap").classList.toggle("hidden", mode === "direct");
      $("exampleChips").classList.toggle("hidden", mode === "direct");
      if (mode === "direct") {
        $("promptLabel").textContent = 'Incolla un brano per riga nel formato "Artista - Titolo"';
        $("promptInput").placeholder = "The Jam - Town Called Malice\\nThe Specials - Ghost Town\\nBlondie - Call Me";
      } else {
        $("promptLabel").textContent = "Descrivi la playlist che vuoi creare (va bene sia una frase breve sia una lista di band/album)";
        $("promptInput").placeholder = "Es: Crea una playlist tra The Clash, The Police e Rolling Stones con 30 pezzi energici perfetti per un viaggio in macchina...";
      }
    }

    function renderTracks() {
      const list = $("trackList");
      list.innerHTML = "";

      const totalMs = state.tracks.reduce((sum, t) => sum + (t.durationMs || 0), 0);
      const totalMin = Math.round(totalMs / 60000);
      $("trackCountBadge").textContent = state.tracks.length + (state.tracks.length === 1 ? " brano" : " brani");
      $("durationBadge").textContent = totalMin >= 60
        ? Math.floor(totalMin / 60) + " h " + (totalMin % 60) + " min"
        : totalMin + " min";

      if (state.duplicatesSkipped > 0) {
        $("dupBadge").textContent = state.duplicatesSkipped + " duplicati evitati";
        $("dupBadge").classList.remove("hidden");
      } else {
        $("dupBadge").classList.add("hidden");
      }

      if (state.notFound.length > 0) {
        $("notFoundBox").classList.add("show");
        $("notFoundList").innerHTML = state.notFound
          .map((item) => "<li>" + escapeHtml(item) + "</li>")
          .join("");
      } else {
        $("notFoundBox").classList.remove("show");
      }

      state.tracks.forEach((track, idx) => {
        const row = document.createElement("div");
        row.className = "track-row";
        const imgHtml = track.albumImage
          ? '<img class="track-cover" src="' + escapeHtml(track.albumImage) + '" alt="" loading="lazy" />'
          : '<div class="track-cover"></div>';
        row.innerHTML =
          imgHtml +
          '<div class="track-info">' +
            '<div class="track-title">' + escapeHtml(track.title) + '</div>' +
            '<div class="track-sub">' + escapeHtml(track.artists) + ' · ' + escapeHtml(track.album) + '</div>' +
          '</div>' +
          '<span class="track-dur">' + formatDuration(track.durationMs) + '</span>' +
          '<div style="display:flex;gap:4px;">' +
            '<a class="icon-btn" href="' + escapeHtml(track.spotifyUrl) + '" target="_blank" rel="noopener" title="Apri su Spotify">↗</a>' +
            '<button type="button" class="icon-btn remove" data-idx="' + idx + '" title="Rimuovi brano">✕</button>' +
          '</div>';
        list.appendChild(row);
      });

      $("createBtn").disabled = state.tracks.length === 0;
    }

    async function loadSession() {
      const params = new URLSearchParams(window.location.search);
      const authError = params.get("auth_error");
      if (authError) {
        showError("Accesso Spotify non completato (" + authError + "). Riprova.");
        history.replaceState({}, "", "/");
      }

      const resp = await fetch("/api/me");
      const data = await resp.json();
      state.user = data.user;
      state.aiConfigured = Boolean(data.aiConfigured);

      if (data.authenticated && data.user) {
        $("loggedOutCard").classList.add("hidden");
        $("appMain").classList.remove("hidden");

        const avatar = data.user.avatarUrl
          ? '<img class="user-avatar" src="' + escapeHtml(data.user.avatarUrl) + '" alt="" />'
          : '<div class="user-avatar">' + escapeHtml(data.user.displayName.slice(0, 1).toUpperCase()) + '</div>';

        $("authArea").innerHTML =
          '<div class="user-pill">' +
            avatar +
            '<span>' + escapeHtml(data.user.displayName) + '</span>' +
            '<button type="button" class="btn btn-ghost" id="logoutBtn" style="padding:4px 10px;">Esci</button>' +
          '</div>';

        $("logoutBtn").addEventListener("click", async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          window.location.reload();
        });

        if (!state.aiConfigured) {
          $("aiMissingWarn").classList.add("show");
        }
      } else {
        $("loggedOutCard").classList.remove("hidden");
        $("appMain").classList.add("hidden");
      }
    }

    $("modeAiBtn").addEventListener("click", () => setMode("ai"));
    $("modeDirectBtn").addEventListener("click", () => setMode("direct"));

    $("exampleChips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      $("promptInput").value = btn.getAttribute("data-prompt") || "";
      $("promptInput").focus();
    });

    $("trackList").addEventListener("click", (e) => {
      const btn = e.target.closest(".remove");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-idx"));
      state.tracks.splice(idx, 1);
      renderTracks();
    });

    $("generateBtn").addEventListener("click", async () => {
      showError("");
      const prompt = $("promptInput").value.trim();
      if (!prompt) {
        showError("Scrivi prima un prompt o incolla una lista di brani.");
        return;
      }

      const btn = $("generateBtn");
      const originalLabel = btn.textContent;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> ' + (state.mode === "ai" ? "Gemini sta scegliendo i brani..." : "Preparazione lista...");
      $("createdCard").classList.add("hidden");

      try {
        const targetVal = Number($("targetCount").value || "0");
        const planResp = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            mode: state.mode,
            targetCount: targetVal > 0 ? targetVal : null,
          }),
        });

        const planData = await planResp.json();
        if (!planResp.ok) {
          throw new Error(planData.error || "Errore durante la generazione della scaletta.");
        }

        const planned = planData.tracks || [];
        state.tracks = [];
        state.notFound = [];
        state.duplicatesSkipped = 0;

        $("playlistName").value = planData.playlistName || "Nuova Playlist";
        $("playlistDesc").value = planData.description || "";
        $("previewCard").classList.remove("hidden");
        $("progressWrap").classList.remove("hidden");
        $("createBtn").disabled = true;
        renderTracks();
        $("previewCard").scrollIntoView({ behavior: "smooth", block: "start" });

        const seenUris = new Set();
        const seenKeys = new Set();
        const chunkSize = 12;
        let processed = 0;

        for (let i = 0; i < planned.length; i += chunkSize) {
          const chunk = planned.slice(i, i + chunkSize);
          const pct = Math.round((processed / planned.length) * 100);
          $("progressText").textContent = "Cerco su Spotify (" + processed + " / " + planned.length + " brani)...";
          $("progressPct").textContent = pct + "%";
          $("progressBar").style.width = pct + "%";
          btn.innerHTML = '<span class="spinner"></span> Spotify ' + processed + "/" + planned.length + "...";

          const resResp = await fetch("/api/resolve", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tracks: chunk }),
          });
          const resData = await resResp.json();
          if (!resResp.ok) {
            throw new Error(resData.error || "Errore durante la ricerca su Spotify.");
          }

          state.duplicatesSkipped += resData.duplicatesSkipped || 0;
          for (const missing of resData.notFound || []) {
            state.notFound.push(missing);
          }
          for (const tr of resData.tracks || []) {
            const key = (tr.artists.split(",")[0] + "::" + tr.title).toLowerCase().replace(/[^a-z0-9:]/g, "");
            if (seenUris.has(tr.uri) || seenKeys.has(key)) {
              state.duplicatesSkipped++;
              continue;
            }
            seenUris.add(tr.uri);
            seenKeys.add(key);
            state.tracks.push(tr);
          }

          processed = Math.min(processed + chunk.length, planned.length);
          renderTracks();
          $("createBtn").disabled = true;
        }

        $("progressText").textContent = "Completato! " + state.tracks.length + " brani trovati su Spotify.";
        $("progressPct").textContent = "100%";
        $("progressBar").style.width = "100%";
        setTimeout(() => $("progressWrap").classList.add("hidden"), 1200);
        $("createBtn").disabled = state.tracks.length === 0;
      } catch (err) {
        $("progressWrap").classList.add("hidden");
        showError(err.message || "Errore inatteso.");
      } finally {
        btn.disabled = false;
        btn.textContent = originalLabel;
      }
    });

    $("createBtn").addEventListener("click", async () => {
      showError("");
      const btn = $("createBtn");
      const originalLabel = btn.textContent;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Salvataggio su Spotify...';

      try {
        const resp = await fetch("/api/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: $("playlistName").value.trim(),
            description: $("playlistDesc").value.trim(),
            isPublic: $("isPublicCheck").checked,
            trackUris: state.tracks.map((t) => t.uri),
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || "Impossibile creare la playlist.");
        }

        $("createdTitle").textContent = 'Playlist "' + data.name + '" creata su Spotify!';
        $("createdMeta").textContent = data.trackCount + " brani aggiunti · " + (data.isPublic ? "Pubblica" : "Privata");
        $("createdLink").href = data.url;
        $("createdCard").classList.remove("hidden");
        $("previewCard").classList.add("hidden");
        $("createdCard").scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (err) {
        showError(err.message || "Errore durante il salvataggio.");
      } finally {
        btn.disabled = false;
        btn.textContent = originalLabel;
      }
    });

    $("resetBtn").addEventListener("click", () => {
      $("createdCard").classList.add("hidden");
      $("promptInput").focus();
    });

    loadSession().catch((err) => showError(err.message));
  </script>
</body>
</html>`;
}
