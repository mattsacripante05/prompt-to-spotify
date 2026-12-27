export interface AppEnv {
  SPOTIFY_CLIENT_ID: string;
  SPOTIFY_CLIENT_SECRET: string;
  GEMINI_API_KEY?: string;
  SESSION_SECRET: string;
}

export interface SpotifySession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // epoch ms
  user: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

export interface PlannedTrack {
  artist: string;
  title: string;
  album?: string;
}

export interface PlaylistPlan {
  playlistName: string;
  description: string;
  tracks: PlannedTrack[];
}

export interface ResolvedTrack {
  uri: string;
  id: string;
  title: string;
  artists: string;
  album: string;
  albumImage: string | null;
  spotifyUrl: string;
  durationMs: number;
}

export interface ResolveResponse {
  tracks: ResolvedTrack[];
  notFound: string[];
  duplicatesSkipped: number;
}
