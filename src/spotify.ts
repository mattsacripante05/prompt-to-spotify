import type { AppEnv, PlannedTrack, ResolvedTrack, SpotifySession } from "./types.ts";

const SPOTIFY_ACCOUNTS = "https://accounts.spotify.com";
const SPOTIFY_API = "https://api.spotify.com/v1";
const SPOTIFY_SCOPES = "playlist-modify-private playlist-modify-public";

export function buildAuthorizeUrl(clientId: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: SPOTIFY_SCOPES,
    redirect_uri: redirectUri,
    state,
    show_dialog: "true",
  });
  return `${SPOTIFY_ACCOUNTS}/authorize?${params.toString()}`;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
  expires_in: number;
  refresh_token?: string;
}

export async function exchangeCodeForTokens(
  env: AppEnv,
  code: string,
  redirectUri: string,
): Promise<TokenResponse> {
  const auth = btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`);
  const resp = await fetch(`${SPOTIFY_ACCOUNTS}/api/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Errore autenticazione Spotify (${resp.status}): ${errText.slice(0, 200)}`);
  }
  return (await resp.json()) as TokenResponse;
}

export async function refreshAccessToken(
  env: AppEnv,
  refreshToken: string,
): Promise<TokenResponse> {
  const auth = btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`);
  const resp = await fetch(`${SPOTIFY_ACCOUNTS}/api/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!resp.ok) {
    throw new Error(`Sessione Spotify scaduta (${resp.status}). Effettua nuovamente il login.`);
  }
  return (await resp.json()) as TokenResponse;
}

export async function ensureFreshSession(
  env: AppEnv,
  session: SpotifySession,
): Promise<{ session: SpotifySession; refreshed: boolean }> {
  if (Date.now() < session.expiresAt - 60_000) {
    return { session, refreshed: false };
  }
  if (!session.refreshToken) {
    throw new Error("Sessione Spotify scaduta. Effettua nuovamente il login.");
  }
  const refreshedTokens = await refreshAccessToken(env, session.refreshToken);
  const updated: SpotifySession = {
    ...session,
    accessToken: refreshedTokens.access_token,
    refreshToken: refreshedTokens.refresh_token ?? session.refreshToken,
    expiresAt: Date.now() + refreshedTokens.expires_in * 1000,
  };
  return { session: updated, refreshed: true };
}

interface SpotifyUserResponse {
  id: string;
  display_name?: string | null;
  images?: Array<{ url: string }>;
}

export async function fetchCurrentUser(accessToken: string): Promise<SpotifySession["user"]> {
  const resp = await fetch(`${SPOTIFY_API}/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (resp.status === 403) {
    throw new Error(
      "Accesso negato da Spotify (403). Assicurati che la tua email Spotify sia stata aggiunta tra gli utenti autorizzati nella Spotify Developer Dashboard.",
    );
  }
  if (!resp.ok) {
    throw new Error(`Impossibile leggere il profilo Spotify (${resp.status}).`);
  }
  const data = (await resp.json()) as SpotifyUserResponse;
  return {
    id: data.id,
    displayName: data.display_name || data.id,
    avatarUrl: data.images?.[0]?.url ?? null,
  };
}

function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripRemasterSuffix(title: string): string {
  const cleaned = title
    .replace(/\s*-\s*.*?(remaster|mono|stereo|single|version|edit|mix|anniversary).*$/i, "")
    .replace(/\s*\(.*?(remaster|mono|stereo|single|version|edit|mix|anniversary).*?\)/gi, "");
  return normalize(cleaned);
}

interface SpotifyTrackItem {
  id: string;
  uri: string;
  name: string;
  popularity?: number;
  duration_ms?: number;
  external_urls?: { spotify?: string };
  artists: Array<{ name: string }>;
  album: {
    name: string;
    images?: Array<{ url: string }>;
  };
}

function artistMatches(artists: Array<{ name: string }>, targetArtist: string): boolean {
  const target = normalize(targetArtist);
  const targetNoThe = target.replace(/^the\s+/, "");
  const targets = new Set([target, targetNoThe]);

  for (const a of artists) {
    const cand = normalize(a.name);
    const candNoThe = cand.replace(/^the\s+/, "");
    if (targets.has(cand) || targets.has(candNoThe)) return true;
    for (const t of targets) {
      if (t.length >= 4 && (t.includes(cand) || cand.includes(t))) {
        return true;
      }
    }
  }
  return false;
}

function scoreCandidate(item: SpotifyTrackItem, target: PlannedTrack): number {
  if (!artistMatches(item.artists, target.artist)) return -10_000;

  let score = 0;
  const candRaw = item.name;
  const candNorm = normalize(candRaw);
  const candBase = stripRemasterSuffix(candRaw);
  const targetNorm = normalize(target.title);

  if (candNorm === targetNorm || candBase === targetNorm) {
    score += 100;
  } else if (candNorm.includes(targetNorm) || targetNorm.includes(candBase)) {
    score += 65;
  } else {
    return -5_000;
  }

  const badKeywords = ["karaoke", "tribute", "made famous", "instrumental", "live at", "live in", "live from", "(live"];
  const lowerTitle = candRaw.toLowerCase();
  const lowerAlbum = item.album.name.toLowerCase();
  if (badKeywords.some((k) => lowerTitle.includes(k) || lowerAlbum.includes(k))) {
    score -= 80;
  }

  if (target.album) {
    const targetAlb = normalize(target.album);
    const candAlb = normalize(item.album.name);
    if (candAlb === targetAlb) {
      score += 60;
    } else if (candAlb.includes(targetAlb) || targetAlb.includes(candAlb)) {
      score += 40;
    }
  }

  score += Math.round((item.popularity ?? 0) * 0.25);
  return score;
}

