/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reproductor de Audio Minimalista Multi-Fuente para Modo Pantalla TV ("TvMusicPlayer").
 * - 4 fuentes reales: Radio Barbería Open Source (HTML5 <audio> Icecast HTTPS),
 *   YouTube Music / YouTube Embed, Spotify Embed Oficial y Apple Music Embed Oficial.
 * - Dos estados: píldora compacta flotante en la barra superior + panel de configuración
 *   desplegable que se cierra automáticamente al aplicar.
 * - Persistencia en localStorage bajo la clave 'barber_tv_music_config'.
 * - Historial de las últimas 5 fuentes/playlists utilizadas en 'barber_tv_music_recent_history'
 *   para acceso rápido en 1 clic sin volver a pegar enlaces.
 * - Sincronización en tiempo real de Play/Pause y fuente activa con otros reproductores
 *   de la barbería mediante BroadcastChannel ('barber_tv_music_sync_channel').
 * - Validación estricta de hosts permitidos para cualquier enlace pegado en iframes.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  X,
  Check,
  Radio,
  Link2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  History,
  Wifi,
  Trash2,
} from 'lucide-react';

export type TvMusicSource = 'radio' | 'youtube' | 'spotify' | 'apple_music';

export interface RadioStationPreset {
  id: string;
  name: string;
  genre: string;
  streamUrl: string;
}

export interface TvMusicConfig {
  source: TvMusicSource;
  radioStationId: string;
  volume: number; // 0 a 1
  muted: boolean;
  youtubeUrl: string;
  spotifyUrl: string;
  appleMusicUrl: string;
  syncEnabled: boolean;
}

export interface TvMusicRecentItem {
  id: string;
  source: TvMusicSource;
  title: string;
  subtitle: string;
  value: string; // stationId para radio o URL para embeds
  usedAtLabel: string;
}

interface TvMusicBroadcastMessage {
  senderId: string;
  type: 'SYNC_PLAYBACK' | 'SYNC_FULL_STATE';
  isPlaying: boolean;
  config: Omit<TvMusicConfig, 'syncEnabled'>;
  sentAtLabel: string;
}

export const TV_MUSIC_STORAGE_KEY = 'barber_tv_music_config';
export const TV_MUSIC_RECENT_HISTORY_KEY = 'barber_tv_music_recent_history';
export const TV_MUSIC_BROADCAST_CHANNEL = 'barber_tv_music_sync_channel';
const MAX_RECENT_MUSIC_ITEMS = 5;

const RADIO_STATIONS: RadioStationPreset[] = [
  {
    id: 'somafm-groovesalad',
    name: 'Groove Salad Lounge',
    genre: 'Lo-Fi Beats & Chillhop',
    streamUrl: 'https://ice2.somafm.com/groovesalad-128-mp3',
  },
  {
    id: 'somafm-fluid',
    name: 'Fluid Barber Beats',
    genre: 'Instrumental Hip-Hop & Soul',
    streamUrl: 'https://ice2.somafm.com/fluid-128-mp3',
  },
  {
    id: 'somafm-beatblender',
    name: 'Beat Blender Urban',
    genre: 'Deep House & Downtempo',
    streamUrl: 'https://ice2.somafm.com/beatblender-128-mp3',
  },
  {
    id: 'somafm-lush',
    name: 'Lush Velvet Lounge',
    genre: 'Ambiente Relajado de Barbería',
    streamUrl: 'https://ice2.somafm.com/lush-128-mp3',
  },
];

const DEFAULT_YOUTUBE_URL = 'https://www.youtube.com/watch?v=jfKfPfyJRdk';
const DEFAULT_SPOTIFY_URL =
  'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn';
const DEFAULT_APPLE_MUSIC_URL =
  'https://music.apple.com/us/playlist/lofi-girl-beats-to-relax-study-to/pl.u-2aoq8mqiGo7J6A0';

const DEFAULT_CONFIG: TvMusicConfig = {
  source: 'radio',
  radioStationId: RADIO_STATIONS[0].id,
  volume: 0.65,
  muted: false,
  youtubeUrl: DEFAULT_YOUTUBE_URL,
  spotifyUrl: DEFAULT_SPOTIFY_URL,
  appleMusicUrl: DEFAULT_APPLE_MUSIC_URL,
  syncEnabled: true,
};

const INITIAL_RECENT_HISTORY: TvMusicRecentItem[] = [
  {
    id: 'rec-radio-groovesalad',
    source: 'radio',
    title: 'Groove Salad Lounge',
    subtitle: 'Radio Open Source · Lo-Fi Beats & Chillhop',
    value: 'somafm-groovesalad',
    usedAtLabel: 'Reciente',
  },
  {
    id: 'rec-youtube-default',
    source: 'youtube',
    title: 'Barber Shop Vibe Mix',
    subtitle: 'YouTube Music · lofi hip hop radio',
    value: DEFAULT_YOUTUBE_URL,
    usedAtLabel: 'Preset',
  },
  {
    id: 'rec-spotify-default',
    source: 'spotify',
    title: 'Barber Lounge · Lo-Fi',
    subtitle: 'Spotify · Playlist Oficial',
    value: DEFAULT_SPOTIFY_URL,
    usedAtLabel: 'Preset',
  },
  {
    id: 'rec-apple-default',
    source: 'apple_music',
    title: 'Barber Chill · Apple Music',
    subtitle: 'Apple Music · Lo-Fi Beats',
    value: DEFAULT_APPLE_MUSIC_URL,
    usedAtLabel: 'Preset',
  },
  {
    id: 'rec-radio-fluid',
    source: 'radio',
    title: 'Fluid Barber Beats',
    subtitle: 'Radio Open Source · Instrumental Hip-Hop & Soul',
    value: 'somafm-fluid',
    usedAtLabel: 'Preset',
  },
];

