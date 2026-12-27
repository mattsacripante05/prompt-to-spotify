import { parseDirectTrackList, planPlaylistWithGemini } from "./gemini.ts";
import {
  buildCookie,
  decryptSession,
  encryptSession,
  OAUTH_STATE_COOKIE,
  parseCookies,
  randomHex,
  SESSION_COOKIE,
  timingSafeStringEqual,
} from "./session.ts";
import {
  buildAuthorizeUrl,
  createSpotifyPlaylist,
  ensureFreshSession,
  exchangeCodeForTokens,
  fetchCurrentUser,
  resolveTracksOnSpotify,
} from "./spotify.ts";
import type { AppEnv, PlannedTrack, SpotifySession } from "./types.ts";
import { renderAppHtml } from "./ui.ts";

function jsonResponse(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
}

function getRedirectUri(request: Request): string {
  const url = new URL(request.url);
  return `${url.origin}/callback`;
}

async function getAuthenticatedSession(
  request: Request,
  env: AppEnv,
): Promise<{ session: SpotifySession; setCookieHeader?: string } | null> {
  const cookies = parseCookies(request);
  const raw = cookies[SESSION_COOKIE];
  if (!raw || !env.SESSION_SECRET) return null;

  const decoded = await decryptSession(raw, env.SESSION_SECRET);
  if (!decoded) return null;

  const { session, refreshed } = await ensureFreshSession(env, decoded);
  if (!refreshed) {
    return { session };
  }

  const url = new URL(request.url);
  const encrypted = await encryptSession(session, env.SESSION_SECRET);
  return {
    session,
    setCookieHeader: buildCookie(SESSION_COOKIE, encrypted, {
      maxAge: 60 * 60 * 24 * 14,
      secure: url.protocol === "https:",
    }),
  };
}

