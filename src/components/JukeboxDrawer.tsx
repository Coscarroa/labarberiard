/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * JukeboxDrawer.tsx:
 * Interfaz colaborativa "La Rockola VIP" para clientes, barberos y administradores.
 * Conectada en tiempo real con el Widget #8 (`now_playing_tv`) de la Pantalla TV.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Disc3,
  Flame,
  Music2,
  Play,
  PlusCircle,
  Radio,
  ShieldCheck,
  SkipForward,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { CloseButton } from './ui/CloseButton';
import { SaveButton } from './ui/SaveButton';
import {
  INITIAL_JUKEBOX_SONGS,
  JUKEBOX_GENRES,
  JUKEBOX_LAST_REQUEST_TS_KEY,
  JUKEBOX_SYNC_EVENT,
  JukeboxGenre,
  JukeboxSong,
  JukeboxState,
  loadJukeboxState,
  saveJukeboxState,
} from './NowPlayingTvWidget';

interface JukeboxDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  defaultClientName?: string;
  isBarberOrAdmin?: boolean;
}

const REQUEST_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutos

const COVER_GRADIENTS: Record<JukeboxGenre, string> = {
  Bachata: 'from-amber-500 via-yellow-600 to-zinc-900',
  'Dembow & Urbano': 'from-purple-500 via-fuchsia-600 to-zinc-900',
  'Salsa Clásica': 'from-rose-500 via-orange-600 to-zinc-900',
  Merengue: 'from-emerald-500 via-teal-700 to-zinc-900',
  'Hip-Hop / R&B': 'from-cyan-500 via-blue-700 to-zinc-900',
};

