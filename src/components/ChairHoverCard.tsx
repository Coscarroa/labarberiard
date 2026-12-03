/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tarjeta Flotante Inteligente (Smart Glass Popover) al hacer Hover / Tap
 * sobre cualquier Silla de Barbero en el Plano Arquitectónico 2D.
 * - Posicionamiento inteligente dentro de los bordes visibles del mapa (evita desbordes).
 * - Muestra datos del barbero, estado en tiempo real, estado de la posición y coordenadas,
 *   citas programadas hoy y acción directa "Reservar esta silla".
 */

import React, { useState } from 'react';
import {
  BellRing,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  Star,
  Wallet,
  X,
} from 'lucide-react';
import type { FloorElement } from '../types/floorplan';
import { useLanguage } from '../context/LanguageContext';
import { QuickPayTipModal } from './QuickPayTipModal';

export interface ChairHoverCardProps {
  chairElement: FloorElement;
  isSelected?: boolean;
  isWatched?: boolean;
  nearestMirrorLabel?: string;
  onSelectChair: (chairId: string) => void;
  onToggleWatchChair?: (chairId: string) => void;
  onClose?: () => void;
  onMouseEnterCard?: () => void;
  onMouseLeaveCard?: () => void;
}

function getInitials(fullName: string): string {
  const cleaned = fullName.replace(/"[^"]*"/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const ChairHoverCard: React.FC<ChairHoverCardProps> = ({
  chairElement,
  isSelected = false,
  isWatched = false,
  nearestMirrorLabel,
  onSelectChair,
  onToggleWatchChair,
  onClose,
  onMouseEnterCard,
  onMouseLeaveCard,
}) => {
  const { t } = useLanguage();
  const [isQuickPayOpen, setIsQuickPayOpen] = useState(false);
  const barber = chairElement.barber;
  if (!barber) return null;

  const {
    chairId,
    chairNumber,
    barberName,
    specialty,
    rating = 4.9,
    status,
    estimatedFreeTime = '2:30 PM',
    appointmentsToday = 6,
    positionDescription,
  } = barber;

  const xRound = Math.round(chairElement.xPercent);
  const yRound = Math.round(chairElement.yPercent);

  // Cálculo automático de anclaje para que el popover jamás se salga de los bordes del mapa
  const placeBelow = chairElement.yPercent < 42;
  const horizontalAlign =
    chairElement.xPercent < 28
      ? 'left'
      : chairElement.xPercent > 72
      ? 'right'
      : 'center';

  const leftPercent = Math.max(8, Math.min(92, chairElement.xPercent));
  const topPercent = placeBelow
    ? Math.min(88, chairElement.yPercent + chairElement.heightPercent * 0.55)
    : Math.max(12, chairElement.yPercent - chairElement.heightPercent * 0.55);

  const transformStyle = `${
    horizontalAlign === 'left'
      ? 'translateX(-14%)'
      : horizontalAlign === 'right'
      ? 'translateX(-86%)'
      : 'translateX(-50%)'
  } ${placeBelow ? 'translateY(8px)' : 'translateY(calc(-100% - 8px))'}`;

  const statusConfig =
    status === 'libre'
      ? {
          badgeText: '🟢 Disponible ahora',
          badgeClass:
            'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40 shadow-[0_0_12px_rgba(34,197,94,0.2)]',
          dotClass: 'bg-[#22C55E]',
        }
      : status === 'ocupado'
      ? {
          badgeText: `🟡 En corte — libera aprox. ${estimatedFreeTime}`,
          badgeClass:
            'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40 shadow-[0_0_12px_rgba(245,158,11,0.2)]',
          dotClass: 'bg-[#F59E0B]',
        }
      : {
          badgeText: '🔴 Descanso / Fuera de turno',
          badgeClass:
            'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40 shadow-[0_0_12px_rgba(239,68,68,0.18)]',
          dotClass: 'bg-[#EF4444]',
        };

  const stationContextText =
    positionDescription ||
    `Silla #0${chairNumber} • ${nearestMirrorLabel || 'Frente a Espejo LED'}`;

  return (
    <div
      onMouseEnter={onMouseEnterCard}
      onMouseLeave={onMouseLeaveCard}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{
        left: `${leftPercent}%`,
        top: `${topPercent}%`,
        transform: transformStyle,
      }}
      className="absolute z-40 w-[268px] sm:w-[292px] rounded-2xl bg-[#0D0E14]/95 backdrop-blur-xl border border-[#D9A05B]/50 p-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.85),0_0_24px_rgba(217,160,91,0.18)] text-left select-none animate-in fade-in zoom-in-95 duration-150"
      role="dialog"
      aria-label={`Información en vivo de Silla #0${chairNumber}`}
    >
      {/* Cabecera: Avatar + Nombre Completo + Especialidad + Calificación */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#D9A05B] to-[#9A6B32] text-[#090A0F] font-display font-extrabold text-sm flex items-center justify-center shrink-0 shadow-md">
            {getInitials(barberName)}
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#0D0E14] ${statusConfig.dotClass}`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-[#D9A05B]/15 border border-[#D9A05B]/40 font-mono-tabular text-[9px] font-bold text-[#D9A05B]">
                SILLA #0{chairNumber}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-mono-tabular font-bold text-[#F59E0B]">
                <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                {rating.toFixed(1)}
              </span>
            </div>
            <h4 className="font-display text-sm font-bold text-[#F4F4F6] truncate mt-0.5">
              {barberName}
            </h4>
            <p className="text-[11px] text-[#A1A1AA] truncate flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-[#D9A05B] shrink-0" />
              <span className="truncate">{specialty}</span>
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tarjeta de estación"
            className="w-7 h-7 rounded-lg bg-[#161822] border border-[#27272A] text-[#A1A1AA] hover:text-[#F4F4F6] hover:border-[#D9A05B] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 2. Badge Luminoso de Estado en Tiempo Real */}
      <div
        className={`mt-2.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-2 ${statusConfig.badgeClass}`}
      >
        <span className="truncate">{statusConfig.badgeText}</span>
      </div>

      {/* 3. Estado de la Posición, Coordenadas y Citas Programadas Hoy */}
      <div className="mt-2.5 p-2.5 rounded-xl bg-[#090A0F]/90 border border-[#26262E] space-y-1.5 text-[10.5px]">
        <div className="flex items-center justify-between gap-2 text-[#E4E4E7]">
          <span className="flex items-center gap-1 font-medium truncate">
            <MapPin className="w-3 h-3 text-[#D9A05B] shrink-0" />
            <span className="truncate">{stationContextText}</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#1E202B] font-mono-tabular text-[#A1A1AA]">
          <span>
            X: <strong className="text-[#D9A05B]">{xRound}%</strong> | Y:{' '}
            <strong className="text-[#D9A05B]">{yRound}%</strong>
          </span>
          <span className="flex items-center gap-1 text-[#F4F4F6]">
            <Clock className="w-3 h-3 text-[#22C55E]" />
            <strong>{appointmentsToday}</strong> citas hoy
          </span>
        </div>
      </div>

      {/* 4. Acción Directa: Reservar esta silla + Aviso opcional */}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectChair(chairId)}
          className={`flex-1 min-h-[38px] px-3 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            isSelected
              ? 'bg-[#22C55E] text-[#090A0F] shadow-[0_0_16px_rgba(34,197,94,0.35)]'
              : 'bg-[#D9A05B] hover:bg-[#E5B06B] text-[#090A0F] shadow-[0_0_16px_rgba(217,160,91,0.3)]'
          }`}
        >
          {isSelected ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Silla seleccionada</span>
            </>
          ) : (
            <>
              <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Reservar esta silla</span>
            </>
          )}
        </button>

        {status === 'ocupado' && onToggleWatchChair && (
          <button
            type="button"
            onClick={() => onToggleWatchChair(chairId)}
            title="Recibir alerta Push al liberarse esta silla"
            className={`min-h-[38px] px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer border transition-colors ${
              isWatched
                ? 'bg-[#22C55E]/20 border-[#22C55E] text-[#22C55E]'
                : 'bg-[#14151D] border-[#D9A05B]/50 text-[#D9A05B] hover:bg-[#D9A05B]/15'
            }`}
          >
            <BellRing className="w-3.5 h-3.5 shrink-0" />
            <span>{isWatched ? 'ON' : 'Avisar'}</span>
          </button>
        )}
      </div>

      {/* 5. Botón Pago Rápido / Propina Directa (Zelle, CashApp, Venmo) */}
      <button
        type="button"
        onClick={() => setIsQuickPayOpen(true)}
        className="mt-2 w-full min-h-[34px] px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
      >
        <Wallet className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
        <span className="truncate">{t.quickPayTip.triggerBtn}</span>
      </button>

      <QuickPayTipModal
        isOpen={isQuickPayOpen}
        onClose={() => setIsQuickPayOpen(false)}
        initialChairId={chairId}
        initialBarberName={barberName}
      />
    </div>
  );
};