export default {
  async fetch(request: Request, env: AppEnv): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    try {
      if (pathname === "/" && request.method === "GET") {
        return new Response(renderAppHtml(), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-cache",
          },
        });
      }

      if (pathname === "/api/me" && request.method === "GET") {
        const aiConfigured = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0);
        try {
          const auth = await getAuthenticatedSession(request, env);
          if (!auth) {
            return jsonResponse({ authenticated: false, user: null, aiConfigured });
          }
          const headers = new Headers();
          if (auth.setCookieHeader) {
            headers.append("Set-Cookie", auth.setCookieHeader);
          }
          return jsonResponse({ authenticated: true, user: auth.session.user, aiConfigured }, 200, headers);
        } catch {
          return jsonResponse({ authenticated: false, user: null, aiConfigured });
        }
      }

      if (pathname === "/api/auth/login" && request.method === "GET") {
        if (!env.SPOTIFY_CLIENT_ID || !env.SPOTIFY_CLIENT_SECRET || !env.SESSION_SECRET) {
          return jsonResponse(
            { error: "Configurazione server incompleta (mancano credenziali Spotify o SESSION_SECRET)." },
            500,
          );
        }

        const state = randomHex(20);
        const redirectUri = getRedirectUri(request);
        const authorizeUrl = buildAuthorizeUrl(env.SPOTIFY_CLIENT_ID, redirectUri, state);

        const headers = new Headers({ Location: authorizeUrl });
        headers.append(
          "Set-Cookie",
          buildCookie(OAUTH_STATE_COOKIE, state, {
            maxAge: 60 * 10,
            secure: url.protocol === "https:",
          }),
        );
        return new Response(null, { status: 302, headers });
      }

      if ((pathname === "/callback" || pathname === "/api/auth/callback") && request.method === "GET") {
        const errorParam = url.searchParams.get("error");
        if (errorParam) {
          return Response.redirect(`${url.origin}/?auth_error=${encodeURIComponent(errorParam)}`, 302);
        }

        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const cookies = parseCookies(request);
        const expectedState = cookies[OAUTH_STATE_COOKIE];

        if (!code || !state || !expectedState) {
          return Response.redirect(`${url.origin}/?auth_error=missing_state`, 302);
        }

        const stateMatches = await timingSafeStringEqual(state, expectedState);
        if (!stateMatches) {
          return Response.redirect(`${url.origin}/?auth_error=invalid_state`, 302);
        }

        const redirectUri = getRedirectUri(request);
        const tokens = await exchangeCodeForTokens(env, code, redirectUri);
        const user = await fetchCurrentUser(tokens.access_token);

        const session: SpotifySession = {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token ?? "",
          expiresAt: Date.now() + tokens.expires_in * 1000,
          user,
        };

        const encrypted = await encryptSession(session, env.SESSION_SECRET);
        const isSecure = url.protocol === "https:";
        const headers = new Headers({ Location: `${url.origin}/` });
        headers.append(
          "Set-Cookie",
          buildCookie(SESSION_COOKIE, encrypted, {
            maxAge: 60 * 60 * 24 * 14,
            secure: isSecure,
          }),
        );
        headers.append(
          "Set-Cookie",
          buildCookie(OAUTH_STATE_COOKIE, "", {
            maxAge: 0,
            secure: isSecure,
          }),
        );

        console.log(JSON.stringify({ event: "spotify_login_ok", userId: user.id }));
        return new Response(null, { status: 302, headers });
      }

      if (pathname === "/api/auth/logout" && request.method === "POST") {
        const headers = new Headers();
        headers.append(
          "Set-Cookie",
          buildCookie(SESSION_COOKIE, "", {
            maxAge: 0,
            secure: url.protocol === "https:",
          }),
        );
        return jsonResponse({ ok: true }, 200, headers);
      }

      if (pathname === "/api/plan" && request.method === "POST") {
        const auth = await getAuthenticatedSession(request, env);
        if (!auth) {
          return jsonResponse({ error: "Accedi prima con il tuo account Spotify." }, 401);
        }

        const body = (await request.json()) as {
          prompt?: string;
          targetCount?: number | null;
          mode?: "ai" | "direct";
        };
        const prompt = (body.prompt ?? "").trim();
        if (!prompt) {
          return jsonResponse({ error: "Inserisci un prompt o una lista di brani." }, 400);
        }
        if (prompt.length > 8000) {
          return jsonResponse({ error: "Prompt troppo lungo (massimo 8000 caratteri)." }, 400);
        }

        const mode = body.mode === "direct" ? "direct" : "ai";
        let plan;
        let usedAi = false;

        if (mode === "direct") {
          plan = parseDirectTrackList(prompt);
        } else {
          const geminiKey = env.GEMINI_API_KEY?.trim();
          if (!geminiKey) {
            return jsonResponse(
              {
                error:
                  "Chiave GEMINI_API_KEY non ancora configurata sul server. Aggiungila oppure usa la modalità 'Lista diretta'.",
              },
              503,
            );
          }
          plan = await planPlaylistWithGemini(geminiKey, prompt, body.targetCount ?? null);
          usedAi = true;
        }

        const headers = new Headers();
        if (auth.setCookieHeader) {
          headers.append("Set-Cookie", auth.setCookieHeader);
        }

        console.log(
          JSON.stringify({
            event: "playlist_plan_ready",
            userId: auth.session.user.id,
            usedAi,
            plannedCount: plan.tracks.length,
          }),
        );
        return jsonResponse(
          {
            playlistName: plan.playlistName,
            description: plan.description,
            tracks: plan.tracks,
            usedAi,
          },
          200,
          headers,
        );
      }

      if (pathname === "/api/resolve" && request.method === "POST") {
        const auth = await getAuthenticatedSession(request, env);
        if (!auth) {
          return jsonResponse({ error: "Accedi prima con il tuo account Spotify." }, 401);
        }

        const body = (await request.json()) as { tracks?: PlannedTrack[] };
        const incoming = Array.isArray(body.tracks) ? body.tracks : [];
        // Massimo 15 brani per invocazione così restiamo ben sotto il limite di 50 subrequest del piano gratuito Cloudflare
        const batch = incoming
          .slice(0, 15)
          .map((t) => ({
            artist: String(t?.artist ?? "").trim(),
            title: String(t?.title ?? "").trim(),
            album: t?.album ? String(t.album).trim() : undefined,
          }))
          .filter((t) => t.artist.length > 0 && t.title.length > 0);

        if (batch.length === 0) {
          return jsonResponse({ tracks: [], notFound: [], duplicatesSkipped: 0 });
        }

        const resolved = await resolveTracksOnSpotify(auth.session.accessToken, batch);

        const headers = new Headers();
        if (auth.setCookieHeader) {
          headers.append("Set-Cookie", auth.setCookieHeader);
        }
        return jsonResponse(resolved, 200, headers);
      }

      if (pathname === "/api/create" && request.method === "POST") {
        const auth = await getAuthenticatedSession(request, env);
        if (!auth) {
          return jsonResponse({ error: "Accedi prima con il tuo account Spotify." }, 401);
        }

        const body = (await request.json()) as {
          name?: string;
          description?: string;
          isPublic?: boolean;
          trackUris?: string[];
        };

        const name = (body.name ?? "").trim();
        const description = (body.description ?? "").trim();
        const isPublic = Boolean(body.isPublic);
        const trackUris = Array.isArray(body.trackUris) ? body.trackUris : [];

        if (!name) {
          return jsonResponse({ error: "Inserisci un titolo per la playlist." }, 400);
        }
        if (trackUris.length === 0) {
          return jsonResponse({ error: "Seleziona almeno un brano da inserire nella playlist." }, 400);
        }

        const created = await createSpotifyPlaylist(
          auth.session.accessToken,
          name,
          description,
          isPublic,
          trackUris,
        );

        const headers = new Headers();
        if (auth.setCookieHeader) {
          headers.append("Set-Cookie", auth.setCookieHeader);
        }

        console.log(
          JSON.stringify({
            event: "playlist_created",
            userId: auth.session.user.id,
            playlistId: created.id,
            trackCount: created.trackCount,
            isPublic: created.isPublic,
          }),
        );
        return jsonResponse(created, 201, headers);
      }

      return jsonResponse({ error: "Endpoint non trovato" }, 404);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Errore interno del server";
      console.error(JSON.stringify({ event: "unhandled_error", path: pathname, error: message }));
      return jsonResponse({ error: message }, 500);
    }
  },
} satisfies ExportedHandler<AppEnv>;
