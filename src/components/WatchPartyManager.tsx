/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FUNCIONALIDAD 2: WATCH PARTY & QUINIELA DEPORTIVA EN VIVO ("WatchPartyManager.tsx")
 * Incluye:
 * 1. ClientQuinielaCard: Tarjeta interactiva "🔥 Quiniela del Día" para Fila Virtual y Mi Ficha Capilar,
 *    donde el cliente elige su equipo/peleador favorito con 1 toque antes de que cierre el evento.
 * 2. WatchPartyManagerModal: Gestor de Eventos en Admin para crear/editar el duelo activo
 *    (ej. "Serie Mundial: Yankees vs Dodgers", "Noche de Boxeo Título Mundial",
 *    "Pelota Invernal: Licey vs Águilas"), definir los dos equipos/peleadores, el premio en Puntos VIP
 *    (ej. +250 pts) y acreditar puntos a los ganadores.
 */

import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Lock,
  Settings,
  Sparkles,
  Trophy,
  Tv,
  Users,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { CloseButton } from './ui/CloseButton';
import { SaveButton, triggerSaveToast } from './ui/SaveButton';
import {
  dispatchWatchPartyVipPoints,
  loadWatchPartyState,
  saveWatchPartyState,
  WATCH_PARTY_SYNC_EVENT,
  WatchPartyEventState,
} from './WatchPartyTvWidget';

export interface ClientQuinielaCardProps {
  isAdminOrBarber?: boolean;
  onOpenAdminManager?: () => void;
  onVipPointsEarned?: (points: number) => void;
}

