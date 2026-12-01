/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mapa Arquitectónico 2D Futurista y Animado ("FuturisticFloorPlan").
 * - Escenario SVG top-down en "L": paredes perimetrales iluminadas, 4 espejos con
 *   luz ambiental cálida, mostrador de recepción a la derecha, zona lounge y plantas.
 * - Nodos compactos tipo HUD centrados con translate(-50%, -50%) sin solapamiento móvil,
 *   icono SVG de silla vista superior y anillo orbital animado según estado.
 * - Modo Editor Admin con Drag & Drop, líneas guía láser de alineación (±2%) y
 *   etiquetas de zonas personalizables movibles.
 */

import React, { useRef, useState } from 'react';
import { BellRing, Trash2, Move } from 'lucide-react';

export type FloorChairStatus = 'libre' | 'ocupado' | 'fuera';

export interface FloorChairItem {
  id: string;
  number: number;
  barberName: string;
  nickname: string;
  specialty: string;
  status: FloorChairStatus;
  x: number;
  y: number;
}

export interface FloorZoneLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  accent?: 'gold' | 'emerald' | 'slate';
}

export const INITIAL_L_PRESET_COORDS: Record<string, { x: number; y: number }> = {
  'chair-1': { x: 20, y: 34 },
  'chair-2': { x: 20, y: 68 },
  'chair-3': { x: 48, y: 24 },
  'chair-4': { x: 76, y: 24 },
  'chair-5': { x: 54, y: 62 },
};

export const INITIAL_FLOOR_ZONES: FloorZoneLabel[] = [
  { id: 'zone-vip', label: 'Zona VIP', x: 54, y: 78, accent: 'gold' },
  { id: 'zone-wash', label: 'Lavacabezas', x: 18, y: 88, accent: 'emerald' },
  { id: 'zone-coffee', label: 'Barra de Café', x: 84, y: 84, accent: 'slate' },
];

export const FLOOR_ZONES_STORAGE_KEY = 'rd_scranton_floor_zones_v1';