function getNowTimeLabel(): string {
  try {
    return new Date().toLocaleTimeString('es-DO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return 'Ahora';
  }
}

function loadSavedMusicConfig(): TvMusicConfig {
  try {
    const raw = localStorage.getItem(TV_MUSIC_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<TvMusicConfig>;
    const validSources: TvMusicSource[] = [
      'radio',
      'youtube',
      'spotify',
      'apple_music',
    ];
    return {
      source:
        parsed.source && validSources.includes(parsed.source)
          ? parsed.source
          : DEFAULT_CONFIG.source,
      radioStationId:
        typeof parsed.radioStationId === 'string' &&
        RADIO_STATIONS.some((s) => s.id === parsed.radioStationId)
          ? parsed.radioStationId
          : DEFAULT_CONFIG.radioStationId,
      volume:
        typeof parsed.volume === 'number' &&
        parsed.volume >= 0 &&
        parsed.volume <= 1
          ? parsed.volume
          : DEFAULT_CONFIG.volume,
      muted: Boolean(parsed.muted),
      youtubeUrl:
        typeof parsed.youtubeUrl === 'string' && parsed.youtubeUrl.trim()
          ? parsed.youtubeUrl.trim()
          : DEFAULT_YOUTUBE_URL,
      spotifyUrl:
        typeof parsed.spotifyUrl === 'string' && parsed.spotifyUrl.trim()
          ? parsed.spotifyUrl.trim()
          : DEFAULT_SPOTIFY_URL,
      appleMusicUrl:
        typeof parsed.appleMusicUrl === 'string' && parsed.appleMusicUrl.trim()
          ? parsed.appleMusicUrl.trim()
          : DEFAULT_APPLE_MUSIC_URL,
      syncEnabled:
        typeof parsed.syncEnabled === 'boolean'
          ? parsed.syncEnabled
          : DEFAULT_CONFIG.syncEnabled,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadRecentMusicHistory(): TvMusicRecentItem[] {
  try {
    const raw = localStorage.getItem(TV_MUSIC_RECENT_HISTORY_KEY);
    if (!raw) return INITIAL_RECENT_HISTORY;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_RECENT_HISTORY;
    }
    const validSources = new Set<TvMusicSource>([
      'radio',
      'youtube',
      'spotify',
      'apple_music',
    ]);
    const sanitized = parsed
      .filter(
        (item): item is TvMusicRecentItem =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              validSources.has(item.source) &&
              typeof item.title === 'string' &&
              typeof item.value === 'string' &&
              item.value.trim()
          )
      )
      .slice(0, MAX_RECENT_MUSIC_ITEMS);
    return sanitized.length > 0 ? sanitized : INITIAL_RECENT_HISTORY;
  } catch {
    return INITIAL_RECENT_HISTORY;
  }
}

/**
 * Validación y conversión segura a URL Embed de YouTube / YouTube Music.
 * Solo acepta dominios oficiales de YouTube (bloquea esquemas o hosts no autorizados).
 */
export function buildSafeYouTubeEmbedUrl(
  input: string,
  autoplay: boolean
): { embedUrl: string | null; label: string; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      embedUrl: null,
      label: 'Barber Shop Vibe Mix',
      error: 'Ingresa un enlace válido de YouTube o YouTube Music.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`
    );
  } catch {
    return {
      embedUrl: null,
      label: 'YouTube Music',
      error: 'Formato de enlace no reconocido.',
    };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const allowedHosts = new Set([
    'youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtu.be',
    'youtube-nocookie.com',
  ]);
  if (!allowedHosts.has(host)) {
    return {
      embedUrl: null,
      label: 'YouTube Music',
      error:
        'Solo se permiten enlaces oficiales de youtube.com, music.youtube.com o youtu.be.',
    };
  }

  const listId = parsed.searchParams.get('list');
  let videoId = parsed.searchParams.get('v');

  if (!videoId && host === 'youtu.be') {
    videoId = parsed.pathname.split('/').filter(Boolean)[0] || null;
  }
  if (!videoId && parsed.pathname.startsWith('/embed/')) {
    const seg = parsed.pathname.split('/')[2];
    if (seg && seg !== 'videoseries') videoId = seg;
  }
  if (!videoId && parsed.pathname.startsWith('/live/')) {
    videoId = parsed.pathname.split('/')[2] || null;
  }

  const safeIdRegex = /^[a-zA-Z0-9_-]{6,64}$/;
  const autoParam = autoplay ? '1' : '0';

  if (videoId && safeIdRegex.test(videoId)) {
    const listQuery =
      listId && safeIdRegex.test(listId)
        ? `&list=${encodeURIComponent(listId)}`
        : '';
    return {
      embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(
        videoId
      )}?autoplay=${autoParam}&rel=0&modestbranding=1${listQuery}`,
      label:
        trimmed === DEFAULT_YOUTUBE_URL
          ? 'Barber Shop Vibe Mix'
          : listId
          ? `Playlist YT (${listId.slice(0, 8)})`
          : `YouTube Mix (${videoId.slice(0, 8)})`,
    };
  }

  if (listId && safeIdRegex.test(listId)) {
    return {
      embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(
        listId
      )}&autoplay=${autoParam}&rel=0&modestbranding=1`,
      label: `Playlist YT (${listId.slice(0, 8)})`,
    };
  }

  return {
    embedUrl: null,
    label: 'YouTube Music',
    error:
      'El enlace debe contener un video (?v=...) o una playlist (?list=...).',
  };
}

/**
 * Validación y conversión segura a URL Embed Oficial de Spotify (tema oscuro).
 */
export function buildSafeSpotifyEmbedUrl(
  input: string
): { embedUrl: string | null; label: string; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      embedUrl: null,
      label: 'Spotify Lounge',
      error: 'Ingresa un enlace de playlist, álbum o canción de Spotify.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`
    );
  } catch {
    return {
      embedUrl: null,
      label: 'Spotify',
      error: 'Formato de URL de Spotify inválido.',
    };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'open.spotify.com' && host !== 'play.spotify.com') {
    return {
      embedUrl: null,
      label: 'Spotify',
      error: 'Pega un enlace oficial de open.spotify.com.',
    };
  }

  const segments = parsed.pathname
    .split('/')
    .filter(Boolean)
    .filter((seg) => seg !== 'embed' && !seg.startsWith('intl-'));
  const [resourceType, resourceId] = segments;
  const validTypes = new Set([
    'playlist',
    'album',
    'track',
    'artist',
    'episode',
  ]);
  const safeIdRegex = /^[a-zA-Z0-9]{10,40}$/;

  if (
    !resourceType ||
    !validTypes.has(resourceType) ||
    !resourceId ||
    !safeIdRegex.test(resourceId)
  ) {
    return {
      embedUrl: null,
      label: 'Spotify',
      error: 'No se encontró una playlist o álbum válido de Spotify.',
    };
  }

  return {
    embedUrl: `https://open.spotify.com/embed/${resourceType}/${resourceId}?utm_source=generator&theme=0`,
    label:
      trimmed === DEFAULT_SPOTIFY_URL
        ? 'Barber Lounge · Lo-Fi'
        : `Spotify ${resourceType.charAt(0).toUpperCase()}${resourceType.slice(
            1
          )} (${resourceId.slice(0, 6)})`,
  };
}

