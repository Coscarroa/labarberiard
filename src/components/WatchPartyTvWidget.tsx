/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * WIDGET #9 PARA MODO PANTALLA TV ("WatchPartyTvWidget.tsx"):
 * - Muestra el duelo deportivo del día ("Serie Mundial: Yankees vs Dodgers",
 *   "Pelota Invernal: Licey vs Águilas", "Noche de Boxeo Título Mundial", etc.)
 * - Barras de progreso animadas en vivo indicando qué porcentaje de la barbería
 *   apoya a cada equipo/peleador y el premio en Puntos VIP en juego (ej. +250 pts).
 * - Sincronizado en tiempo real con WatchPartyManager.tsx y la tarjeta "🔥 Quiniela del Día".
 */

import React, { useEffect, useState } from 'react';
import { Flame, Trophy, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface WatchPartyEventState {
  id: string;
  title: string;
  category: string;
  teamAName: string;
  teamABadge: string;
  teamAVotes: number;
  teamBName: string;
  teamBBadge: string;
  teamBVotes: number;
  rewardVipPoints: number;
  isOpen: boolean;
  winnerSide: 'A' | 'B' | null;
  clientSelectedSide: 'A' | 'B' | null;
  pointsClaimedForEventId: string | null;
}

export const WATCH_PARTY_STORAGE_KEY = 'barber_rd_watch_party_state_v1';
export const WATCH_PARTY_SYNC_EVENT = 'rd-watch-party-state-updated';
export const WATCH_PARTY_VIP_POINTS_EVENT = 'rd-watch-party-award-vip-points';

export const DEFAULT_WATCH_PARTY_STATE: WatchPartyEventState = {
  id: 'wp-lidom-licey-aguilas',
  title: 'Pelota Invernal: Licey vs Águilas',
  category: '⚾ LIDOM · Clásico Dominicano en Vivo',
  teamAName: 'Tigres del Licey',
  teamABadge: '🔵 LICEY',
  teamAVotes: 19,
  teamBName: 'Águilas Cibaeñas',
  teamBBadge: '🦅 ÁGUILAS',
  teamBVotes: 17,
  rewardVipPoints: 250,
  isOpen: true,
  winnerSide: null,
  clientSelectedSide: null,
  pointsClaimedForEventId: null,
};

export function loadWatchPartyState(): WatchPartyEventState {
  if (typeof window === 'undefined') return DEFAULT_WATCH_PARTY_STATE;
  try {
    const raw = window.localStorage.getItem(WATCH_PARTY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WatchPartyEventState;
      if (parsed && parsed.title && parsed.teamAName && parsed.teamBName) {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return DEFAULT_WATCH_PARTY_STATE;
}

export function saveWatchPartyState(state: WatchPartyEventState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WATCH_PARTY_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(WATCH_PARTY_SYNC_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function dispatchWatchPartyVipPoints(points: number): void {
  if (typeof window === 'undefined' || points <= 0) return;
  window.dispatchEvent(
    new CustomEvent(WATCH_PARTY_VIP_POINTS_EVENT, { detail: { points } })
  );
}

export interface WatchPartyTvWidgetProps {
  compact?: boolean;
  onEditClick?: () => void;
}

export const WatchPartyTvWidget: React.FC<WatchPartyTvWidgetProps> = ({
  compact = false,
  onEditClick,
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

  const totalVotes = Math.max(
    1,
    eventState.teamAVotes + eventState.teamBVotes
  );
  const pctA = Math.round((eventState.teamAVotes / totalVotes) * 100);
  const pctB = Math.max(0, 100 - pctA);

  return (
    <div
      onDoubleClick={onEditClick}
      className="w-full h-full rounded-2xl bg-gradient-to-br from-[#0E1118]/95 via-[#131722]/95 to-[#0B0D13]/95 border border-[#D4AF37]/45 shadow-[0_12px_35px_rgba(0,0,0,0.85)] px-3.5 py-2.5 flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Fila superior: Badge Watch Party + Premio en Puntos VIP */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
          <Flame className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
          <span className="text-[10px] font-black uppercase tracking-widest text-[#D4AF37] truncate">
            {t.watchParty.tvWidgetTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2 py-0.5 rounded-md bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] text-[9px] font-mono-tabular font-black flex items-center gap-1">
            <Trophy className="w-2.5 h-2.5" />+{eventState.rewardVipPoints} PTS
            VIP
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
              eventState.isOpen
                ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                : 'bg-zinc-800 border border-zinc-700 text-zinc-400'
            }`}
          >
            {eventState.isOpen
              ? t.watchParty.tvWidgetLiveBadge
              : t.watchParty.eventClosedBadge}
          </span>
        </div>
      </div>

      {/* Título del Duelo Deportivo */}
      <div className="my-1 min-w-0">
        <div className="text-[9px] font-bold text-zinc-400 truncate">
          {eventState.category}
        </div>
        <h4
          className={`font-black text-white truncate leading-tight ${
            compact ? 'text-xs' : 'text-sm sm:text-base'
          }`}
        >
          {eventState.title}
        </h4>
      </div>

      {/* Duelo y Barra de Progreso Dual Animada en Vivo */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-black">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] text-[10px] truncate">
              {eventState.teamAName}
            </span>
            <span className="font-mono-tabular text-[#D4AF37]">{pctA}%</span>
          </div>

          <span className="text-[10px] font-black text-zinc-500">VS</span>

          <div className="flex items-center gap-1.5 min-w-0 justify-end">
            <span className="font-mono-tabular text-emerald-400">{pctB}%</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] truncate">
              {eventState.teamBName}
            </span>
          </div>
        </div>

        {/* Barra de progreso dividida en vivo */}
        <div className="w-full h-3 rounded-full bg-zinc-900 border border-zinc-700/80 overflow-hidden flex p-0.5 gap-0.5">
          <div
            style={{ width: `${pctA}%` }}
            className="h-full rounded-l-full bg-gradient-to-r from-amber-600 via-[#D4AF37] to-amber-300 transition-all duration-500"
          />
          <div
            style={{ width: `${pctB}%` }}
            className="h-full rounded-r-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500"
          />
        </div>

        <div className="flex items-center justify-between text-[10px] text-zinc-400">
          <span>
            {eventState.teamAVotes} votos ·{' '}
            {eventState.winnerSide === 'A' && '🏆 GANADOR'}
          </span>
          <span className="flex items-center gap-1 text-zinc-300 font-semibold">
            <Users className="w-3 h-3 text-[#D4AF37]" />
            {eventState.teamAVotes + eventState.teamBVotes}{' '}
            {t.watchParty.totalVotesLabel}
          </span>
          <span>
            {eventState.winnerSide === 'B' && '🏆 GANADOR · '}
            {eventState.teamBVotes} votos
          </span>
        </div>
      </div>
    </div>
  );
};
