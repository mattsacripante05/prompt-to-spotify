import { GoogleGenAI } from "@google/genai";
import type { PlannedTrack, PlaylistPlan } from "./types.ts";

const PLAYLIST_SCHEMA = {
  type: "object",
  properties: {
    playlist_name: {
      type: "string",
      description: "Titolo breve, evocativo e naturale per la playlist Spotify (max 80 caratteri).",
    },
    description: {
      type: "string",
      description: "Breve descrizione della playlist in italiano (max 220 caratteri).",
    },
    tracks: {
      type: "array",
      description: "Elenco ordinato e privo di duplicati dei brani reali esistenti su Spotify.",
      items: {
        type: "object",
        properties: {
          artist: {
            type: "string",
            description: "Nome ufficiale dell'artista o band (come appare su Spotify).",
          },
          title: {
            type: "string",
            description: "Titolo esatto del brano originale da studio (senza suffissi tipo Remaster).",
          },
          album: {
            type: "string",
            description: "Titolo dell'album originale se rilevante, altrimenti stringa vuota.",
          },
        },
        required: ["artist", "title"],
      },
    },
  },
  required: ["playlist_name", "description", "tracks"],
};

const SYSTEM_INSTRUCTION = `Sei un esperto curatore musicale e DJ.
Ricevi una richiesta libera di un utente (può essere breve come "rock anni 80 per correre", oppure dettagliata con artisti, brani esatti e album specifici).

Regole fondamentali:
1. Scegli SOLO brani reali, pubblicati ufficialmente e facilmente reperibili su Spotify. Non inventare mai titoli.
2. Se l'utente elenca brani esatti, includili TUTTI fedelmente.
3. Se l'utente cita album o band, seleziona i 2-3 brani più rappresentativi di ciascuno (o il numero richiesto dall'utente), evitando duplicati con eventuali brani esatti già elencati.
4. Usa i nomi ufficiali degli artisti così come appaiono su Spotify (es. "Faces", "Pretenders", "Hüsker Dü", "Elvis Costello & The Attractions").
5. Evita versioni live, remix o karaoke a meno che l'utente non li richieda esplicitamente.
6. Non inserire mai lo stesso brano due volte.
7. Se l'utente indica un titolo specifico per la playlist, usa esattamente quello; altrimenti inventane uno bello e coerente in italiano (o nella lingua del prompt).
8. Rispondi esclusivamente con JSON valido conforme allo schema.`;

interface RawGeminiPlan {
  playlist_name?: string;
  description?: string;
  tracks?: Array<{
    artist?: string;
    title?: string;
    album?: string;
  }>;
}

export async function planPlaylistWithGemini(
  apiKey: string,
  prompt: string,
  targetCount: number | null,
): Promise<PlaylistPlan> {
  const ai = new GoogleGenAI({ apiKey });

  const countHint =
    targetCount && targetCount > 0
      ? `\n\nIndicazione sul numero di brani: punta a circa ${targetCount} brani (a meno che il prompt non elenchi già un numero preciso diverso di brani/album).`
      : "";

  const interaction = await ai.interactions.create({
    model: "gemini-3.5-flash-lite",
    system_instruction: SYSTEM_INSTRUCTION,
    input: `${prompt.trim()}${countHint}`,
    store: false,
    generation_config: {
      thinking_level: "minimal",
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: PLAYLIST_SCHEMA,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("Gemini non ha restituito alcun risultato.");
  }

  let parsed: RawGeminiPlan;
  try {
    parsed = JSON.parse(rawText) as RawGeminiPlan;
  } catch {
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    parsed = JSON.parse(cleaned) as RawGeminiPlan;
  }

  const tracks: PlannedTrack[] = (parsed.tracks ?? [])
    .map((t) => ({
      artist: (t.artist ?? "").trim(),
      title: (t.title ?? "").trim(),
      album: (t.album ?? "").trim() || undefined,
    }))
    .filter((t) => t.artist.length > 0 && t.title.length > 0)
    .slice(0, 120);

  if (tracks.length === 0) {
    throw new Error("Nessun brano riconosciuto dal prompt. Prova a essere leggermente più specifico.");
  }

  return {
    playlistName: (parsed.playlist_name ?? "La mia playlist AI").trim().slice(0, 100),
    description: (parsed.description ?? "Creata con Prompt → Spotify").trim().slice(0, 300),
    tracks,
  };
}

/**
 * Fallback / modalità diretta senza AI: accetta righe nel formato "Artista - Brano"
 * (eventualmente precedute da "-", "*", "1.", ecc.).
 */
export function parseDirectTrackList(input: string): PlaylistPlan {
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const tracks: PlannedTrack[] = [];
  for (const rawLine of lines) {
    const cleaned = rawLine.replace(/^[-*•\d.)\s]+/, "").trim();
    const sepMatch = cleaned.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (!sepMatch) continue;
    const artist = sepMatch[1].trim();
    const title = sepMatch[2].trim();
    if (artist && title) {
      tracks.push({ artist, title });
    }
  }

  if (tracks.length === 0) {
    throw new Error(
      'In modalità lista diretta inserisci un brano per riga nel formato "Artista - Titolo" (es. "The Clash - London Calling").',
    );
  }

  return {
    playlistName: "Nuova Playlist",
    description: "Creata da lista diretta con Prompt → Spotify.",
    tracks: tracks.slice(0, 120),
  };
}
