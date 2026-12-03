/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Renderizador SVG Arquitectónico Cenital (Top-Down CAD / Isométrico limpio)
 * para todos los elementos del plano 2D de LA BARBERÍA RD:
 * - Estaciones de trabajo: Silla de Barbero Clásica ('chair'), Lavacabezas ('wash_station')
 * - Mobiliario y zonas: Espejo LED ('mirror'), Sofá VIP ('sofa'), Planta ('plant'),
 *   Recepción POS ('reception'), Pantalla TV ('tv'), Entrada & Barber Pole ('entrance'),
 *   Barra de Café ('coffee').
 */

import React from 'react';
import { BellRing } from 'lucide-react';
import type { FloorChairStatus, FloorElement } from '../types/floorplan';
import { useLiveTvSponsorAd } from './SponsoredMonetizationModule';
import { useLanguage } from '../context/LanguageContext';

export interface FloorElementRenderProps {
  element: FloorElement;
  isSelected?: boolean;
  isBarberMine?: boolean;
  isWatched?: boolean;
  isEditing?: boolean;
  compact?: boolean;
  onToggleWatchChair?: (chairId: string) => void;
}

export const CHAIR_STATUS_META: Record<
  FloorChairStatus,
  {
    color: string;
    label: string;
    badgeBg: string;
    textClass: string;
    borderClass: string;
    glowShadow: string;
  }
> = {
  libre: {
    color: '#22C55E',
    label: 'Libre',
    badgeBg: 'rgba(34, 197, 94, 0.16)',
    textClass: 'text-[#22C55E]',
    borderClass: 'border-[#22C55E]',
    glowShadow: '0 0 18px rgba(34,197,94,0.32)',
  },
  ocupado: {
    color: '#F59E0B',
    label: 'En Corte',
    badgeBg: 'rgba(245, 158, 11, 0.16)',
    textClass: 'text-[#F59E0B]',
    borderClass: 'border-[#F59E0B]',
    glowShadow: '0 0 18px rgba(245,158,11,0.32)',
  },
  fuera: {
    color: '#EF4444',
    label: 'Descanso',
    badgeBg: 'rgba(239, 68, 68, 0.15)',
    textClass: 'text-[#EF4444]',
    borderClass: 'border-[#EF4444]/80',
    glowShadow: '0 0 14px rgba(239,68,68,0.25)',
  },
};

