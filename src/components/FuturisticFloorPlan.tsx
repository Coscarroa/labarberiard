/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Puente y exportaciones del Mapa Arquitectónico 2D Futurista ("FuturisticFloorPlan")
 * conectado directamente con el motor CAD 2D "ArchitecturalFloorEditor"
 * (Sistema Porcentual Universal 0%-100%, Catálogo de 9 elementos arrastrables,
 * Guías Láser ±2%, Redimensionamiento, Rotación y Tarjeta Hover en vivo).
 */

import React from 'react';
import { ArchitecturalFloorEditor } from './ArchitecturalFloorEditor';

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
  'chair-2': { x: 20, y: 66 },
  'chair-3': { x: 46, y: 24 },
  'chair-4': { x: 72, y: 24 },
  'chair-5': { x: 52, y: 60 },
};

export const INITIAL_FLOOR_ZONES: FloorZoneLabel[] = [
  { id: 'zone-vip', label: 'Zona VIP', x: 53, y: 87, accent: 'gold' },
  { id: 'zone-wash', label: 'Lavacabezas', x: 20, y: 88, accent: 'emerald' },
  { id: 'zone-coffee', label: 'Barra de Café', x: 82, y: 86, accent: 'slate' },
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
  appointmentsCountByChair?: Record<string, number>;
  allowToggleEditInClientMode?: boolean;
  onSelectChair?: (chairId: string) => void;
  onToggleWatchChair?: (chairId: string) => void;
  onCycleChairStatus?: (chairId: string, nextStatus: FloorChairStatus) => void;
  onMoveChair?: (chairId: string, x: number, y: number) => void;
  onMoveZone?: (zoneId: string, x: number, y: number) => void;
  onDeleteZone?: (zoneId: string) => void;
  onAddChairFromEditor?: (newChair: FloorChairItem) => void;
  onDeleteChairFromEditor?: (chairId: string) => void;
  onResetFloorPlan?: () => void;
  compact?: boolean;
}

export const FuturisticFloorPlan: React.FC<FuturisticFloorPlanProps> = (
  props
) => {
  return <ArchitecturalFloorEditor {...props} />;
};