/**
 * Validación y conversión segura a URL Embed Oficial de Apple Music (tema oscuro).
 */
export function buildSafeAppleMusicEmbedUrl(
  input: string
): { embedUrl: string | null; label: string; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      embedUrl: null,
      label: 'Apple Music',
      error: 'Ingresa un enlace oficial de Apple Music.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`
    );
  } catch {
    return {
      embedUrl: null,
      label: 'Apple Music',
      error: 'Formato de URL de Apple Music inválido.',
    };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'music.apple.com' && host !== 'embed.music.apple.com') {
    return {
      embedUrl: null,
      label: 'Apple Music',
      error: 'Pega un enlace oficial de music.apple.com.',
    };
  }

  const cleanPath = parsed.pathname.replace(/[^a-zA-Z0-9/_.\-]/g, '');
  const pathParts = cleanPath.split('/').filter(Boolean);
  if (pathParts.length < 2) {
    return {
      embedUrl: null,
      label: 'Apple Music',
      error:
        'El enlace debe apuntar a una playlist, álbum o emisora de Apple Music.',
    };
  }

  const slugName = pathParts[2]
    ? pathParts[2]
        .replace(/-/g, ' ')
        .slice(0, 24)
        .replace(/\b\w/g, (l) => l.toUpperCase())
    : 'Playlist Apple Music';

  return {
    embedUrl: `https://embed.music.apple.com${cleanPath}?theme=dark`,
    label:
      trimmed === DEFAULT_APPLE_MUSIC_URL
        ? 'Barber Chill · Apple Music'
        : slugName,
  };
}

/* ============================================================================
 * ICONOS VECTORIALES SVG OFICIALES ESTILIZADOS (MONOCROMO / ACENTO)
 * ============================================================================ */

const YouTubeMusicIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
    <circle
      cx="12"
      cy="12"
      r="6.5"
      stroke="currentColor"
      strokeWidth="1.2"
      opacity="0.6"
    />
    <path d="M10.2 8.8L15.4 12L10.2 15.2V8.8Z" fill="currentColor" />
  </svg>
);

const SpotifyIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M7.3 9.7C10.5 8.8 14.2 9.1 16.9 10.6"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <path
      d="M8.1 12.6C10.7 11.9 13.7 12.2 15.9 13.4"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
    />
    <path
      d="M9 15.3C11 14.8 13.2 15 14.9 16"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const AppleMusicIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M9 17.5V7.2L18 5.2V15.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="7" cy="17.5" r="2.2" fill="currentColor" />
    <circle cx="16" cy="15.5" r="2.2" fill="currentColor" />
  </svg>
);

const GoldenEqualizerSvg: React.FC<{ active: boolean }> = ({ active }) => (
  <div
    className="flex items-end gap-[2.5px] h-4 w-4 shrink-0"
    aria-hidden="true"
  >
    <span
      className={`w-[3px] rounded-full bg-[#D9A05B] transition-all ${
        active ? 'h-4 tv-eq-bar tv-eq-bar--1' : 'h-1.5 opacity-45'
      }`}
    />
    <span
      className={`w-[3px] rounded-full bg-[#D9A05B] transition-all ${
        active ? 'h-4 tv-eq-bar tv-eq-bar--2' : 'h-2.5 opacity-45'
      }`}
    />
    <span
      className={`w-[3px] rounded-full bg-[#D9A05B] transition-all ${
        active ? 'h-4 tv-eq-bar tv-eq-bar--3' : 'h-1.5 opacity-45'
      }`}
    />
  </div>
);

const SOURCE_META: Record<
  TvMusicSource,
  {
    label: string;
    shortLabel: string;
    accentClass: string;
  }
> = {
  radio: {
    label: 'Radio Open Source',
    shortLabel: 'Radio',
    accentClass: 'text-[#D9A05B]',
  },
  youtube: {
    label: 'YouTube Music',
    shortLabel: 'YouTube',
    accentClass: 'text-[#F87171]',
  },
  spotify: {
    label: 'Spotify',
    shortLabel: 'Spotify',
    accentClass: 'text-[#22C55E]',
  },
  apple_music: {
    label: 'Apple Music',
    shortLabel: 'Apple',
    accentClass: 'text-[#FB7185]',
  },
};

export interface TvMusicPlayerProps {
  /** Si el televisor está activo (pausa audio limpio al desmontar) */
  isActive?: boolean;
}