export const FloorElementRender: React.FC<FloorElementRenderProps> = ({
  element,
  isSelected = false,
  isBarberMine = false,
  isWatched = false,
  isEditing = false,
  compact = false,
  onToggleWatchChair,
}) => {
  const { type, label, rotation, barber } = element;
  const { t } = useLanguage();
  const { activeAd } = useLiveTvSponsorAd();

  // ===========================================================================
  // 1. SILLA DE BARBERO CLÁSICA (INTERACTIVA CON ESTADO EN VIVO)
  // ===========================================================================
  if (type === 'chair') {
    const status: FloorChairStatus = barber?.status || 'libre';
    const st = CHAIR_STATUS_META[status];
    const chairNumber = barber?.chairNumber || 1;
    const nickname = barber?.nickname || label;

    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center select-none group">
        {/* Icono SVG cenital rotado según el ángulo de la estación */}
        <div
          style={{ transform: `rotate(${rotation}deg)` }}
          className="relative w-full h-[72%] flex items-center justify-center transition-transform duration-200"
        >
          <svg
            viewBox="0 0 80 80"
            fill="none"
            className="w-full h-full max-w-[68px] max-h-[68px] overflow-visible drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
            aria-hidden="true"
          >
            {/* Base hidráulica circular */}
            <circle
              cx="40"
              cy="40"
              r="29"
              fill="#0A0B0E"
              stroke={isSelected || isBarberMine ? '#D9A05B' : st.color}
              strokeWidth={isSelected || isBarberMine ? 2.6 : 1.8}
            />

            {/* Anillo orbital animado según disponibilidad */}
            {status === 'libre' && (
              <circle
                cx="40"
                cy="40"
                r="34"
                stroke="#22C55E"
                strokeWidth="2"
                strokeOpacity="0.85"
                className="hud-ring-pulse"
              />
            )}
            {status === 'ocupado' && (
              <circle
                cx="40"
                cy="40"
                r="34"
                stroke="#F59E0B"
                strokeWidth="2.2"
                strokeDasharray="11 6"
                strokeLinecap="round"
                className="hud-ring-spin"
              />
            )}
            {status === 'fuera' && (
              <circle
                cx="40"
                cy="40"
                r="33.5"
                stroke="#EF4444"
                strokeWidth="1.6"
                strokeOpacity="0.6"
                strokeDasharray="4 5"
              />
            )}

            {/* Reposapiés cromado frontal (orientado hacia arriba a 0°) */}
            <rect
              x="27"
              y="12"
              width="26"
              height="6"
              rx="2.5"
              fill="#1E202B"
              stroke="#E4E4E7"
              strokeWidth="1.3"
            />
            <line
              x1="33"
              y1="18"
              x2="33"
              y2="24"
              stroke="#A1A1AA"
              strokeWidth="1.6"
            />
            <line
              x1="47"
              y1="18"
              x2="47"
              y2="24"
              stroke="#A1A1AA"
              strokeWidth="1.6"
            />

            {/* Cojín principal acolchado */}
            <rect
              x="24"
              y="24"
              width="32"
              height="24"
              rx="6"
              fill="#151722"
              stroke="#D9A05B"
              strokeWidth="1.6"
            />
            {/* Costuras del asiento */}
            <line
              x1="28"
              y1="32"
              x2="52"
              y2="32"
              stroke="rgba(217,160,91,0.28)"
              strokeWidth="1"
            />
            <line
              x1="28"
              y1="40"
              x2="52"
              y2="40"
              stroke="rgba(217,160,91,0.28)"
              strokeWidth="1"
            />

            {/* Apoyabrazos laterales cromados/dorados */}
            <rect
              x="17.5"
              y="25"
              width="5"
              height="21"
              rx="2.5"
              fill="#D9A05B"
              fillOpacity="0.8"
            />
            <rect
              x="57.5"
              y="25"
              width="5"
              height="21"
              rx="2.5"
              fill="#D9A05B"
              fillOpacity="0.8"
            />

            {/* Respaldo anatómico */}
            <rect
              x="22"
              y="49"
              width="36"
              height="10"
              rx="5"
              fill={st.badgeBg}
              stroke={st.color}
              strokeWidth="1.8"
            />
            {/* Cabecera ajustable */}
            <rect
              x="30"
              y="60"
              width="20"
              height="5.5"
              rx="2.5"
              fill="#D9A05B"
              fillOpacity="0.92"
            />

            {/* LED central indicador de estado */}
            <circle cx="40" cy="36" r="3.5" fill={st.color} />
          </svg>

          {/* Badge #01 siempre derecho (contra-rotado para lectura clara) */}
          <span
            style={{ transform: `rotate(${-rotation}deg)` }}
            className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-md bg-[#090A0F]/95 border border-[#D9A05B]/80 font-mono-tabular text-[9px] font-bold text-[#F4F4F6] shadow-md"
          >
            #0{chairNumber}
          </span>
        </div>

        {/* Etiqueta inferior del barbero y estado */}
        <div className="mt-0.5 px-2 py-0.5 rounded-lg bg-[#090A0F]/95 border border-[#26262E] text-center max-w-[116px] shadow-lg">
          <div className="text-[10px] font-bold text-[#F4F4F6] truncate leading-tight">
            {nickname}
          </div>
          <div
            className={`text-[8.5px] font-mono-tabular font-semibold leading-tight flex items-center justify-center gap-1 ${st.textClass}`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: st.color }}
            />
            <span>
              {isEditing
                ? `${Math.round(element.xPercent)}%,${Math.round(element.yPercent)}%`
                : st.label}
            </span>
          </div>
        </div>

        {/* Botón rápido de aviso Push cuando está en corte en vista cliente */}
        {!isEditing &&
          !compact &&
          status === 'ocupado' &&
          onToggleWatchChair &&
          barber?.chairId && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatchChair(barber.chairId);
              }}
              className={`mt-0.5 px-2 py-0.5 rounded-md text-[8.5px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                isWatched
                  ? 'bg-[#D9A05B] text-[#090A0F]'
                  : 'bg-[#14151D]/95 text-[#D9A05B] border border-[#D9A05B]/60 hover:bg-[#D9A05B] hover:text-[#090A0F]'
              }`}
            >
              <BellRing className="w-2.5 h-2.5 shrink-0" />
              <span>{isWatched ? 'Aviso ON' : 'Avisar'}</span>
            </button>
          )}
      </div>
    );
  }

  // ===========================================================================
  // 2. ESTACIÓN DE LAVADO (LAVACABEZAS)
  // ===========================================================================
  if (type === 'wash_station') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center select-none">
        <div
          style={{ transform: `rotate(${rotation}deg)` }}
          className="w-full h-[80%] flex items-center justify-center"
        >
          <svg
            viewBox="0 0 90 110"
            fill="none"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Base del lavacabezas */}
            <rect
              x="12"
              y="8"
              width="66"
              height="94"
              rx="14"
              fill="#11131C"
              stroke="#22D3EE"
              strokeOpacity="0.55"
              strokeWidth="1.8"
            />
            {/* Tarja cerámica superior */}
            <ellipse
              cx="45"
              cy="26"
              rx="22"
              ry="14"
              fill="#090A0F"
              stroke="#22D3EE"
              strokeWidth="1.8"
            />
            {/* Grifería y agua */}
            <circle cx="45" cy="18" r="3" fill="#D9A05B" />
            <path
              d="M45 21 V28 M39 26 Q45 31 51 26"
              stroke="#22D3EE"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Sillón reclinado */}
            <rect
              x="22"
              y="44"
              width="46"
              height="34"
              rx="8"
              fill="#171925"
              stroke="#D9A05B"
              strokeOpacity="0.7"
              strokeWidth="1.5"
            />
            {/* Reposapiernas extendido */}
            <rect
              x="25"
              y="80"
              width="40"
              height="15"
              rx="5"
              fill="#14151D"
              stroke="#3F3F46"
              strokeWidth="1.3"
            />
          </svg>
        </div>
        <span className="text-[9px] font-mono-tabular uppercase tracking-wider text-cyan-300/90 bg-[#090A0F]/90 px-1.5 py-0.5 rounded border border-cyan-500/30 truncate max-w-full">
          {label}
        </span>
      </div>
    );
  }

  // ===========================================================================
  // 3. ESPEJO CON LUZ LED / TOCADOR
  // ===========================================================================
  if (type === 'mirror') {
    return (
      <div
        style={{ transform: `rotate(${rotation}deg)` }}
        className="w-full h-full flex items-center justify-center select-none"
      >
        <svg
          viewBox="0 0 140 44"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="ledMirrorAura" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#D9A05B" stopOpacity="0.45" />
              <stop offset="70%" stopColor="#D9A05B" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#D9A05B" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Halo de luz cálida LED proyectado */}
          <ellipse cx="70" cy="26" rx="68" ry="24" fill="url(#ledMirrorAura)" />
          {/* Repisa de tocador */}
          <rect
            x="8"
            y="16"
            width="124"
            height="14"
            rx="4"
            fill="#181924"
            stroke="#D9A05B"
            strokeWidth="1.6"
          />
          {/* Cristal reflectante iluminado */}
          <rect
            x="12"
            y="8"
            width="116"
            height="8"
            rx="3"
            fill="#F4F4F6"
            fillOpacity="0.92"
          />
          {/* Tira LED dorada */}
          <rect
            x="16"
            y="14"
            width="108"
            height="3"
            rx="1.5"
            fill="#F59E0B"
          />
        </svg>
      </div>
    );
  }

  // ===========================================================================
  // 4. SOFÁ DE ESPERA VIP (2 O 3 PLAZAS)
  // ===========================================================================
  if (type === 'sofa') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center select-none">
        <div
          style={{ transform: `rotate(${rotation}deg)` }}
          className="w-full h-[82%] flex items-center justify-center"
        >
          <svg
            viewBox="0 0 180 86"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Estructura envolvente del sofá */}
            <rect
              x="6"
              y="8"
              width="168"
              height="70"
              rx="16"
              fill="#14151D"
              stroke="#D9A05B"
              strokeOpacity="0.75"
              strokeWidth="2"
            />
            {/* Respaldo capitoneado */}
            <rect
              x="14"
              y="14"
              width="152"
              height="16"
              rx="7"
              fill="#1E202D"
              stroke="#D9A05B"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            {/* 3 Cojines VIP */}
            <rect
              x="22"
              y="33"
              width="42"
              height="36"
              rx="8"
              fill="#0E1017"
              stroke="#27272A"
              strokeWidth="1.4"
            />
            <rect
              x="69"
              y="33"
              width="42"
              height="36"
              rx="8"
              fill="#0E1017"
              stroke="#27272A"
              strokeWidth="1.4"
            />
            <rect
              x="116"
              y="33"
              width="42"
              height="36"
              rx="8"
              fill="#0E1017"
              stroke="#27272A"
              strokeWidth="1.4"
            />
            {/* Apoyabrazos */}
            <rect
              x="10"
              y="26"
              width="10"
              height="44"
              rx="5"
              fill="#D9A05B"
              fillOpacity="0.35"
            />
            <rect
              x="160"
              y="26"
              width="10"
              height="44"
              rx="5"
              fill="#D9A05B"
              fillOpacity="0.35"
            />
          </svg>
        </div>
        <span className="text-[9px] font-mono-tabular uppercase tracking-wider text-[#D9A05B] bg-[#090A0F]/90 px-1.5 py-0.5 rounded border border-[#D9A05B]/30 truncate max-w-full">
          {label}
        </span>
      </div>
    );
  }

  // ===========================================================================
  // 5. PLANTA DECORATIVA / MACETA MODERNA
  // ===========================================================================
  if (type === 'plant') {
    return (
      <div
        style={{ transform: `rotate(${rotation}deg)` }}
        className="w-full h-full flex items-center justify-center select-none"
        title={label}
      >
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full max-w-[54px] max-h-[54px] overflow-visible"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="24"
            fill="#0B0D13"
            stroke="#22C55E"
            strokeOpacity="0.6"
            strokeWidth="1.8"
          />
          <circle
            cx="32"
            cy="32"
            r="17"
            fill="#14181F"
            stroke="#D9A05B"
            strokeOpacity="0.4"
            strokeWidth="1.2"
          />
          {/* Follaje tropical cenital */}
          <ellipse
            cx="32"
            cy="32"
            rx="18"
            ry="6.5"
            fill="#22C55E"
            fillOpacity="0.45"
            transform="rotate(20 32 32)"
          />
          <ellipse
            cx="32"
            cy="32"
            rx="18"
            ry="6.5"
            fill="#22C55E"
            fillOpacity="0.55"
            transform="rotate(80 32 32)"
          />
          <ellipse
            cx="32"
            cy="32"
            rx="18"
            ry="6.5"
            fill="#10B981"
            fillOpacity="0.45"
            transform="rotate(140 32 32)"
          />
          <circle cx="32" cy="32" r="4.5" fill="#D9A05B" />
        </svg>
      </div>
    );
  }

  // ===========================================================================
  // 6. MOSTRADOR DE RECEPCIÓN / CAJA POS
  // ===========================================================================
  if (type === 'reception') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center select-none">
        <div
          style={{ transform: `rotate(${rotation}deg)` }}
          className="w-full h-[85%] flex items-center justify-center"
        >
          <svg
            viewBox="0 0 90 180"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Escritorio arquitectónico curvo */}
            <rect
              x="10"
              y="8"
              width="70"
              height="164"
              rx="16"
              fill="#14151D"
              stroke="#D9A05B"
              strokeWidth="2.2"
            />
            {/* Barra frontal de atención */}
            <rect
              x="18"
              y="20"
              width="18"
              height="140"
              rx="6"
              fill="#D9A05B"
              fillOpacity="0.24"
            />
            {/* Monitor Terminal POS */}
            <rect
              x="44"
              y="62"
              width="24"
              height="52"
              rx="5"
              fill="#090A0F"
              stroke="#22C55E"
              strokeWidth="1.8"
            />
            <circle cx="56" cy="88" r="4" fill="#22C55E" />
          </svg>
        </div>
        <span className="text-[9px] font-mono-tabular uppercase tracking-wider text-[#D9A05B] bg-[#090A0F]/90 px-1.5 py-0.5 rounded border border-[#D9A05B]/40 truncate max-w-full">
          {label}
        </span>
      </div>
    );
  }

  // ===========================================================================
  // 7. PANTALLA TV PUBLICITARIA EN VIVO (PROYECTA PATROCINADOR ACTIVO EN EL MAPA 2D)
  // ===========================================================================
  if (type === 'tv') {
    return (
      <div className="w-full h-full min-w-[124px] min-h-[54px] flex items-center justify-center select-none group">
        <div
          style={{ transform: `rotate(${rotation}deg)` }}
          className="relative w-full h-full rounded-xl bg-zinc-950 border-2 border-indigo-500/60 shadow-[0_0_15px_rgba(99,102,241,0.35)] group-hover:border-amber-400/80 group-hover:shadow-[0_0_22px_rgba(217,160,91,0.45)] overflow-hidden transition-all flex flex-col justify-between"
        >
          {activeAd ? (
            <>
              {activeAd.imageUrl ? (
                <img
                  src={activeAd.imageUrl}
                  alt={activeAd.sponsorName}
                  className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-zinc-950 to-amber-950/60" />
              )}

              {/* Gradiente oscuro de contraste */}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/55 to-zinc-950/20" />

              {/* Indicador superior derecho LIVE TV */}
              <div className="relative z-10 flex items-center justify-between px-1.5 pt-1">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950/80 border border-indigo-400/50 text-[7.5px] font-mono-tabular font-bold text-indigo-300 leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>TV</span>
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-400/90 text-zinc-950 text-[7px] font-mono-tabular font-extrabold uppercase leading-none">
                  AD
                </span>
              </div>

              {/* Franja inferior semitransparente con nombre y breve descripción */}
              <div className="relative z-10 w-full bg-zinc-950/85 backdrop-blur-[2px] border-t border-indigo-500/30 px-2 py-1 text-left">
                <div className="text-[9px] font-mono-tabular font-extrabold text-amber-400 truncate leading-tight">
                  {activeAd.sponsorName}
                </div>
                <div className="text-[8px] text-zinc-200 truncate leading-tight">
                  {activeAd.shortDescription ||
                    activeAd.headline ||
                    activeAd.offerText}
                </div>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center px-2 py-1 text-center bg-gradient-to-r from-zinc-950 via-indigo-950/40 to-zinc-950">
              <span className="text-[9px] font-mono-tabular font-extrabold text-indigo-300 tracking-wider truncate max-w-full">
                {t.tvSponsorSystem.defaultTvScreenText}
              </span>
              <span className="text-[7.5px] font-mono-tabular text-zinc-400 truncate max-w-full">
                {label}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // 8. POSTE DE BARBERÍA (BARBER POLE) & PUERTA DE ENTRADA
  // ===========================================================================
  if (type === 'entrance') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center select-none">
        <div
          style={{ transform: `rotate(${rotation}deg)` }}
          className="w-full h-[80%] flex items-center justify-center"
        >
          <svg
            viewBox="0 0 120 74"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Arco arquitectónico de abatimiento de puerta */}
            <path
              d="M 24 54 A 38 38 0 0 1 62 16 L 62 54 Z"
              fill="rgba(34,197,94,0.12)"
              stroke="#22C55E"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            {/* Hoja de puerta abierta */}
            <line
              x1="24"
              y1="54"
              x2="96"
              y2="54"
              stroke="#22C55E"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Barber Pole clásico tricolor (Rojo / Blanco / Azul + Cromo Dorado) */}
            <g transform="translate(88, 28)">
              <circle
                cx="0"
                cy="0"
                r="14"
                fill="#090A0F"
                stroke="#D9A05B"
                strokeWidth="2.2"
              />
              <path
                d="M-8 -5 L8 5"
                stroke="#EF4444"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M-9 2 L5 9"
                stroke="#F4F4F6"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M-5 -9 L9 -2"
                stroke="#3B82F6"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
        <span className="text-[9px] font-mono-tabular font-bold uppercase tracking-wider text-[#22C55E] bg-[#090A0F]/95 px-1.5 py-0.5 rounded border border-[#22C55E]/40 truncate max-w-full">
          💈 {label}
        </span>
      </div>
    );
  }

  // ===========================================================================
  // 9. BARRA DE CAFÉ / BEBIDAS DE CORTESÍA
  // ===========================================================================
  return (
    <div className="w-full h-full flex flex-col items-center justify-center select-none">
      <div
        style={{ transform: `rotate(${rotation}deg)` }}
        className="w-full h-[80%] flex items-center justify-center"
      >
        <svg
          viewBox="0 0 140 84"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
          aria-hidden="true"
        >
          {/* Barra de madera oscura y bronce */}
          <rect
            x="10"
            y="12"
            width="120"
            height="58"
            rx="12"
            fill="#171412"
            stroke="#D9A05B"
            strokeWidth="2"
          />
          {/* Cafetera Espresso Pro */}
          <rect
            x="22"
            y="22"
            width="42"
            height="34"
            rx="6"
            fill="#090A0F"
            stroke="#D9A05B"
            strokeWidth="1.5"
          />
          <circle cx="34" cy="39" r="5" fill="#D9A05B" />
          <circle cx="50" cy="39" r="5" fill="#F59E0B" />
          {/* Tazas de café / bebidas */}
          <circle
            cx="84"
            cy="38"
            r="8"
            fill="#090A0F"
            stroke="#F4F4F6"
            strokeWidth="1.5"
          />
          <circle cx="84" cy="38" r="4.5" fill="#92400E" />
          <circle
            cx="106"
            cy="38"
            r="8"
            fill="#090A0F"
            stroke="#F4F4F6"
            strokeWidth="1.5"
          />
          <circle cx="106" cy="38" r="4.5" fill="#92400E" />
        </svg>
      </div>
      <span className="text-[9px] font-mono-tabular uppercase tracking-wider text-amber-300 bg-[#090A0F]/90 px-1.5 py-0.5 rounded border border-amber-500/30 truncate max-w-full">
        ☕ {label}
      </span>
    </div>
  );
};