async function spotifyFetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  let attempt = 0;
  while (attempt < 3) {
    const resp = await fetch(url, init);
    if (resp.status !== 429) return resp;
    const retryAfter = Number(resp.headers.get("Retry-After") ?? "1");
    const waitMs = Math.min(Math.max(retryAfter, 1), 5) * 1000;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    attempt++;
  }
  return fetch(url, init);
}

async function searchSingleTrack(
  accessToken: string,
  target: PlannedTrack,
): Promise<SpotifyTrackItem | null> {
  // Prima query: filtro preciso su titolo+artista (senza vincolare l'album che spesso differisce per edizioni Remaster/Deluxe).
  // Lo scoring locale premia comunque l'album esatto tra gli 8 risultati restituiti.
  const queries: string[] = [
    `track:"${target.title}" artist:"${target.artist}"`,
    `${target.artist} ${target.title}`,
  ];

  let bestItem: SpotifyTrackItem | null = null;
  let bestScore = -1;

  for (const q of queries) {
    const url = `${SPOTIFY_API}/search?${new URLSearchParams({
      q,
      type: "track",
      limit: "8",
    }).toString()}`;

    const resp = await spotifyFetchWithRetry(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!resp.ok) continue;

    const data = (await resp.json()) as { tracks?: { items?: SpotifyTrackItem[] } };
    const items = data.tracks?.items ?? [];
    for (const item of items) {
      const sc = scoreCandidate(item, target);
      if (sc > bestScore) {
        bestScore = sc;
        bestItem = item;
      }
    }

    if (bestScore >= 65) {
      break;
    }
  }

  return bestScore >= 20 ? bestItem : null;
}

export async function resolveTracksOnSpotify(
  accessToken: string,
  planned: PlannedTrack[],
): Promise<{ tracks: ResolvedTrack[]; notFound: string[]; duplicatesSkipped: number }> {
  const concurrency = 5;
  const rawResults: Array<{ target: PlannedTrack; item: SpotifyTrackItem | null }> = new Array(planned.length);

  let cursor = 0;
  async function worker() {
    while (cursor < planned.length) {
      const idx = cursor++;
      const target = planned[idx];
      const item = await searchSingleTrack(accessToken, target);
      rawResults[idx] = { target, item };
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, planned.length) }, () => worker()));

  const seenUris = new Set<string>();
  const seenKeys = new Set<string>();
  const tracks: ResolvedTrack[] = [];
  const notFound: string[] = [];
  let duplicatesSkipped = 0;

  for (const entry of rawResults) {
    if (!entry?.item) {
      if (entry?.target) {
        const albPart = entry.target.album ? ` (${entry.target.album})` : "";
        notFound.push(`${entry.target.artist} - ${entry.target.title}${albPart}`);
      }
      continue;
    }

    const item = entry.item;
    const primaryArtist = normalize(item.artists[0]?.name ?? "");
    const songKey = `${primaryArtist}::${stripRemasterSuffix(item.name)}`;

    if (seenUris.has(item.uri) || seenKeys.has(songKey)) {
      duplicatesSkipped++;
      continue;
    }

    seenUris.add(item.uri);
    seenKeys.add(songKey);

    tracks.push({
      uri: item.uri,
      id: item.id,
      title: item.name,
      artists: item.artists.map((a) => a.name).join(", "),
      album: item.album.name,
      albumImage: item.album.images?.[item.album.images.length - 1]?.url ?? item.album.images?.[0]?.url ?? null,
      spotifyUrl: item.external_urls?.spotify ?? `https://open.spotify.com/track/${item.id}`,
      durationMs: item.duration_ms ?? 0,
    });
  }

  return { tracks, notFound, duplicatesSkipped };
}

export async function createSpotifyPlaylist(
  accessToken: string,
  name: string,
  description: string,
  isPublic: boolean,
  trackUris: string[],
): Promise<{ id: string; url: string; name: string; trackCount: number; isPublic: boolean }> {
  const uniqueUris = Array.from(new Set(trackUris.filter((u) => u.startsWith("spotify:track:"))));
  if (uniqueUris.length === 0) {
    throw new Error("Nessun brano valido da aggiungere alla playlist.");
  }

  const createResp = await spotifyFetchWithRetry(`${SPOTIFY_API}/me/playlists`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: name.trim() || "Nuova Playlist",
      description: description.trim(),
      public: isPublic,
    }),
  });

  if (!createResp.ok) {
    const errText = await createResp.text();
    throw new Error(`Errore creazione playlist Spotify (${createResp.status}): ${errText.slice(0, 200)}`);
  }

  const playlist = (await createResp.json()) as {
    id: string;
    name: string;
    external_urls?: { spotify?: string };
  };

  for (let i = 0; i < uniqueUris.length; i += 100) {
    const batch = uniqueUris.slice(i, i + 100);
    const addResp = await spotifyFetchWithRetry(`${SPOTIFY_API}/playlists/${playlist.id}/items`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ uris: batch }),
    });
    if (!addResp.ok) {
      const errText = await addResp.text();
      throw new Error(`Errore aggiunta brani (${addResp.status}): ${errText.slice(0, 200)}`);
    }
  }

  return {
    id: playlist.id,
    url: playlist.external_urls?.spotify ?? `https://open.spotify.com/playlist/${playlist.id}`,
    name: playlist.name,
    trackCount: uniqueUris.length,
    isPublic,
  };
}