export const JukeboxDrawer: React.FC<JukeboxDrawerProps> = ({
  isOpen,
  onClose,
  defaultClientName = '',
  isBarberOrAdmin = true,
}) => {
  const { t } = useLanguage();
  const [jukebox, setJukebox] = useState<JukeboxState>(() => loadJukeboxState());
  const [selectedGenre, setSelectedGenre] = useState<'ALL' | JukeboxGenre>('ALL');

  // Formulario de petición de canción
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songGenre, setSongGenre] = useState<JukeboxGenre>('Bachata');
  const [clientName, setClientName] = useState(defaultClientName);
  const [isExplicitTrack, setIsExplicitTrack] = useState(false);

  // Control de límite de 1 petición cada 15 minutos
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState<number>(0);

  useEffect(() => {
    if (defaultClientName && !clientName) {
      setClientName(defaultClientName);
    }
  }, [defaultClientName, clientName]);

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
    const computeCooldown = () => {
      try {
        const rawTs = localStorage.getItem(JUKEBOX_LAST_REQUEST_TS_KEY);
        if (!rawTs) {
          setCooldownRemainingSec(0);
          return;
        }
        const elapsed = Date.now() - Number(rawTs);
        if (elapsed >= REQUEST_COOLDOWN_MS) {
          setCooldownRemainingSec(0);
        } else {
          setCooldownRemainingSec(Math.ceil((REQUEST_COOLDOWN_MS - elapsed) / 1000));
        }
      } catch {
        setCooldownRemainingSec(0);
      }
    };

    computeCooldown();
    const interval = window.setInterval(computeCooldown, 1000);
    return () => window.clearInterval(interval);
  }, [isOpen]);

  const visibleSongs = useMemo(() => {
    const base = jukebox.familySafeMode
      ? jukebox.songs.filter((s) => !s.isExplicit)
      : jukebox.songs;
    const filtered =
      selectedGenre === 'ALL'
        ? base
        : base.filter((s) => s.genre === selectedGenre);

    // Ordenar: "Sonando ahora" primero, luego por mayor número de votos
    return [...filtered].sort((a, b) => {
      if (a.isNowPlaying && !b.isNowPlaying) return -1;
      if (!a.isNowPlaying && b.isNowPlaying) return 1;
      return b.votes - a.votes;
    });
  }, [jukebox, selectedGenre]);

  const currentPlaying = useMemo(() => {
    const pool = jukebox.familySafeMode
      ? jukebox.songs.filter((s) => !s.isExplicit)
      : jukebox.songs;
    return (
      pool.find((s) => s.isNowPlaying) ||
      pool[0] ||
      INITIAL_JUKEBOX_SONGS[0]
    );
  }, [jukebox]);

  if (!isOpen) return null;

  const handleVoteSong = (songId: string) => {
    const alreadyVoted = jukebox.votedSongIds.includes(songId);
    const updatedSongs = jukebox.songs.map((s) => {
      if (s.id !== songId) return s;
      return {
        ...s,
        votes: alreadyVoted ? Math.max(1, s.votes - 1) : s.votes + 1,
      };
    });
    const nextState: JukeboxState = {
      ...jukebox,
      songs: updatedSongs,
      votedSongIds: alreadyVoted
        ? jukebox.votedSongIds.filter((id) => id !== songId)
        : [...jukebox.votedSongIds, songId],
    };
    setJukebox(nextState);
    saveJukeboxState(nextState);
  };

  const handlePlayNow = (songId: string) => {
    const updatedSongs = jukebox.songs.map((s) => ({
      ...s,
      isNowPlaying: s.id === songId,
    }));
    const nextState: JukeboxState = {
      ...jukebox,
      songs: updatedSongs,
    };
    setJukebox(nextState);
    saveJukeboxState(nextState);
  };

  const handleSkipTrack = () => {
    const pool = jukebox.familySafeMode
      ? jukebox.songs.filter((s) => !s.isExplicit)
      : jukebox.songs;
    if (pool.length <= 1) return;

    const current = pool.find((s) => s.isNowPlaying) || pool[0];
    const candidates = pool
      .filter((s) => s.id !== current.id)
      .sort((a, b) => b.votes - a.votes);
    const nextTrack = candidates[0];
    if (!nextTrack) return;

    handlePlayNow(nextTrack.id);
  };

  const handleToggleFamilySafe = () => {
    const nextFamilySafe = !jukebox.familySafeMode;
    let updatedSongs = [...jukebox.songs];

    // Si activamos modo familiar y la canción actual es explícita, saltar a la siguiente apta
    if (nextFamilySafe) {
      const current = updatedSongs.find((s) => s.isNowPlaying);
      if (current?.isExplicit) {
        const cleanCandidate = updatedSongs
          .filter((s) => !s.isExplicit)
          .sort((a, b) => b.votes - a.votes)[0];
        if (cleanCandidate) {
          updatedSongs = updatedSongs.map((s) => ({
            ...s,
            isNowPlaying: s.id === cleanCandidate.id,
          }));
        }
      }
    }

    const nextState: JukeboxState = {
      ...jukebox,
      familySafeMode: nextFamilySafe,
      songs: updatedSongs,
    };
    setJukebox(nextState);
    saveJukeboxState(nextState);
  };

  const handleAddSongRequest = () => {
    if (!songTitle.trim() || !songArtist.trim()) return;
    if (cooldownRemainingSec > 0) return;

    const cleanRequester = clientName.trim() || 'Cliente VIP en Sala';
    const newSong: JukeboxSong = {
      id: `song-${Date.now()}`,
      title: songTitle.trim(),
      artist: songArtist.trim(),
      genre: songGenre,
      requestedBy: cleanRequester,
      votes: 2,
      isNowPlaying: false,
      isExplicit: isExplicitTrack,
      coverGradient: COVER_GRADIENTS[songGenre],
      createdAtIso: new Date().toISOString(),
    };

    const nextState: JukeboxState = {
      ...jukebox,
      songs: [...jukebox.songs, newSong],
      votedSongIds: [...jukebox.votedSongIds, newSong.id],
    };

    setJukebox(nextState);
    saveJukeboxState(nextState);

    try {
      localStorage.setItem(JUKEBOX_LAST_REQUEST_TS_KEY, String(Date.now()));
      setCooldownRemainingSec(Math.ceil(REQUEST_COOLDOWN_MS / 1000));
    } catch {}

    setSongTitle('');
    setSongArtist('');
    setIsExplicitTrack(false);
  };

  const formatCooldown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl bg-[#0A0B0E] border border-[#D4AF37]/40 rounded-3xl shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Cabecera */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#12151E] via-[#0F1118] to-[#17130B] border-b border-zinc-800 flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest">
              <Radio className="w-3 h-3 animate-pulse" />
              {t.jukebox.modalBadge}
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white mt-1 flex items-center gap-2">
              <Music2 className="w-5 h-5 text-[#D4AF37]" />
              {t.jukebox.modalTitle}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">{t.jukebox.modalSubtitle}</p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        {/* Contenido scrollable */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Banner Canción Sonando Ahora + Controles de Cabina */}
          <div className="rounded-2xl bg-gradient-to-r from-[#141824] via-[#11131B] to-[#1A160C] border border-[#D4AF37]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${
                  currentPlaying.coverGradient || 'from-amber-500 to-zinc-900'
                } border border-[#D4AF37]/60 flex items-center justify-center shrink-0 shadow-lg`}
              >
                <Disc3
                  className="w-7 h-7 text-white animate-spin"
                  style={{ animationDuration: '6s' }}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-black uppercase tracking-wider">
                    ● {t.jukebox.nowPlayingLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-[9px] font-bold uppercase">
                    {currentPlaying.genre}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white truncate mt-1">
                  {currentPlaying.title} —{' '}
                  <span className="text-[#D4AF37]">{currentPlaying.artist}</span>
                </h3>
                <p className="text-xs text-zinc-300 flex items-center gap-1.5 mt-0.5">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t.jukebox.requestedByLabel}:</span>
                  <strong className="text-emerald-300">
                    {currentPlaying.requestedBy}
                  </strong>
                  <span className="text-zinc-500">·</span>
                  <span className="text-amber-300 font-bold">
                    🔥 {currentPlaying.votes} {t.jukebox.votesLabel}
                  </span>
                </p>
              </div>
            </div>

            {/* Controles rápidos de Barbero / Admin */}
            {isBarberOrAdmin && (
              <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSkipTrack}
                  className="px-3 py-1.5 rounded-xl bg-[#D4AF37] hover:bg-amber-400 text-zinc-950 font-black text-xs inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  {t.jukebox.skipTrackBtn}
                </button>
                <button
                  type="button"
                  onClick={handleToggleFamilySafe}
                  className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    jukebox.familySafeMode
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.jukebox.familySafeToggle}
                </button>
              </div>
            )}
          </div>

          {/* Pestañas de Géneros Latinos */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedGenre('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  selectedGenre === 'ALL'
                    ? 'bg-[#D4AF37] text-zinc-950 border-[#D4AF37]'
                    : 'bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                🎵 {t.jukebox.allGenresTab}
              </button>
              {JUKEBOX_GENRES.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    selectedGenre === genre
                      ? 'bg-[#D4AF37] text-zinc-950 border-[#D4AF37]'
                      : 'bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>

            {jukebox.familySafeMode && (
              <p className="text-[11px] text-emerald-300 flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                {t.jukebox.explicitFilteredNotice}
              </p>
            )}
          </div>

          {/* Cola de Canciones Ordenada por Votos en Vivo */}
          <div className="space-y-2">
            {visibleSongs.map((song, idx) => {
              const hasVoted = jukebox.votedSongIds.includes(song.id);
              return (
                <div
                  key={song.id}
                  className={`rounded-2xl p-3 border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    song.isNowPlaying
                      ? 'bg-[#171A24] border-[#D4AF37]/60 shadow-[0_0_20px_rgba(212,175,55,0.12)]'
                      : 'bg-zinc-900/70 border-zinc-800/90 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-black text-zinc-400 flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </div>
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${
                        song.coverGradient || 'from-amber-500 to-zinc-900'
                      } border border-white/15 flex items-center justify-center shrink-0`}
                    >
                      <Music2 className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-white truncate">
                          {song.title}
                        </p>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-amber-300 text-[10px] font-bold">
                          {song.genre}
                        </span>
                        {song.isNowPlaying && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-black uppercase">
                            ● {t.jukebox.playingNowBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 truncate">
                        {song.artist} ·{' '}
                        <span className="text-zinc-300">
                          {t.jukebox.requestedByLabel}:{' '}
                          <strong className="text-emerald-300">
                            {song.requestedBy}
                          </strong>
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {isBarberOrAdmin && !song.isNowPlaying && (
                      <button
                        type="button"
                        onClick={() => handlePlayNow(song.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3 text-emerald-400" />
                        {t.jukebox.playNowBtn}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleVoteSong(song.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        hasVoted
                          ? 'bg-[#D4AF37] text-zinc-950 border-[#D4AF37] shadow-sm'
                          : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>{hasVoted ? t.jukebox.votedBtn : t.jukebox.voteBtn}</span>
                      <span className="ml-0.5 px-1.5 py-0.2 rounded bg-black/25 text-[11px]">
                        {song.votes}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Formulario Rápido para Pedir Canción (con límite de 1 cada 15 min) */}
          <div className="rounded-2xl bg-[#11131A] border border-zinc-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#D4AF37] flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4" />
                {t.jukebox.requestHeading}
              </h4>
              {cooldownRemainingSec > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold">
                  <Clock className="w-3 h-3" />
                  Próxima petición en {formatCooldown(cooldownRemainingSec)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder={t.jukebox.songTitlePlaceholder}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
              />
              <input
                type="text"
                value={songArtist}
                onChange={(e) => setSongArtist(e.target.value)}
                placeholder={t.jukebox.artistPlaceholder}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
              />
              <select
                value={songGenre}
                onChange={(e) => setSongGenre(e.target.value as JukeboxGenre)}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
              >
                {JUKEBOX_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder={t.jukebox.clientNamePlaceholder}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isExplicitTrack}
                  onChange={(e) => setIsExplicitTrack(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-900 text-amber-500"
                />
                <span>Contiene letra explícita (se oculta en Modo Familiar)</span>
              </label>

              <div className="flex items-center gap-2">
                <SaveButton
                  onSave={handleAddSongRequest}
                  disabled={
                    !songTitle.trim() ||
                    !songArtist.trim() ||
                    cooldownRemainingSec > 0
                  }
                  label={t.jukebox.submitSongBtn}
                />
              </div>
            </div>

            {cooldownRemainingSec > 0 && (
              <p className="text-[11px] text-amber-300/90 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {t.jukebox.cooldownNotice}
              </p>
            )}
          </div>
        </div>

        {/* Footer del modal */}
        <div className="px-5 py-3 bg-[#0D0F15] border-t border-zinc-800 flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-400">
            Sincronizado en tiempo real con el Widget #8 (La Rockola VIP) en Pantalla TV
          </span>
          <CloseButton onClick={onClose} />
        </div>
      </div>
    </div>
  );
};