export function loadFloorZones(): FloorZoneLabel[] {
  try {
    const saved = localStorage.getItem(FLOOR_ZONES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return INITIAL_FLOOR_ZONES;
}

export function saveFloorZones(zones: FloorZoneLabel[]): void {
  try {
    localStorage.setItem(FLOOR_ZONES_STORAGE_KEY, JSON.stringify(zones));
    window.dispatchEvent(new Event('rd-floor-zones-updated'));
  } catch {}
}

export interface FuturisticFloorPlanProps {
  chairs: FloorChairItem[];
  zones?: FloorZoneLabel[];
  mode: 'client' | 'barber' | 'admin' | 'tv';
  selectedChairId?: string;
  activeBarberChairId?: string;
  watchedChairIds?: string[];
  pulsingChairStatus?: Record<
    string,
    { status: FloorChairStatus; pulseId: number }
  >;
  onSelectChair?: (chairId: string) => void;
  onToggleWatchChair?: (chairId: string) => void;
  onCycleChairStatus?: (chairId: string, nextStatus: FloorChairStatus) => void;
  onMoveChair?: (chairId: string, x: number, y: number) => void;
  onMoveZone?: (zoneId: string, x: number, y: number) => void;
  onDeleteZone?: (zoneId: string) => void;
  compact?: boolean;
}

const STATUS_STYLE: Record<
  FloorChairStatus,
  {
    color: string;
    label: string;
    ringBg: string;
    textClass: string;
    borderClass: string;
  }
> = {
  libre: {
    color: '#22C55E',
    label: 'Libre',
    ringBg: 'rgba(34, 197, 94, 0.14)',
    textClass: 'text-[#22C55E]',
    borderClass: 'border-[#22C55E]',
  },
  ocupado: {
    color: '#F59E0B',
    label: 'En Corte',
    ringBg: 'rgba(245, 158, 11, 0.14)',
    textClass: 'text-[#F59E0B]',
    borderClass: 'border-[#F59E0B]',
  },
  fuera: {
    color: '#EF4444',
    label: 'Descanso',
    ringBg: 'rgba(239, 68, 68, 0.12)',
    textClass: 'text-[#EF4444]',
    borderClass: 'border-[#EF4444]/80',
  },
};

/**
 * Icono SVG de silla de barbero vista desde arriba (Top-Down) con anillo orbital animado
 */
const TopDownChairHudSvg: React.FC<{
  status: FloorChairStatus;
  selected?: boolean;
  size?: number;
}> = ({ status, selected, size = 54 }) => {
  const st = STATUS_STYLE[status];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      {/* Fondo circular oscuro HUD */}
      <circle
        cx="32"
        cy="32"
        r="24"
        fill="#090A0F"
        stroke={selected ? '#D9A05B' : st.color}
        strokeWidth={selected ? 2.2 : 1.5}
      />

      {/* Anillo orbital animado según estado */}
      {status === 'libre' && (
        <circle
          cx="32"
          cy="32"
          r="29"
          stroke="#22C55E"
          strokeWidth="2"
          strokeOpacity="0.8"
          className="hud-ring-pulse"
        />
      )}
      {status === 'ocupado' && (
        <circle
          cx="32"
          cy="32"
          r="29"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeDasharray="10 6"
          strokeLinecap="round"
          className="hud-ring-spin"
        />
      )}
      {status === 'fuera' && (
        <circle
          cx="32"
          cy="32"
          r="28.5"
          stroke="#EF4444"
          strokeWidth="1.5"
          strokeOpacity="0.55"
          strokeDasharray="4 5"
        />
      )}

      {/* Silla de barbero vista superior (Top-Down) */}
      {/* Respaldo curvo */}
      <rect
        x="19"
        y="16"
        width="26"
        height="8"
        rx="4"
        fill={st.ringBg}
        stroke={st.color}
        strokeWidth="1.6"
      />
      {/* Cabecera */}
      <rect
        x="25"
        y="12"
        width="14"
        height="4.5"
        rx="2"
        fill="#D9A05B"
        fillOpacity="0.9"
      />
      {/* Asiento central */}
      <rect
        x="21"
        y="25"
        width="22"
        height="16"
        rx="5"
        fill="#14151D"
        stroke="#D9A05B"
        strokeWidth="1.4"
      />
      {/* Descansabrazos laterales */}
      <rect
        x="15.5"
        y="24"
        width="4"
        height="16"
        rx="2"
        fill="#D9A05B"
        fillOpacity="0.7"
      />
      <rect
        x="44.5"
        y="24"
        width="4"
        height="16"
        rx="2"
        fill="#D9A05B"
        fillOpacity="0.7"
      />
      {/* Reposapiés cromado */}
      <path
        d="M23 45 H41"
        stroke="#F4F4F6"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <path
        d="M28 41 V45 M36 41 V45"
        stroke="#A1A1AA"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const FuturisticFloorPlan: React.FC<FuturisticFloorPlanProps> = ({
  chairs,
  zones = INITIAL_FLOOR_ZONES,
  mode,
  selectedChairId,
  activeBarberChairId,
  watchedChairIds = [],
  pulsingChairStatus = {},
  onSelectChair,
  onToggleWatchChair,
  onCycleChairStatus,
  onMoveChair,
  onMoveZone,
  onDeleteZone,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingTarget, setDraggingTarget] = useState<{
    type: 'chair' | 'zone';
    id: string;
  } | null>(null);
  const [snapGuides, setSnapGuides] = useState<{
    x: number | null;
    y: number | null;
  }>({ x: null, y: null });

  const isAdminEditor = mode === 'admin';

  const handlePointerDownItem = (
    e: React.PointerEvent,
    type: 'chair' | 'zone',
    id: string
  ) => {
    if (!isAdminEditor) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingTarget({ type, id });
  };

  const handlePointerMoveCanvas = (e: React.PointerEvent) => {
    if (!isAdminEditor || !draggingTarget || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    let rawX = ((e.clientX - rect.left) / rect.width) * 100;
    let rawY = ((e.clientY - rect.top) / rect.height) * 100;

    rawX = Math.max(10, Math.min(90, rawX));
    rawY = Math.max(12, Math.min(90, rawY));

    // Líneas guía láser de alineación (±2%) contra otras sillas, zonas y ejes centrales
    const SNAP_THRESHOLD = 2;
    const referenceXs: number[] = [20, 50, 76];
    const referenceYs: number[] = [24, 50, 66];

    chairs.forEach((c) => {
      if (draggingTarget.type === 'chair' && c.id === draggingTarget.id) return;
      referenceXs.push(c.x);
      referenceYs.push(c.y);
    });
    zones.forEach((z) => {
      if (draggingTarget.type === 'zone' && z.id === draggingTarget.id) return;
      referenceXs.push(z.x);
      referenceYs.push(z.y);
    });

    let snappedX: number | null = null;
    let snappedY: number | null = null;

    for (const refX of referenceXs) {
      if (Math.abs(rawX - refX) <= SNAP_THRESHOLD) {
        rawX = refX;
        snappedX = refX;
        break;
      }
    }
    for (const refY of referenceYs) {
      if (Math.abs(rawY - refY) <= SNAP_THRESHOLD) {
        rawY = refY;
        snappedY = refY;
        break;
      }
    }

    setSnapGuides({ x: snappedX, y: snappedY });
    const finalX = Math.round(rawX);
    const finalY = Math.round(rawY);

    if (draggingTarget.type === 'chair' && onMoveChair) {
      onMoveChair(draggingTarget.id, finalX, finalY);
    } else if (draggingTarget.type === 'zone' && onMoveZone) {
      onMoveZone(draggingTarget.id, finalX, finalY);
    }
  };

  const handlePointerUpCanvas = () => {
    if (draggingTarget) {
      setDraggingTarget(null);
      setSnapGuides({ x: null, y: null });
    }
  };

  const nextStatusOf = (s: FloorChairStatus): FloorChairStatus =>
    s === 'libre' ? 'ocupado' : s === 'ocupado' ? 'fuera' : 'libre';

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMoveCanvas}
      onPointerUp={handlePointerUpCanvas}
      onPointerCancel={handlePointerUpCanvas}
      className={`barber-floor-canvas relative rounded-2xl bg-[#090A0F] border ${
        isAdminEditor
          ? 'border-2 border-dashed border-[#D9A05B]/60'
          : 'border-[#26262E]'
      } ${compact ? 'min-h-[320px] max-h-[430px]' : ''}`}
    >
      {/* Escenario Arquitectónico 2D en "L" (Vista Superior / Top-Down SVG) */}
      <svg
        viewBox="0 0 1000 620"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
        aria-hidden="true"
      >
        <defs>
          {/* Patrón de losa arquitectónica oscura */}
          <pattern
            id="lbrdFloorGrid"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="rgba(217,160,91,0.06)"
              strokeWidth="1"
            />
          </pattern>

          {/* Luz ambiental cálida proyectada por los 4 espejos */}
          <radialGradient id="mirrorWarmGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D9A05B" stopOpacity="0.34" />
            <stop offset="60%" stopColor="#D9A05B" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#D9A05B" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="wallEdgeGlow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D9A05B" stopOpacity="0.7" />
            <stop offset="50%" stopColor="#F4F4F6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#D9A05B" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Suelo base + retícula */}
        <rect width="1000" height="620" fill="#090A0F" />
        <rect width="1000" height="620" fill="url(#lbrdFloorGrid)" />

        {/* Paredes perimetrales iluminadas formando planta arquitectónica en "L" */}
        <path
          d="M 42 36 H 954 V 440 H 710 V 584 H 42 Z"
          fill="#14151D"
          fillOpacity="0.52"
          stroke="url(#wallEdgeGlow)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Marco exterior de acento perimetral */}
        <path
          d="M 52 46 H 944 V 430 H 700 V 574 H 52 Z"
          fill="none"
          stroke="rgba(217,160,91,0.16)"
          strokeWidth="1.5"
        />

        {/* 4 ESPEJOS ILUMINADOS CON LUZ AMBIENTAL CÁLIDA (2 en muro izquierdo + 2 en muro superior) */}
        {/* Espejo 1 (Izquierda superior — Silla #01) */}
        <ellipse cx="98" cy="210" rx="85" ry="62" fill="url(#mirrorWarmGlow)" />
        <rect x="44" y="160" width="9" height="100" rx="4" fill="#F4F4F6" fillOpacity="0.88" />
        <rect x="53" y="164" width="4" height="92" rx="2" fill="#D9A05B" />

        {/* Espejo 2 (Izquierda inferior — Silla #02) */}
        <ellipse cx="98" cy="422" rx="85" ry="62" fill="url(#mirrorWarmGlow)" />
        <rect x="44" y="372" width="9" height="100" rx="4" fill="#F4F4F6" fillOpacity="0.88" />
        <rect x="53" y="376" width="4" height="92" rx="2" fill="#D9A05B" />

        {/* Espejo 3 (Muro superior centro — Silla #03) */}
        <ellipse cx="480" cy="96" rx="84" ry="56" fill="url(#mirrorWarmGlow)" />
        <rect x="422" y="38" width="116" height="9" rx="4" fill="#F4F4F6" fillOpacity="0.88" />
        <rect x="428" y="47" width="104" height="4" rx="2" fill="#D9A05B" />

        {/* Espejo 4 (Muro superior derecha — Silla #04) */}
        <ellipse cx="760" cy="96" rx="84" ry="56" fill="url(#mirrorWarmGlow)" />
        <rect x="702" y="38" width="116" height="9" rx="4" fill="#F4F4F6" fillOpacity="0.88" />
        <rect x="708" y="47" width="104" height="4" rx="2" fill="#D9A05B" />

        {/* MOSTRADOR DE RECEPCIÓN A LA DERECHA */}
        <g transform="translate(868, 175)">
          <rect
            x="0"
            y="0"
            width="64"
            height="176"
            rx="14"
            fill="#14151D"
            stroke="#D9A05B"
            strokeWidth="2"
          />
          <rect
            x="10"
            y="18"
            width="14"
            height="140"
            rx="5"
            fill="#D9A05B"
            fillOpacity="0.22"
          />
          {/* Terminal POS / Monitor top-down */}
          <rect x="30" y="64" width="22" height="44" rx="4" fill="#090A0F" stroke="#22C55E" strokeWidth="1.4" />
          <text
            x="32"
            y="196"
            textAnchor="middle"
            fill="#D9A05B"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="2"
          >
            RECEPCIÓN
          </text>
        </g>

        {/* ZONA LOUNGE (SOFÁ EN ESQUINA INFERIOR DERECHA + MESA DE CENTRO) */}
        <g transform="translate(722, 464)">
          <rect
            x="0"
            y="0"
            width="224"
            height="112"
            rx="18"
            fill="#14151D"
            fillOpacity="0.72"
            stroke="rgba(217,160,91,0.32)"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          {/* Sofá top-down */}
          <rect x="18" y="20" width="118" height="32" rx="10" fill="#1C1D27" stroke="#D9A05B" strokeOpacity="0.65" strokeWidth="1.5" />
          <rect x="26" y="26" width="30" height="20" rx="5" fill="#090A0F" />
          <rect x="62" y="26" width="30" height="20" rx="5" fill="#090A0F" />
          <rect x="98" y="26" width="30" height="20" rx="5" fill="#090A0F" />
          {/* Mesa lounge */}
          <rect x="38" y="66" width="76" height="24" rx="8" fill="#090A0F" stroke="#26262E" strokeWidth="1.5" />
          <text
            x="176"
            y="58"
            textAnchor="middle"
            fill="#A1A1AA"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="1.8"
          >
            LOUNGE
          </text>
        </g>

        {/* PLANTAS DECORATIVAS (VISTA SUPERIOR) */}
        {[
          { cx: 88, cy: 78 },
          { cx: 912, cy: 82 },
          { cx: 660, cy: 536 },
        ].map((plant, idx) => (
          <g key={idx} transform={`translate(${plant.cx}, ${plant.cy})`}>
            <circle r="19" fill="#090A0F" stroke="#22C55E" strokeOpacity="0.5" strokeWidth="1.4" />
            <ellipse rx="13" ry="5" fill="#22C55E" fillOpacity="0.4" transform="rotate(20)" />
            <ellipse rx="13" ry="5" fill="#22C55E" fillOpacity="0.45" transform="rotate(80)" />
            <ellipse rx="13" ry="5" fill="#22C55E" fillOpacity="0.35" transform="rotate(140)" />
            <circle r="4" fill="#D9A05B" fillOpacity="0.85" />
          </g>
        ))}

        {/* Etiqueta arquitectónica de entrada */}
        <g transform="translate(888, 396)">
          <line x1="0" y1="0" x2="54" y2="0" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" />
          <text
            x="27"
            y="18"
            textAnchor="middle"
            fill="#22C55E"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            ENTRADA
          </text>
        </g>

        {/* LÍNEAS GUÍA LÁSER DE ALINEACIÓN (±2%) EN MODO EDITOR ADMIN */}
        {isAdminEditor && snapGuides.x !== null && (
          <line
            x1={(snapGuides.x / 100) * 1000}
            y1="0"
            x2={(snapGuides.x / 100) * 1000}
            y2="620"
            stroke="#D9A05B"
            strokeWidth="2"
            strokeDasharray="8 5"
          />
        )}
        {isAdminEditor && snapGuides.y !== null && (
          <line
            x1="0"
            y1={(snapGuides.y / 100) * 620}
            x2="1000"
            y2={(snapGuides.y / 100) * 620}
            stroke="#D9A05B"
            strokeWidth="2"
            strokeDasharray="8 5"
          />
        )}
      </svg>

      {/* ZONAS PERSONALIZABLES MOVIBLES (Zona VIP, Lavacabezas, Barra de Café, etc.) */}
      {zones.map((zone) => {
        const accentBorder =
          zone.accent === 'emerald'
            ? 'border-[#22C55E]/45 text-[#22C55E]'
            : zone.accent === 'slate'
            ? 'border-[#A1A1AA]/40 text-[#E4E4E7]'
            : 'border-[#D9A05B]/45 text-[#D9A05B]';

        return (
          <div
            key={zone.id}
            onPointerDown={(e) => handlePointerDownItem(e, 'zone', zone.id)}
            style={{
              left: `${zone.x}%`,
              top: `${zone.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute z-10 px-2.5 py-1 rounded-lg bg-[#090A0F]/85 backdrop-blur-xs border ${accentBorder} text-[10px] font-mono-tabular font-semibold tracking-wide whitespace-nowrap flex items-center gap-1.5 shadow-md ${
              isAdminEditor
                ? 'cursor-grab active:cursor-grabbing ring-1 ring-[#D9A05B]/30'
                : 'pointer-events-none'
            }`}
          >
            {isAdminEditor && <Move className="w-2.5 h-2.5 opacity-70" />}
            <span>{zone.label}</span>
            {isAdminEditor && onDeleteZone && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteZone(zone.id);
                }}
                aria-label={`Eliminar zona ${zone.label}`}
                className="ml-0.5 text-[#EF4444] hover:text-red-300 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        );
      })}

      {/* NODOS COMPACTOS TIPO HUD POR CADA ESTACIÓN / SILLA DE BARBERO */}
      {chairs.map((chair) => {
        const st = STATUS_STYLE[chair.status];
        const isSelected = selectedChairId === chair.id;
        const isBarberMine = activeBarberChairId === chair.id;
        const isWatched = watchedChairIds.includes(chair.id);
        const pulseInfo = pulsingChairStatus[chair.id];

        const handleNodeClick = () => {
          if (mode === 'client' && onSelectChair) {
            onSelectChair(chair.id);
          } else if (mode === 'barber' && onCycleChairStatus) {
            onCycleChairStatus(chair.id, nextStatusOf(chair.status));
          }
        };

        return (
          <div
            key={`${chair.id}-${pulseInfo ? pulseInfo.pulseId : 'idle'}`}
            onPointerDown={(e) => handlePointerDownItem(e, 'chair', chair.id)}
            onClick={handleNodeClick}
            style={{
              left: `${chair.x}%`,
              top: `${chair.y}%`,
              width: 'auto',
            }}
            title={
              isAdminEditor
                ? `Arrastra Silla #0${chair.number} (${chair.x}%, ${chair.y}%)`
                : `Silla #0${chair.number} · ${chair.barberName} (${st.label})`
            }
            className={`barber-chair-node barber-chair-node--status-${chair.status} ${
              pulseInfo ? 'barber-chair-node--status-pop' : ''
            } z-20 flex flex-col items-center gap-1 rounded-2xl p-1.5 select-none ${
              isAdminEditor
                ? 'cursor-grab active:cursor-grabbing'
                : mode === 'tv'
                ? 'pointer-events-none'
                : 'cursor-pointer'
            } ${
              isSelected || isBarberMine
                ? 'bg-[#14151D]/90 ring-2 ring-[#D9A05B] shadow-[0_0_24px_rgba(217,160,91,0.32)]'
                : 'hover:bg-[#14151D]/70'
            }`}
          >
            {/* HUD Silla Top-Down + Anillo Orbital */}
            <div className="relative flex items-center justify-center">
              <TopDownChairHudSvg
                status={chair.status}
                selected={isSelected || isBarberMine}
                size={compact ? 48 : 54}
              />
              <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-md bg-[#090A0F] border border-[#D9A05B]/70 font-mono-tabular text-[9px] font-bold text-[#F4F4F6]">
                #0{chair.number}
              </span>
            </div>

            {/* Píldora limpia y compacta: Nombre corto + Estado */}
            <div className="px-2 py-0.5 rounded-lg bg-[#090A0F]/92 border border-[#26262E] text-center max-w-[104px] sm:max-w-[126px] shadow-lg">
              <div className="text-[10px] sm:text-[11px] font-bold text-[#F4F4F6] truncate leading-tight">
                {chair.nickname}
              </div>
              <div
                className={`text-[9px] font-mono-tabular font-semibold leading-tight ${st.textClass}`}
              >
                {isAdminEditor ? `${chair.x}%,${chair.y}%` : st.label}
              </div>
            </div>

            {/* Botón rápido de estado en Admin Editor */}
            {isAdminEditor && onCycleChairStatus && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onCycleChairStatus(chair.id, nextStatusOf(chair.status));
                }}
                className={`px-2 py-0.5 rounded-md bg-[#14151D] border ${st.borderClass} text-[9px] font-mono-tabular font-bold ${st.textClass} cursor-pointer`}
              >
                {st.label} ↻
              </button>
            )}

            {/* Botón Push discreto si la silla está ocupada en vista cliente */}
            {mode === 'client' &&
              chair.status === 'ocupado' &&
              onToggleWatchChair && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleWatchChair(chair.id);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[9px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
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
      })}
    </div>
  );
};