export const TvMusicPlayer: React.FC<TvMusicPlayerProps> = ({
  isActive = true,
}) => {
  const [config, setConfig] = useState<TvMusicConfig>(() =>
    loadSavedMusicConfig()
  );
  const [recentHistory, setRecentHistory] = useState<TvMusicRecentItem[]>(() =>
    loadRecentMusicHistory()
  );
  const [expanded, setExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [radioLoading, setRadioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [embedDockMinimized, setEmbedDockMinimized] = useState(false);
  const [lastSyncNotice, setLastSyncNotice] = useState<string | null>(null);

  // Borrador editable de URL en el panel desplegable
  const [draftYoutubeUrl, setDraftYoutubeUrl] = useState(config.youtubeUrl);
  const [draftSpotifyUrl, setDraftSpotifyUrl] = useState(config.spotifyUrl);
  const [draftAppleUrl, setDraftAppleUrl] = useState(config.appleMusicUrl);
  const [urlValidationError, setUrlValidationError] = useState<string | null>(
    null
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const popoverContainerRef = useRef<HTMLDivElement | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const instanceSenderIdRef = useRef<string>(
    `tv-player-${Math.random().toString(36).slice(2, 10)}`
  );

  // Guardar configuración automáticamente en localStorage ('barber_tv_music_config')
  useEffect(() => {
    try {
      localStorage.setItem(TV_MUSIC_STORAGE_KEY, JSON.stringify(config));
    } catch {}
  }, [config]);

  // Guardar historial de las últimas 5 fuentes/playlists en localStorage ('barber_tv_music_recent_history')
  useEffect(() => {
    try {
      localStorage.setItem(
        TV_MUSIC_RECENT_HISTORY_KEY,
        JSON.stringify(recentHistory.slice(0, MAX_RECENT_MUSIC_ITEMS))
      );
    } catch {}
  }, [recentHistory]);

  /**
   * Registra una fuente o playlist en el tope de las últimas 5 utilizadas (sin duplicados)
   */
  const recordRecentMusicItem = useCallback(
    (entry: Omit<TvMusicRecentItem, 'id' | 'usedAtLabel'>) => {
      const normalizedValue = entry.value.trim();
      if (!normalizedValue) return;
      const nowLabel = getNowTimeLabel();

      setRecentHistory((prev) => {
        const filtered = prev.filter(
          (item) =>
            !(
              item.source === entry.source &&
              item.value.trim().toLowerCase() === normalizedValue.toLowerCase()
            )
        );
        const nextItem: TvMusicRecentItem = {
          id: `rec-${entry.source}-${Date.now()}`,
          source: entry.source,
          title: entry.title,
          subtitle: entry.subtitle,
          value: normalizedValue,
          usedAtLabel: nowLabel,
        };
        return [nextItem, ...filtered].slice(0, MAX_RECENT_MUSIC_ITEMS);
      });
    },
    []
  );

  /**
   * Emite estado de reproducción (Play/Pause y configuración de fuente) por BroadcastChannel
   * a todos los demás reproductores activos en la red/navegador de la barbería.
   */
  const broadcastPlaybackSync = useCallback(
    (
      type: TvMusicBroadcastMessage['type'],
      nextIsPlaying: boolean,
      nextConfig: TvMusicConfig
    ) => {
      if (!nextConfig.syncEnabled || !broadcastChannelRef.current) return;
      try {
        const { syncEnabled: _ignored, ...sharedConfig } = nextConfig;
        const payload: TvMusicBroadcastMessage = {
          senderId: instanceSenderIdRef.current,
          type,
          isPlaying: nextIsPlaying,
          config: sharedConfig,
          sentAtLabel: getNowTimeLabel(),
        };
        broadcastChannelRef.current.postMessage(payload);
        setLastSyncNotice(`Emitido a sala · ${payload.sentAtLabel}`);
      } catch {}
    },
    []
  );

  // Configurar BroadcastChannel para sincronización multi-pantalla en tiempo real
  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) {
      return;
    }

    const channel = new BroadcastChannel(TV_MUSIC_BROADCAST_CHANNEL);
    broadcastChannelRef.current = channel;

    channel.onmessage = (event: MessageEvent<TvMusicBroadcastMessage>) => {
      const msg = event.data;
      if (!msg || msg.senderId === instanceSenderIdRef.current) return;

      setConfig((prev) => {
        if (!prev.syncEnabled) return prev;
        if (msg.type === 'SYNC_FULL_STATE' && msg.config) {
          setDraftYoutubeUrl(msg.config.youtubeUrl);
          setDraftSpotifyUrl(msg.config.spotifyUrl);
          setDraftAppleUrl(msg.config.appleMusicUrl);
          return {
            ...msg.config,
            syncEnabled: prev.syncEnabled,
          };
        }
        return prev;
      });

      setConfig((currentConfig) => {
        if (currentConfig.syncEnabled) {
          setAudioError(null);
          setIsPlaying(Boolean(msg.isPlaying));
          if (msg.isPlaying && currentConfig.source !== 'radio') {
            setEmbedDockMinimized(false);
          }
          setLastSyncNotice(
            `Sincronizado en sala (${
              msg.isPlaying ? 'Play' : 'Pausa'
            }) · ${msg.sentAtLabel || getNowTimeLabel()}`
          );
        }
        return currentConfig;
      });
    };

    return () => {
      channel.close();
      broadcastChannelRef.current = null;
    };
  }, []);

  // Cerrar el panel desplegable al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!expanded) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        popoverContainerRef.current &&
        !popoverContainerRef.current.contains(e.target as Node)
      ) {
        setExpanded(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [expanded]);

  const activeStation = useMemo(
    () =>
      RADIO_STATIONS.find((s) => s.id === config.radioStationId) ||
      RADIO_STATIONS[0],
    [config.radioStationId]
  );

  const youtubeResolved = useMemo(
    () => buildSafeYouTubeEmbedUrl(config.youtubeUrl, isPlaying),
    [config.youtubeUrl, isPlaying]
  );

  const spotifyResolved = useMemo(
    () => buildSafeSpotifyEmbedUrl(config.spotifyUrl),
    [config.spotifyUrl]
  );

  const appleResolved = useMemo(
    () => buildSafeAppleMusicEmbedUrl(config.appleMusicUrl),
    [config.appleMusicUrl]
  );

  // Sincronizar volumen / mute en el elemento <audio> nativo
  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;
    audioEl.volume = config.muted ? 0 : config.volume;
    audioEl.muted = config.muted;
  }, [config.volume, config.muted]);

  // Controlar reproducción nativa HTML5 cuando la fuente es Radio Open Source
  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (!isActive || config.source !== 'radio') {
      audioEl.pause();
      setRadioLoading(false);
      return;
    }

    if (audioEl.src !== activeStation.streamUrl) {
      audioEl.src = activeStation.streamUrl;
      audioEl.load();
    }

    if (isPlaying) {
      setAudioError(null);
      setRadioLoading(true);
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setRadioLoading(false);
            setAudioError(null);
          })
          .catch(() => {
            setRadioLoading(false);
            setIsPlaying(false);
            setAudioError(
              'El navegador bloqueó el inicio automático o la emisora no respondió. Pulsa Play nuevamente o cambia de estación.'
            );
          });
      }
    } else {
      audioEl.pause();
      setRadioLoading(false);
    }
  }, [isActive, config.source, activeStation.streamUrl, isPlaying]);

  // Limpiar audio al desmontar el televisor
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  const handleTogglePlayPause = () => {
    setAudioError(null);
    const nextPlaying = !isPlaying;
    setIsPlaying(nextPlaying);
    if (nextPlaying && config.source !== 'radio') {
      setEmbedDockMinimized(false);
    }
    broadcastPlaybackSync('SYNC_PLAYBACK', nextPlaying, config);
  };

  const handleSelectSource = (nextSource: TvMusicSource) => {
    setUrlValidationError(null);
    setAudioError(null);
    const nextConfig: TvMusicConfig = { ...config, source: nextSource };
    setConfig(nextConfig);
    if (nextSource !== 'radio') {
      if (audioRef.current) audioRef.current.pause();
      setEmbedDockMinimized(false);
    }
    broadcastPlaybackSync('SYNC_FULL_STATE', isPlaying, nextConfig);
  };

  const handleSelectRadioStation = (stationId: string) => {
    setAudioError(null);
    const station =
      RADIO_STATIONS.find((s) => s.id === stationId) || RADIO_STATIONS[0];
    const nextConfig: TvMusicConfig = {
      ...config,
      source: 'radio',
      radioStationId: station.id,
    };
    setConfig(nextConfig);
    setIsPlaying(true);

    recordRecentMusicItem({
      source: 'radio',
      title: station.name,
      subtitle: `Radio Open Source · ${station.genre}`,
      value: station.id,
    });
    broadcastPlaybackSync('SYNC_FULL_STATE', true, nextConfig);
  };

  /**
   * Activa en 1 clic cualquiera de las últimas 5 fuentes/playlists guardadas en localStorage
   */
  const handleSelectRecentHistoryItem = (item: TvMusicRecentItem) => {
    setUrlValidationError(null);
    setAudioError(null);

    let nextConfig: TvMusicConfig = { ...config, source: item.source };

    if (item.source === 'radio') {
      const station =
        RADIO_STATIONS.find((s) => s.id === item.value) || RADIO_STATIONS[0];
      nextConfig = {
        ...nextConfig,
        source: 'radio',
        radioStationId: station.id,
      };
    } else if (item.source === 'youtube') {
      setDraftYoutubeUrl(item.value);
      nextConfig = {
        ...nextConfig,
        source: 'youtube',
        youtubeUrl: item.value,
      };
      setEmbedDockMinimized(false);
    } else if (item.source === 'spotify') {
      setDraftSpotifyUrl(item.value);
      nextConfig = {
        ...nextConfig,
        source: 'spotify',
        spotifyUrl: item.value,
      };
      setEmbedDockMinimized(false);
    } else if (item.source === 'apple_music') {
      setDraftAppleUrl(item.value);
      nextConfig = {
        ...nextConfig,
        source: 'apple_music',
        appleMusicUrl: item.value,
      };
      setEmbedDockMinimized(false);
    }

    setConfig(nextConfig);
    setIsPlaying(true);
    recordRecentMusicItem({
      source: item.source,
      title: item.title,
      subtitle: item.subtitle,
      value: item.value,
    });
    broadcastPlaybackSync('SYNC_FULL_STATE', true, nextConfig);
  };

  const handleRemoveRecentHistoryItem = (id: string) => {
    setRecentHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleApplyAndClose = () => {
    setUrlValidationError(null);

    if (config.source === 'youtube') {
      const trimmed = draftYoutubeUrl.trim();
      const check = buildSafeYouTubeEmbedUrl(trimmed, true);
      if (!check.embedUrl) {
        setUrlValidationError(check.error || 'Enlace de YouTube inválido.');
        return;
      }
      const nextConfig: TvMusicConfig = {
        ...config,
        youtubeUrl: trimmed,
      };
      setConfig(nextConfig);
      setIsPlaying(true);
      setEmbedDockMinimized(false);
      recordRecentMusicItem({
        source: 'youtube',
        title: check.label,
        subtitle: `YouTube Music · ${trimmed.replace(/^https?:\/\/(www\.)?/, '').slice(0, 34)}`,
        value: trimmed,
      });
      broadcastPlaybackSync('SYNC_FULL_STATE', true, nextConfig);
    } else if (config.source === 'spotify') {
      const trimmed = draftSpotifyUrl.trim();
      const check = buildSafeSpotifyEmbedUrl(trimmed);
      if (!check.embedUrl) {
        setUrlValidationError(check.error || 'Enlace de Spotify inválido.');
        return;
      }
      const nextConfig: TvMusicConfig = {
        ...config,
        spotifyUrl: trimmed,
      };
      setConfig(nextConfig);
      setIsPlaying(true);
      setEmbedDockMinimized(false);
      recordRecentMusicItem({
        source: 'spotify',
        title: check.label,
        subtitle: `Spotify · ${trimmed.replace(/^https?:\/\/(open\.)?/, '').slice(0, 34)}`,
        value: trimmed,
      });
      broadcastPlaybackSync('SYNC_FULL_STATE', true, nextConfig);
    } else if (config.source === 'apple_music') {
      const trimmed = draftAppleUrl.trim();
      const check = buildSafeAppleMusicEmbedUrl(trimmed);
      if (!check.embedUrl) {
        setUrlValidationError(
          check.error || 'Enlace de Apple Music inválido.'
        );
        return;
      }
      const nextConfig: TvMusicConfig = {
        ...config,
        appleMusicUrl: trimmed,
      };
      setConfig(nextConfig);
      setIsPlaying(true);
      setEmbedDockMinimized(false);
      recordRecentMusicItem({
        source: 'apple_music',
        title: check.label,
        subtitle: `Apple Music · ${trimmed.replace(/^https?:\/\/(music\.)?/, '').slice(0, 34)}`,
        value: trimmed,
      });
      broadcastPlaybackSync('SYNC_FULL_STATE', true, nextConfig);
    } else {
      // Radio Open Source
      recordRecentMusicItem({
        source: 'radio',
        title: activeStation.name,
        subtitle: `Radio Open Source · ${activeStation.genre}`,
        value: activeStation.id,
      });
      broadcastPlaybackSync('SYNC_FULL_STATE', isPlaying, config);
    }

    setExpanded(false);
  };

  const handleRestorePresetUrl = () => {
    setUrlValidationError(null);
    if (config.source === 'youtube') {
      setDraftYoutubeUrl(DEFAULT_YOUTUBE_URL);
      const nextConfig = { ...config, youtubeUrl: DEFAULT_YOUTUBE_URL };
      setConfig(nextConfig);
      recordRecentMusicItem({
        source: 'youtube',
        title: 'Barber Shop Vibe Mix',
        subtitle: 'YouTube Music · Preset Oficial',
        value: DEFAULT_YOUTUBE_URL,
      });
      broadcastPlaybackSync('SYNC_FULL_STATE', isPlaying, nextConfig);
    } else if (config.source === 'spotify') {
      setDraftSpotifyUrl(DEFAULT_SPOTIFY_URL);
      const nextConfig = { ...config, spotifyUrl: DEFAULT_SPOTIFY_URL };
      setConfig(nextConfig);
      recordRecentMusicItem({
        source: 'spotify',
        title: 'Barber Lounge · Lo-Fi',
        subtitle: 'Spotify · Preset Oficial',
        value: DEFAULT_SPOTIFY_URL,
      });
      broadcastPlaybackSync('SYNC_FULL_STATE', isPlaying, nextConfig);
    } else if (config.source === 'apple_music') {
      setDraftAppleUrl(DEFAULT_APPLE_MUSIC_URL);
      const nextConfig = {
        ...config,
        appleMusicUrl: DEFAULT_APPLE_MUSIC_URL,
      };
      setConfig(nextConfig);
      recordRecentMusicItem({
        source: 'apple_music',
        title: 'Barber Chill · Apple Music',
        subtitle: 'Apple Music · Preset Oficial',
        value: DEFAULT_APPLE_MUSIC_URL,
      });
      broadcastPlaybackSync('SYNC_FULL_STATE', isPlaying, nextConfig);
    }
  };

  const renderSourceIcon = (source: TvMusicSource, className = 'w-4 h-4') => {
    switch (source) {
      case 'radio':
        return <Radio className={className} />;
      case 'youtube':
        return <YouTubeMusicIcon className={className} />;
      case 'spotify':
        return <SpotifyIcon className={className} />;
      case 'apple_music':
        return <AppleMusicIcon className={className} />;
    }
  };

  const activeTitle =
    config.source === 'radio'
      ? activeStation.name
      : config.source === 'youtube'
      ? youtubeResolved.label
      : config.source === 'spotify'
      ? spotifyResolved.label
      : appleResolved.label;

  const activeValueForHistoryMatch =
    config.source === 'radio'
      ? config.radioStationId
      : config.source === 'youtube'
      ? config.youtubeUrl
      : config.source === 'spotify'
      ? config.spotifyUrl
      : config.appleMusicUrl;

  const activeSourceMeta = SOURCE_META[config.source];
  const isEmbedActive = config.source !== 'radio' && isPlaying;

  return (
    <>
      {/* Elemento <audio> HTML5 nativo persistente para Radio Open Source */}
      <audio
        ref={audioRef}
        preload="none"
        crossOrigin="anonymous"
        onPlaying={() => {
          setRadioLoading(false);
          setAudioError(null);
        }}
        onError={() => {
          if (config.source === 'radio' && isPlaying) {
            setRadioLoading(false);
            setIsPlaying(false);
            setAudioError(
              'No se pudo conectar con esta emisora. Prueba otra estación de Radio Open Source.'
            );
          }
        }}
      />

      {/* =====================================================================
          1. PÍLDORA FLOTANTE MINIMALISTA (MODO COMPACTO EN BARRA SUPERIOR TV)
         ===================================================================== */}
      <div ref={popoverContainerRef} className="relative">
        <div className="flex items-center gap-2.5 sm:gap-3 px-3.5 py-2 rounded-full bg-[#101118]/90 backdrop-blur-md border border-white/10 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
          {/* Ecualizador animado sutil de 3 barras doradas (#D9A05B) */}
          <GoldenEqualizerSvg active={isPlaying && !radioLoading} />

          {/* Plataforma activa + título discreto */}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            title="Configurar audio ambiental del televisor"
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer group"
          >
            <span className={`${activeSourceMeta.accentClass} shrink-0`}>
              {renderSourceIcon(config.source, 'w-4 h-4')}
            </span>
            <div className="min-w-0 max-w-[140px] sm:max-w-[195px]">
              <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#A1A1AA] leading-none truncate flex items-center gap-1">
                <span>
                  {activeSourceMeta.shortLabel}
                  {radioLoading
                    ? ' · Conectando…'
                    : isPlaying
                    ? ' · En vivo'
                    : ' · En pausa'}
                </span>
                {config.syncEnabled && (
                  <Wifi
                    className="w-2.5 h-2.5 text-[#22C55E] shrink-0"
                    aria-label="Sincronización BroadcastChannel activa"
                  />
                )}
              </div>
              <div className="text-xs font-semibold text-[#F4F4F6] group-hover:text-[#D9A05B] transition-colors truncate mt-0.5">
                {activeTitle}
              </div>
            </div>
          </button>

          <div className="h-5 w-px bg-white/10 shrink-0" aria-hidden="true" />

          {/* Botón Play / Pause minimalista (sincronizado vía BroadcastChannel) */}
          <button
            type="button"
            onClick={handleTogglePlayPause}
            aria-label={isPlaying ? 'Pausar música' : 'Reproducir música'}
            title={
              isPlaying
                ? 'Pausar audio (sincronizado en sala)'
                : 'Reproducir audio (sincronizado en sala)'
            }
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 ${
              isPlaying
                ? 'bg-[#D9A05B] text-[#090A0F] shadow-[0_0_16px_rgba(217,160,91,0.4)]'
                : 'bg-white/5 hover:bg-[#D9A05B]/20 text-[#F4F4F6] hover:text-[#D9A05B] border border-white/10'
            }`}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>

          {/* Botón Cambiar Fuente / Configurar Audio */}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label="Cambiar fuente musical"
            title="Cambiar fuente / Configurar Audio"
            className={`min-h-[36px] px-2.5 sm:px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 border ${
              expanded
                ? 'bg-[#D9A05B]/15 text-[#D9A05B] border-[#D9A05B]/60'
                : 'bg-white/5 text-[#A1A1AA] hover:text-[#F4F4F6] border-white/10 hover:border-[#D9A05B]/50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Fuente</span>
          </button>
        </div>

        {/* ===================================================================
            2. PANEL DESPLEGABLE DISCRETO (MODO EXPANDIDO — GLASSMORPHISM)
           =================================================================== */}
        {expanded && (
          <div
            role="dialog"
            aria-label="Configurar Audio de Sala de Espera"
            className="absolute right-0 top-full mt-3 z-50 w-[340px] sm:w-[420px] max-h-[82vh] overflow-y-auto rounded-3xl bg-[#101118]/96 backdrop-blur-xl border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-5 space-y-4"
          >
            {/* Cabecera del panel */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
                  AMBIENTE MUSICAL · SALA TV
                </div>
                <h3 className="font-display text-lg font-bold text-[#F4F4F6]">
                  Fuente de Audio del Local
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Cerrar panel de audio"
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Selector de 4 Fuentes Oficiales */}
            <div className="grid grid-cols-2 gap-2">
              {(
                ['radio', 'youtube', 'spotify', 'apple_music'] as TvMusicSource[]
              ).map((srcKey) => {
                const meta = SOURCE_META[srcKey];
                const selected = config.source === srcKey;
                return (
                  <button
                    key={srcKey}
                    type="button"
                    onClick={() => handleSelectSource(srcKey)}
                    className={`min-h-[46px] px-3 py-2 rounded-2xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#D9A05B]/15 border-[#D9A05B] text-[#F4F4F6] shadow-[0_0_18px_rgba(217,160,91,0.16)]'
                        : 'bg-[#090A0F]/80 border-white/10 text-[#A1A1AA] hover:border-white/25 hover:text-[#F4F4F6]'
                    }`}
                  >
                    <span className={selected ? meta.accentClass : 'text-[#A1A1AA]'}>
                      {renderSourceIcon(srcKey, 'w-4 h-4')}
                    </span>
                    <span className="text-xs font-semibold truncate">
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Panel específico según la fuente seleccionada */}
            {config.source === 'radio' ? (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#A1A1AA]">
                  <span>EMISORAS OPEN SOURCE (CERO LOGIN)</span>
                  <span className="text-[#22C55E]">HTTPS STREAM</span>
                </div>

                <div className="space-y-2">
                  {RADIO_STATIONS.map((station) => {
                    const isCurrent = config.radioStationId === station.id;
                    return (
                      <button
                        key={station.id}
                        type="button"
                        onClick={() => handleSelectRadioStation(station.id)}
                        className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-[#14151D] border-[#D9A05B]/70 text-[#F4F4F6]'
                            : 'bg-[#090A0F]/70 border-white/10 text-[#A1A1AA] hover:border-white/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F4F4F6] truncate">
                            {station.name}
                          </div>
                          <div className="text-[11px] text-[#A1A1AA] truncate">
                            {station.genre}
                          </div>
                        </div>
                        {isCurrent && (
                          <GoldenEqualizerSvg active={isPlaying && !radioLoading} />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Control táctil de volumen nativo */}
                <div className="p-3.5 rounded-2xl bg-[#090A0F]/90 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({ ...prev, muted: !prev.muted }))
                      }
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F6] hover:text-[#D9A05B] cursor-pointer"
                    >
                      {config.muted || config.volume === 0 ? (
                        <VolumeX className="w-4 h-4 text-[#ef4444]" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#D9A05B]" />
                      )}
                      <span>Volumen</span>
                    </button>
                    <span className="text-xs font-mono-tabular text-[#D9A05B] font-bold">
                      {config.muted ? '0%' : `${Math.round(config.volume * 100)}%`}
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={config.muted ? 0 : Math.round(config.volume * 100)}
                    onChange={(e) => {
                      const nextVol = Number(e.target.value) / 100;
                      setConfig((prev) => ({
                        ...prev,
                        volume: nextVol,
                        muted: nextVol === 0,
                      }));
                    }}
                    aria-label="Volumen de la radio"
                    className="w-full h-2 rounded-full accent-[#D9A05B] bg-[#26262E] cursor-pointer"
                  />
                </div>

                {audioError && (
                  <div className="p-3 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-[11px] text-[#fca5a5] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#ef4444] shrink-0 mt-0.5" />
                    <span>{audioError}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="tv-music-custom-url"
                    className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA] flex items-center gap-1.5"
                  >
                    <Link2 className="w-3.5 h-3.5 text-[#D9A05B]" />
                    <span>
                      Enlace de Playlist ({activeSourceMeta.shortLabel})
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={handleRestorePresetUrl}
                    className="text-[11px] text-[#D9A05B] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Preset Barbería</span>
                  </button>
                </div>

                <input
                  id="tv-music-custom-url"
                  type="url"
                  value={
                    config.source === 'youtube'
                      ? draftYoutubeUrl
                      : config.source === 'spotify'
                      ? draftSpotifyUrl
                      : draftAppleUrl
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setUrlValidationError(null);
                    if (config.source === 'youtube') setDraftYoutubeUrl(val);
                    else if (config.source === 'spotify') setDraftSpotifyUrl(val);
                    else setDraftAppleUrl(val);
                  }}
                  placeholder={
                    config.source === 'youtube'
                      ? 'https://www.youtube.com/watch?v=... o playlist?list=...'
                      : config.source === 'spotify'
                      ? 'https://open.spotify.com/playlist/...'
                      : 'https://music.apple.com/us/playlist/...'
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#090A0F] border border-white/15 focus:border-[#D9A05B] rounded-xl text-[#F4F4F6] focus:outline-none font-mono-tabular"
                />

                <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                  {config.source === 'youtube'
                    ? 'Convierte automáticamente enlaces watch?v= o playlist?list= en un mini-reproductor compacto (h-20) y lo guarda en tus últimas 5 playlists.'
                    : config.source === 'spotify'
                    ? 'Convierte enlaces de open.spotify.com al reproductor compacto oficial en tema oscuro (80px) y lo guarda en tu historial.'
                    : 'Convierte enlaces de music.apple.com a embed.music.apple.com con tema oscuro compacto (150px) y lo guarda en tu historial.'}
                </p>

                {urlValidationError && (
                  <div className="p-3 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-[11px] text-[#fca5a5] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#ef4444] shrink-0 mt-0.5" />
                    <span>{urlValidationError}</span>
                  </div>
                )}
              </div>
            )}

            {/* ===============================================================
                3. ÚLTIMAS 5 FUENTES / PLAYLISTS UTILIZADAS (ACCESO RÁPIDO 1-CLIC)
               =============================================================== */}
            <div className="pt-3 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase text-[#D9A05B] font-bold">
                  <History className="w-3.5 h-3.5" />
                  <span>Últimas 5 Fuentes / Playlists</span>
                </div>
                <span className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                  {recentHistory.length}/{MAX_RECENT_MUSIC_ITEMS} guardadas
                </span>
              </div>

              {recentHistory.length === 0 ? (
                <div className="p-3 rounded-xl bg-[#090A0F]/60 border border-white/10 text-[11px] text-[#A1A1AA]">
                  Aún no hay fuentes recientes guardadas.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {recentHistory.map((item) => {
                    const meta = SOURCE_META[item.source];
                    const isItemActive =
                      config.source === item.source &&
                      activeValueForHistoryMatch.trim().toLowerCase() ===
                        item.value.trim().toLowerCase();

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2 p-2 rounded-xl border transition-all ${
                          isItemActive
                            ? 'bg-[#D9A05B]/15 border-[#D9A05B]/60'
                            : 'bg-[#090A0F]/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectRecentHistoryItem(item)}
                          className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                          title={`Reproducir ahora: ${item.title}`}
                        >
                          <span className={`${meta.accentClass} shrink-0`}>
                            {renderSourceIcon(item.source, 'w-4 h-4')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-[#F4F4F6] truncate">
                                {item.title}
                              </span>
                              {isItemActive && (
                                <span className="px-1.5 py-0.5 rounded bg-[#D9A05B] text-[#090A0F] text-[9px] font-mono-tabular font-bold leading-none shrink-0">
                                  ACTIVA
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#A1A1AA] truncate">
                              {item.subtitle} · {item.usedAtLabel}
                            </div>
                          </div>
                        </button>

                        {recentHistory.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRecentHistoryItem(item.id)}
                            aria-label={`Quitar ${item.title} del historial`}
                            title="Quitar del historial"
                            className="w-7 h-7 rounded-lg text-[#71717A] hover:text-[#ef4444] hover:bg-white/5 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ===============================================================
                4. SINCRONIZACIÓN DE REPRODUCCIÓN EN SALA (BROADCASTCHANNEL)
               =============================================================== */}
            <div className="p-3.5 rounded-2xl bg-[#090A0F]/90 border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Wifi
                    className={`w-4 h-4 shrink-0 ${
                      config.syncEnabled ? 'text-[#22C55E]' : 'text-[#71717A]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F4F4F6] truncate">
                      Sincronizar Reproducción en Sala
                    </div>
                    <div className="text-[10px] text-[#A1A1AA] truncate">
                      BroadcastChannel · Play/Pause y fuente coherentes
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={config.syncEnabled}
                  onClick={() => {
                    const nextSync = !config.syncEnabled;
                    const nextConfig = { ...config, syncEnabled: nextSync };
                    setConfig(nextConfig);
                    if (nextSync) {
                      broadcastPlaybackSync(
                        'SYNC_FULL_STATE',
                        isPlaying,
                        nextConfig
                      );
                    }
                  }}
                  className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-mono-tabular font-bold cursor-pointer transition-colors shrink-0 ${
                    config.syncEnabled
                      ? 'bg-[#22C55E] text-[#090A0F]'
                      : 'bg-white/10 text-[#A1A1AA]'
                  }`}
                >
                  {config.syncEnabled ? 'ACTIVO' : 'OFF'}
                </button>
              </div>

              {config.syncEnabled && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                  <span className="text-[10px] font-mono-tabular text-[#22C55E] truncate">
                    {lastSyncNotice || 'Canal local listo para sincronizar TVs'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      broadcastPlaybackSync('SYNC_FULL_STATE', isPlaying, config)
                    }
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#D9A05B]/20 border border-white/10 hover:border-[#D9A05B]/40 text-[10px] font-semibold text-[#D9A05B] shrink-0 cursor-pointer"
                  >
                    Emitir Ahora
                  </button>
                </div>
              )}
            </div>

            {/* Acción Final: Aplicar y Cerrar para dejar limpia la pantalla TV */}
            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono-tabular text-[#71717A]">
                Guardado automático en TV
              </span>
              <button
                type="button"
                onClick={handleApplyAndClose}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#090A0F] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>Aplicar y Cerrar</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          3. MINI-DOCK FLOTANTE DISCRETO EN ESQUINA INFERIOR IZQUIERDA (SOLO EMBEDS ACTIVOS)
             Mantiene el iframe oficial vivo sin robar espacio al Mapa 2D ni a la Fila.
         ===================================================================== */}
      {isEmbedActive && (
        <div
          aria-label="Reproductor Embed Activo"
          className="fixed bottom-4 left-4 z-50 w-[320px] sm:w-[360px] rounded-2xl bg-[#101118]/92 backdrop-blur-xl border border-white/15 shadow-[0_16px_45px_rgba(0,0,0,0.7)] overflow-hidden transition-all"
        >
          <div className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <GoldenEqualizerSvg active={true} />
              <span className={`${activeSourceMeta.accentClass} shrink-0`}>
                {renderSourceIcon(config.source, 'w-3.5 h-3.5')}
              </span>
              <span className="text-[11px] font-semibold text-[#F4F4F6] truncate">
                {activeTitle}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setEmbedDockMinimized((prev) => !prev)}
                title={
                  embedDockMinimized
                    ? 'Mostrar controles del reproductor'
                    : 'Minimizar reproductor (mantiene el audio)'
                }
                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
              >
                {embedDockMinimized ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  broadcastPlaybackSync('SYNC_PLAYBACK', false, config);
                }}
                title="Detener reproductor"
                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-[#ef4444]/20 text-[#A1A1AA] hover:text-[#ef4444] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Se usa altura colapsada en lugar de desmontar para mantener la reproducción al minimizar */}
          <div
            className={
              embedDockMinimized
                ? 'h-0 overflow-hidden opacity-0 pointer-events-none'
                : 'p-2'
            }
          >
            {config.source === 'youtube' && youtubeResolved.embedUrl && (
              <iframe
                title="YouTube Music Barbería"
                src={youtubeResolved.embedUrl}
                className="w-full h-20 rounded-xl border-0 bg-[#090A0F]"
                allow="autoplay; encrypted-media; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            )}

            {config.source === 'spotify' && spotifyResolved.embedUrl && (
              <iframe
                title="Spotify Barbería"
                src={spotifyResolved.embedUrl}
                width="100%"
                height="80"
                className="w-full rounded-xl border-0 bg-[#090A0F]"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            )}

            {config.source === 'apple_music' && appleResolved.embedUrl && (
              <iframe
                title="Apple Music Barbería"
                src={appleResolved.embedUrl}
                width="100%"
                height="150"
                className="w-full rounded-xl border-0 bg-[#090A0F]"
                allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
                sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};
