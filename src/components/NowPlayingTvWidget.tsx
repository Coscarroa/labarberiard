/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * NowPlayingTvWidget.tsx:
 * Widget #8 (`now_playing_tv`) para el Editor Visual Drag & Drop de Widgets TV
 * y el Modo Pantalla TV en vivo (`TvDisplayScreen.tsx`).
 * Incluye el almacén reactivo compartido de "La Rockola VIP" (localStorage + CustomEvent).
 */

import React, { useEffect, useState } from 'react';
import { Disc3, Flame, Music2, Radio, ShieldCheck, UserCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export type JukeboxGenre =
  | 'Bachata'
  | 'Dembow & Urbano'
  | 'Salsa Clásica'
  | 'Merengue'
  | 'Hip-Hop / R&B';

export interface JukeboxSong {
  id: string;
  title: string;
  artist: string;
  genre: JukeboxGenre;
  requestedBy: string;
  votes: number;
  isNowPlaying?: boolean;
  isExplicit?: boolean;
  coverGradient: string;
  createdAtIso: string;
}

export interface JukeboxState {
  songs: JukeboxSong[];
  familySafeMode: boolean;
  votedSongIds: string[];
}

export const JUKEBOX_STORAGE_KEY = 'barber_rd_jukebox_state_v1';
export const JUKEBOX_LAST_REQUEST_TS_KEY = 'barber_rd_jukebox_last_request_ts';
export const JUKEBOX_SYNC_EVENT = 'rd-jukebox-updated';

export const JUKEBOX_GENRES: JukeboxGenre[] = [
  'Bachata',
  'Dembow & Urbano',
  'Salsa Clásica',
  'Merengue',
  'Hip-Hop / R&B',
];

export const INITIAL_JUKEBOX_SONGS: JukeboxSong[] = [
  {
    id: 'song-1',
    title: 'Propuesta Indecente',
    artist: 'Romeo Santos',
    genre: 'Bachata',
    requestedBy: 'Carlos M. (Silla 1)',
    votes: 18,
    isNowPlaying: true,
    isExplicit: false,
    coverGradient: 'from-amber-500 via-yellow-600 to-zinc-900',
    createdAtIso: '2026-12-01T14:00:00.000Z',
  },
  {
    id: 'song-2',
    title: 'La Bilirrubina',
    artist: 'Juan Luis Guerra 4.40',
    genre: 'Merengue',
    requestedBy: 'Don Roberto & Mateo',
    votes: 15,
    isNowPlaying: false,
    isExplicit: false,
    coverGradient: 'from-emerald-500 via-teal-700 to-zinc-900',
    createdAtIso: '2026-12-01T14:05:00.000Z',
  },
  {
    id: 'song-3',
    title: 'Pedro Navaja',
    artist: 'Rubén Blades & Willie Colón',
    genre: 'Salsa Clásica',
    requestedBy: 'Héctor V. (VIP)',
    votes: 12,
    isNowPlaying: false,
    isExplicit: false,
    coverGradient: 'from-rose-500 via-orange-600 to-zinc-900',
    createdAtIso: '2026-12-01T14:10:00.000Z',
  },
  {
    id: 'song-4',
    title: 'Tití Me Preguntó',
    artist: 'Bad Bunny',
    genre: 'Dembow & Urbano',
    requestedBy: 'Kelvin R. (Fila #2)',
    votes: 11,
    isNowPlaying: false,
    isExplicit: true,
    coverGradient: 'from-purple-500 via-fuchsia-600 to-zinc-900',
    createdAtIso: '2026-12-01T14:12:00.000Z',
  },
  {
    id: 'song-5',
    title: 'Llorarás',
    artist: 'Oscar D’León',
    genre: 'Salsa Clásica',
    requestedBy: 'Miguel Ángel',
    votes: 9,
    isNowPlaying: false,
    isExplicit: false,
    coverGradient: 'from-amber-400 via-orange-500 to-zinc-900',
    createdAtIso: '2026-12-01T14:15:00.000Z',
  },
  {
    id: 'song-6',
    title: 'El Farolito',
    artist: 'Juan Luis Guerra',
    genre: 'Merengue',
    requestedBy: 'Luisito (Silla 3)',
    votes: 8,
    isNowPlaying: false,
    isExplicit: false,
    coverGradient: 'from-cyan-500 via-blue-700 to-zinc-900',
    createdAtIso: '2026-12-01T14:18:00.000Z',
  },
  {
    id: 'song-7',
    title: 'N.Y. State of Mind (Clean Edit)',
    artist: 'Nas',
    genre: 'Hip-Hop / R&B',
    requestedBy: 'Jayden (Bronx VIP)',
    votes: 7,
    isNowPlaying: false,
    isExplicit: false,
    coverGradient: 'from-yellow-500 via-amber-700 to-zinc-950',
    createdAtIso: '2026-12-01T14:22:00.000Z',
  },
];

export function loadJukeboxState(): JukeboxState {
  try {
    const raw = localStorage.getItem(JUKEBOX_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as JukeboxState;
      if (parsed && Array.isArray(parsed.songs) && parsed.songs.length > 0) {
        return {
          songs: parsed.songs,
          familySafeMode: Boolean(parsed.familySafeMode),
          votedSongIds: Array.isArray(parsed.votedSongIds)
            ? parsed.votedSongIds
            : [],
        };
      }
    }
  } catch {}
  return {
    songs: INITIAL_JUKEBOX_SONGS,
    familySafeMode: false,
    votedSongIds: [],
  };
}

export function saveJukeboxState(state: JukeboxState): void {
  try {
    localStorage.setItem(JUKEBOX_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(JUKEBOX_SYNC_EVENT));
  } catch {}
}

interface NowPlayingTvWidgetProps {
  widthPercent?: number;
  heightPercent?: number;
  onDoubleClickEdit?: () => void;
}

export const NowPlayingTvWidget: React.FC<NowPlayingTvWidgetProps> = ({
  widthPercent = 48,
  heightPercent = 18,
  onDoubleClickEdit,
}) => {
  const { t } = useLanguage();
  const [jukebox, setJukebox] = useState<JukeboxState>(() => loadJukeboxState());
  const [eqHeights, setEqHeights] = useState<number[]>([65, 90, 45, 80, 55, 95, 40, 75]);

  useEffect(() => {
    const sync = () => setJukebox(loadJukeboxState());
    window.addEventListener(JUKEBOX_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(JUKEBOX_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setEqHeights((prev) =>
        prev.map((_, idx) => 28 + ((Date.now() / 130 + idx * 23) % 70))
      );
    }, 320);
    return () => window.clearInterval(timer);
  }, []);

  const visibleSongs = jukebox.familySafeMode
    ? jukebox.songs.filter((s) => !s.isExplicit)
    : jukebox.songs;

  const currentSong =
    visibleSongs.find((s) => s.isNowPlaying) ||
    visibleSongs[0] ||
    INITIAL_JUKEBOX_SONGS[0];

  const nextSong = visibleSongs
    .filter((s) => s.id !== currentSong.id)
    .sort((a, b) => b.votes - a.votes)[0];

  const isCompact = heightPercent <= 15 || widthPercent <= 30;

  return (
    <div
      onDoubleClick={onDoubleClickEdit}
      className="relative w-full h-full rounded-2xl bg-gradient-to-br from-[#10131C]/95 via-[#0B0D13]/95 to-[#131722]/95 border border-[#D4AF37]/40 shadow-[0_12px_35px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col justify-between p-3 select-none"
    >
      {/* Resplandor decorativo dorado/esmeralda */}
      <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#D4AF37]/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 w-28 h-28 rounded-full bg-emerald-500/10 blur-2xl" />

      {/* Barra superior del widget */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-[9px] font-black uppercase tracking-widest">
            <Radio className="w-2.5 h-2.5 animate-pulse" />
            {t.jukebox.tvWidgetTitle}
          </span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[8px] font-bold uppercase">
            {currentSong.genre}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {jukebox.familySafeMode && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[8px] font-bold">
              <ShieldCheck className="w-2.5 h-2.5" />
              Familiar
            </span>
          )}
          {/* Ecualizador animado dorado/verde */}
          <div className="flex items-end gap-0.5 h-3.5 px-1.5 py-0.5 rounded bg-zinc-900/90 border border-zinc-800">
            {eqHeights.slice(0, 6).map((h, i) => (
              <span
                key={i}
                style={{ height: `${Math.min(100, Math.max(25, Math.round(h)))}%` }}
                className={`w-0.5 rounded-full transition-all duration-300 ${
                  i % 2 === 0 ? 'bg-[#D4AF37]' : 'bg-emerald-400'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Cuerpo principal: Carátula estilizada + Canción Sonando Ahora + Pedida por */}
      <div className="relative z-10 flex items-center gap-3 my-auto py-1 min-w-0">
        <div
          className={`relative shrink-0 ${
            isCompact ? 'w-10 h-10' : 'w-12 h-12'
          } rounded-xl bg-gradient-to-br ${
            currentSong.coverGradient || 'from-amber-500 to-zinc-900'
          } border border-[#D4AF37]/50 shadow-inner flex items-center justify-center`}
        >
          <Disc3 className="w-6 h-6 text-white/90 animate-spin" style={{ animationDuration: '7s' }} />
          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-zinc-950 border border-[#D4AF37]/60 flex items-center justify-center">
            <Music2 className="w-2.5 h-2.5 text-[#D4AF37]" />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-xs sm:text-sm font-black text-white truncate">
              {currentSong.title}
            </p>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[9px] font-black shrink-0">
              <Flame className="w-2.5 h-2.5 text-amber-400" />
              {currentSong.votes}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-amber-300/90 truncate">
            {currentSong.artist}
          </p>
          <p className="text-[10px] text-zinc-300 truncate flex items-center gap-1 mt-0.5">
            <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="text-zinc-400">{t.jukebox.requestedByLabel}:</span>{' '}
            <strong className="text-emerald-300 font-bold truncate">
              {currentSong.requestedBy}
            </strong>
          </p>
        </div>
      </div>

      {/* Pie del widget: Próxima canción más votada */}
      {!isCompact && nextSong && (
        <div className="relative z-10 pt-1.5 border-t border-zinc-800/80 flex items-center justify-between gap-2 text-[10px]">
          <span className="text-zinc-400 truncate">
            ⏭ Próx. más votada:{' '}
            <strong className="text-zinc-200">{nextSong.title}</strong> ·{' '}
            <span className="text-zinc-400">{nextSong.artist}</span>
          </span>
          <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-amber-300 font-bold shrink-0">
            🔥 {nextSong.votes} {t.jukebox.votesLabel}
          </span>
        </div>
      )}
    </div>
  );
};