export const ClientQuinielaCard: React.FC<ClientQuinielaCardProps> = ({
  isAdminOrBarber = false,
  onOpenAdminManager,
  onVipPointsEarned,
}) => {
  const { t } = useLanguage();
  const [eventState, setEventState] = useState<WatchPartyEventState>(() =>
    loadWatchPartyState()
  );

  useEffect(() => {
    const handleSync = () => {
      setEventState(loadWatchPartyState());
    };
    window.addEventListener(WATCH_PARTY_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(WATCH_PARTY_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const totalVotes = Math.max(1, eventState.teamAVotes + eventState.teamBVotes);
  const pctA = Math.round((eventState.teamAVotes / totalVotes) * 100);
  const pctB = Math.max(0, 100 - pctA);

  const handleSelectFavorite = (side: 'A' | 'B') => {
    if (!eventState.isOpen) return;
    if (eventState.clientSelectedSide === side) return;

    let nextAVotes = eventState.teamAVotes;
    let nextBVotes = eventState.teamBVotes;

    if (eventState.clientSelectedSide === 'A') {
      nextAVotes = Math.max(0, nextAVotes - 1);
    } else if (eventState.clientSelectedSide === 'B') {
      nextBVotes = Math.max(0, nextBVotes - 1);
    }

    if (side === 'A') {
      nextAVotes += 1;
    } else {
      nextBVotes += 1;
    }

    const updated: WatchPartyEventState = {
      ...eventState,
      teamAVotes: nextAVotes,
      teamBVotes: nextBVotes,
      clientSelectedSide: side,
    };

    setEventState(updated);
    saveWatchPartyState(updated);

    const chosenName =
      side === 'A' ? eventState.teamAName : eventState.teamBName;
    triggerSaveToast(
      `🔥 Pronóstico registrado: ${chosenName} (+${eventState.rewardVipPoints} pts VIP en juego)`
    );

    if (onVipPointsEarned && !eventState.clientSelectedSide) {
      // Bono de participación instantáneo (+25 pts) o cuando gana
    }
  };

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#12141E] via-[#151824] to-[#0E1017] border border-[#D4AF37]/45 p-5 shadow-[0_14px_38px_rgba(0,0,0,0.65)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#D4AF37] block">
              {t.watchParty.cardBadge}
            </span>
            <h3 className="text-base sm:text-lg font-black text-white">
              {t.watchParty.cardTitle}: {eventState.title}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-mono-tabular font-black flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" />
            {t.watchParty.rewardBadgePrefix} +{eventState.rewardVipPoints} PTS
            VIP
          </span>

          <span
            className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase flex items-center gap-1 ${
              eventState.isOpen
                ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                : 'bg-zinc-800 border border-zinc-700 text-zinc-400'
            }`}
          >
            {eventState.isOpen ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                {t.watchParty.eventOpenBadge}
              </>
            ) : (
              <>
                <Lock className="w-3 h-3" />
                {t.watchParty.eventClosedBadge}
              </>
            )}
          </span>

          {isAdminOrBarber && onOpenAdminManager && (
            <button
              type="button"
              onClick={onOpenAdminManager}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              ✏️ Editar Evento
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-zinc-300 leading-relaxed">
        {t.watchParty.cardSubtitle}
      </p>

      {/* Botones Interactivos de 1 Toque para elegir Favorito */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Equipo / Peleador A */}
        <button
          type="button"
          disabled={!eventState.isOpen}
          onClick={() => handleSelectFavorite('A')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
            eventState.clientSelectedSide === 'A'
              ? 'bg-gradient-to-r from-[#261E0A] to-[#171923] border-2 border-[#D4AF37] shadow-[0_0_24px_rgba(212,175,55,0.25)]'
              : 'bg-zinc-900/90 border-zinc-800 hover:border-[#D4AF37]/60'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#D4AF37]/20 text-[#D4AF37] text-[10px] font-black uppercase">
                {eventState.teamABadge}
              </span>
              {eventState.clientSelectedSide === 'A' && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-black uppercase">
                  ✓ {t.watchParty.yourPickBadge}
                </span>
              )}
            </div>
            <div className="text-sm sm:text-base font-black text-white truncate">
              {t.watchParty.voteForBtn} {eventState.teamAName}
            </div>
            <div className="text-[11px] text-zinc-400">
              {eventState.teamAVotes} votos en vivo
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-2xl font-mono-tabular font-black text-[#D4AF37]">
              {pctA}%
            </div>
          </div>
        </button>

        {/* Equipo / Peleador B */}
        <button
          type="button"
          disabled={!eventState.isOpen}
          onClick={() => handleSelectFavorite('B')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
            eventState.clientSelectedSide === 'B'
              ? 'bg-gradient-to-r from-[#0B2219] to-[#141822] border-2 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.25)]'
              : 'bg-zinc-900/90 border-zinc-800 hover:border-emerald-500/50'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase">
                {eventState.teamBBadge}
              </span>
              {eventState.clientSelectedSide === 'B' && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-black uppercase">
                  ✓ {t.watchParty.yourPickBadge}
                </span>
              )}
            </div>
            <div className="text-sm sm:text-base font-black text-white truncate">
              {t.watchParty.voteForBtn} {eventState.teamBName}
            </div>
            <div className="text-[11px] text-zinc-400">
              {eventState.teamBVotes} votos en vivo
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-2xl font-mono-tabular font-black text-emerald-400">
              {pctB}%
            </div>
          </div>
        </button>
      </div>

      {/* Barra de progreso en vivo conectada a Pantalla TV */}
      <div className="space-y-1.5">
        <div className="w-full h-3 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden flex p-0.5 gap-0.5">
          <div
            style={{ width: `${pctA}%` }}
            className="h-full rounded-l-full bg-gradient-to-r from-amber-600 via-[#D4AF37] to-amber-300 transition-all duration-500"
          />
          <div
            style={{ width: `${pctB}%` }}
            className="h-full rounded-r-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500"
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span className="flex items-center gap-1.5">
            <Tv className="w-3.5 h-3.5 text-[#D4AF37]" />
            Proyectándose en vivo en Widget #9 de la Pantalla TV
          </span>
          <span className="flex items-center gap-1 font-bold text-zinc-300">
            <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
            {eventState.teamAVotes + eventState.teamBVotes}{' '}
            {t.watchParty.totalVotesLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

export interface WatchPartyManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAwardVipPoints?: (points: number) => void;
}

export const WatchPartyManagerModal: React.FC<WatchPartyManagerModalProps> = ({
  isOpen,
  onClose,
  onAwardVipPoints,
}) => {
  const { t } = useLanguage();
  const [formState, setFormState] = useState<WatchPartyEventState>(() =>
    loadWatchPartyState()
  );

  useEffect(() => {
    if (isOpen) {
      setFormState(loadWatchPartyState());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const applyCulturalPreset = (preset: 'lidom' | 'mlb' | 'boxing') => {
    if (preset === 'lidom') {
      setFormState({
        ...formState,
        id: `wp-lidom-${Date.now()}`,
        title: 'Pelota Invernal: Licey vs Águilas',
        category: '⚾ LIDOM · Clásico Dominicano en Vivo',
        teamAName: 'Tigres del Licey',
        teamABadge: '🔵 LICEY',
        teamAVotes: 22,
        teamBName: 'Águilas Cibaeñas',
        teamBBadge: '🦅 ÁGUILAS',
        teamBVotes: 20,
        rewardVipPoints: 250,
        isOpen: true,
        winnerSide: null,
      });
    } else if (preset === 'mlb') {
      setFormState({
        ...formState,
        id: `wp-mlb-${Date.now()}`,
        title: 'Serie Mundial: Yankees vs Dodgers',
        category: '⚾ MLB World Series · Watch Party VIP',
        teamAName: 'NY Yankees',
        teamABadge: '🗽 YANKEES',
        teamAVotes: 28,
        teamBName: 'LA Dodgers',
        teamBBadge: '🌴 DODGERS',
        teamBVotes: 21,
        rewardVipPoints: 300,
        isOpen: true,
        winnerSide: null,
      });
    } else {
      setFormState({
        ...formState,
        id: `wp-box-${Date.now()}`,
        title: 'Noche de Boxeo Título Mundial',
        category: '🥊 Boxeo Estelar · Las Vegas Pay-Per-View',
        teamAName: 'Canelo Álvarez',
        teamABadge: '🥊 CANELO',
        teamAVotes: 18,
        teamBName: 'David Benavidez',
        teamBBadge: '🥊 BENAVIDEZ',
        teamBVotes: 16,
        rewardVipPoints: 350,
        isOpen: true,
        winnerSide: null,
      });
    }
  };

  const handleSaveWatchPartyConfig = () => {
    saveWatchPartyState(formState);
    triggerSaveToast(t.watchParty.winnerAwardedToast);
  };

  const handleDeclareWinnerAndCredit = (winner: 'A' | 'B') => {
    const updated: WatchPartyEventState = {
      ...formState,
      isOpen: false,
      winnerSide: winner,
    };
    setFormState(updated);
    saveWatchPartyState(updated);

    // Acreditar Puntos VIP al cliente si acertó o como recompensa del evento
    dispatchWatchPartyVipPoints(formState.rewardVipPoints);
    if (onAwardVipPoints) {
      onAwardVipPoints(formState.rewardVipPoints);
    }

    const winnerName =
      winner === 'A' ? formState.teamAName : formState.teamBName;
    triggerSaveToast(
      `🏆 Ganador: ${winnerName} · +${formState.rewardVipPoints} Puntos VIP acreditados`
    );
  };

  return (
    <div
      className="fixed inset-0 z-[125] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.watchParty.adminModalTitle}
    >
      <div className="max-w-3xl w-full bg-[#0A0B0E] border border-[#D4AF37]/45 rounded-3xl shadow-2xl overflow-hidden my-auto">
        {/* Cabecera */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#12141C] via-[#171A24] to-[#12141C] border-b border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D4AF37] block">
                WIDGET #9 PANTALLA TV · FIDELIZACIÓN VIP
              </span>
              <h2 className="text-base sm:text-lg font-black text-white">
                {t.watchParty.adminModalTitle}
              </h2>
            </div>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          <p className="text-xs text-zinc-400">
            {t.watchParty.adminModalSubtitle}
          </p>

          {/* Presets Culturales Rápidos */}
          <div className="space-y-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#D4AF37] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Plantillas Rápidas de Eventos Latinos
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => applyCulturalPreset('lidom')}
                className="px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-amber-300 text-left cursor-pointer"
              >
                {t.watchParty.presetBaseballBtn}
              </button>
              <button
                type="button"
                onClick={() => applyCulturalPreset('mlb')}
                className="px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-amber-300 text-left cursor-pointer"
              >
                {t.watchParty.presetMlbBtn}
              </button>
              <button
                type="button"
                onClick={() => applyCulturalPreset('boxing')}
                className="px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-amber-300 text-left cursor-pointer"
              >
                {t.watchParty.presetBoxingBtn}
              </button>
            </div>
          </div>

          {/* Formulario de Configuración del Evento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#12141C] border border-zinc-800 rounded-2xl p-4">
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                {t.watchParty.eventTitleLabel}
              </label>
              <input
                type="text"
                value={formState.title}
                onChange={(e) =>
                  setFormState({ ...formState, title: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                {t.watchParty.eventCategoryLabel}
              </label>
              <input
                type="text"
                value={formState.category}
                onChange={(e) =>
                  setFormState({ ...formState, category: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                {t.watchParty.rewardPointsLabel}
              </label>
              <input
                type="number"
                min={50}
                max={2000}
                step={25}
                value={formState.rewardVipPoints}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    rewardVipPoints: Math.max(
                      25,
                      Number(e.target.value) || 250
                    ),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-[#D4AF37] font-mono-tabular font-black focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-amber-300 block mb-1">
                {t.watchParty.teamALabel}
              </label>
              <input
                type="text"
                value={formState.teamAName}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    teamAName: e.target.value,
                    teamABadge: e.target.value.slice(0, 12).toUpperCase(),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-emerald-300 block mb-1">
                {t.watchParty.teamBLabel}
              </label>
              <input
                type="text"
                value={formState.teamBName}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    teamBName: e.target.value,
                    teamBBadge: e.target.value.slice(0, 12).toUpperCase(),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div className="sm:col-span-2 pt-2 flex items-center justify-between">
              <label className="inline-flex items-center gap-2.5 text-xs font-bold text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.isOpen}
                  onChange={(e) =>
                    setFormState({ ...formState, isOpen: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-zinc-700 bg-zinc-900 text-amber-500"
                />
                <span>{t.watchParty.statusToggleLabel}</span>
              </label>

              <SaveButton onSave={handleSaveWatchPartyConfig} />
            </div>
          </div>

          {/* Declarar Ganador y Acreditar Puntos VIP */}
          <div className="bg-[#12141C] border border-[#D4AF37]/35 rounded-2xl p-4 space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-[#D4AF37] flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              {t.watchParty.declareWinnerLabel} (+{formState.rewardVipPoints}{' '}
              pts)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleDeclareWinnerAndCredit('A')}
                className="py-2.5 px-4 rounded-xl bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                🏆 Ganó {formState.teamAName} (+{formState.rewardVipPoints} pts)
              </button>
              <button
                type="button"
                onClick={() => handleDeclareWinnerAndCredit('B')}
                className="py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                🏆 Ganó {formState.teamBName} (+{formState.rewardVipPoints} pts)
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#0D0F15] border-t border-zinc-800 flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-400">
            Sincronizado en tiempo real con el Widget #9 en Pantalla TV y Puntos
            VIP
          </span>
          <CloseButton onClick={onClose} />
        </div>
      </div>
    </div>
  );
};
