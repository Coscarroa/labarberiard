/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tipos, presets por pulgadas (40" a 75") y utilidades de persistencia para el
 * Módulo de Calibración y Diseño del Modo Pantalla TV (Digital Signage).
 */

export type TvScreenSize = 40 | 50 | 55 | 65 | 75;

export type TvOrientation = 'landscape_16_9' | 'portrait_9_16';

export type TvWidgetId =
  | 'header_clock'
  | 'music_player'
  | 'floor_map'
  | 'in_chair'
  | 'walkin_queue'
  | 'qr_checkin';

export type TvWidgetWidthPreset = '1/3' | '1/2' | '2/3' | 'full';

export interface TvWidgetConfig {
  id: TvWidgetId;
  label: string;
  shortLabel: string;
  visible: boolean;
  /** Coordenadas porcentuales sobre el lienzo de la TV (0 a 100) */
  x: number;
  y: number;
  width: number;
  height: number;
  widthPreset: TvWidgetWidthPreset;
  zIndex: number;
}

export interface TvLayoutConfig {
  id: string;
  name: string;
  screenSize: TvScreenSize;
  /** Factor de escala UI (0.80 a 1.30) */
  uiScale: number;
  /** Margen de seguridad Overscan en píxeles (0 a 32) */
  overscanPx: number;
  orientation: TvOrientation;
  widgets: TvWidgetConfig[];
  updatedAtIso: string;
}

export interface TvLayoutHistoryEntry {
  id: string;
  name: string;
  createdAtIso: string;
  createdAtLabel: string;
  config: TvLayoutConfig;
}

export interface TvScreenSizePreset {
  size: TvScreenSize;
  label: string;
  subtitle: string;
  recommendedScale: number;
  recommendedOverscanPx: number;
  columnsHint: string;
}

export const TV_ACTIVE_CONFIG_STORAGE_KEY = 'barber_tv_active_config';
export const TV_LAYOUT_HISTORY_STORAGE_KEY = 'barber_tv_layout_history';
export const TV_CONFIG_SYNC_EVENT = 'rd-tv-layout-config-updated';

export const TV_SCREEN_SIZE_PRESETS: TvScreenSizePreset[] = [
  {
    size: 40,
    label: '40" Pulgadas',
    subtitle: 'Compacto · Lectura clara a distancia media',
    recommendedScale: 1.15,
    recommendedOverscanPx: 14,
    columnsHint: '2 columnas condensadas',
  },
  {
    size: 50,
    label: '50" Pulgadas',
    subtitle: 'Estándar · Escala equilibrada panorámica',
    recommendedScale: 1.05,
    recommendedOverscanPx: 16,
    columnsHint: '2 columnas estándar',
  },
  {
    size: 55,
    label: '55" Pulgadas',
    subtitle: 'Óptimo Salón · Máximo detalle Mapa 2D + Fila',
    recommendedScale: 1.0,
    recommendedOverscanPx: 16,
    columnsHint: '2 columnas balanceadas',
  },
  {
    size: 65,
    label: '65" Pulgadas',
    subtitle: 'Gran Formato · Mayor densidad visible',
    recommendedScale: 0.95,
    recommendedOverscanPx: 20,
    columnsHint: '2 columnas ensanchadas',
  },
  {
    size: 75,
    label: '75" Pulgadas',
    subtitle: 'Muro / Sala Amplia · Panorámica 3 columnas',
    recommendedScale: 0.9,
    recommendedOverscanPx: 24,
    columnsHint: '3 columnas panorámicas',
  },
];

export const TV_WIDTH_PRESET_MAP: Record<TvWidgetWidthPreset, number> = {
  '1/3': 32,
  '1/2': 49,
  '2/3': 65,
  full: 98,
};

export function inferWidthPreset(widthPct: number): TvWidgetWidthPreset {
  if (widthPct >= 82) return 'full';
  if (widthPct >= 58) return '2/3';
  if (widthPct >= 41) return '1/2';
  return '1/3';
}

/**
 * Construye una distribución limpia y sin solapamientos para los 6 widgets
 * según orientación (16:9 vs 9:16) y tamaño de televisor (incluyendo 3 columnas para 75").
 */
export function createPresetWidgets(
  orientation: TvOrientation,
  screenSize: TvScreenSize
): TvWidgetConfig[] {
  if (orientation === 'portrait_9_16') {
    return [
      {
        id: 'header_clock',
        label: 'Reloj Digital & Encabezado Barbería',
        shortLabel: 'Reloj & Marca',
        visible: true,
        x: 1,
        y: 1,
        width: 98,
        height: 11,
        widthPreset: 'full',
        zIndex: 20,
      },
      {
        id: 'music_player',
        label: 'Reproductor de Música Minimalista',
        shortLabel: 'Audio Sala',
        visible: true,
        x: 1,
        y: 13,
        width: 98,
        height: 9,
        widthPreset: 'full',
        zIndex: 30,
      },
      {
        id: 'floor_map',
        label: 'Mapa 2D Futurista en Vivo',
        shortLabel: 'Mapa 2D',
        visible: true,
        x: 1,
        y: 23,
        width: 98,
        height: 25,
        widthPreset: 'full',
        zIndex: 10,
      },
      {
        id: 'in_chair',
        label: 'Bloque "En Silla Ahora"',
        shortLabel: 'En Silla',
        visible: true,
        x: 1,
        y: 49,
        width: 98,
        height: 17,
        widthPreset: 'full',
        zIndex: 10,
      },
      {
        id: 'walkin_queue',
        label: 'Bloque "Próximos en Fila"',
        shortLabel: 'Próximos',
        visible: true,
        x: 1,
        y: 67,
        width: 98,
        height: 19,
        widthPreset: 'full',
        zIndex: 10,
      },
      {
        id: 'qr_checkin',
        label: 'Código QR Registro Rápido',
        shortLabel: 'QR Fila',
        visible: true,
        x: 1,
        y: 87,
        width: 98,
        height: 12,
        widthPreset: 'full',
        zIndex: 12,
      },
    ];
  }

  // Modo panorámico 3 columnas para televisores de gran formato (75")
  if (screenSize === 75) {
    return [
      {
        id: 'header_clock',
        label: 'Reloj Digital & Encabezado Barbería',
        shortLabel: 'Reloj & Marca',
        visible: true,
        x: 1,
        y: 1,
        width: 65,
        height: 14,
        widthPreset: '2/3',
        zIndex: 20,
      },
      {
        id: 'music_player',
        label: 'Reproductor de Música Minimalista',
        shortLabel: 'Audio Sala',
        visible: true,
        x: 67,
        y: 1,
        width: 32,
        height: 14,
        widthPreset: '1/3',
        zIndex: 30,
      },
      {
        id: 'floor_map',
        label: 'Mapa 2D Futurista en Vivo',
        shortLabel: 'Mapa 2D',
        visible: true,
        x: 1,
        y: 17,
        width: 34,
        height: 81,
        widthPreset: '1/3',
        zIndex: 10,
      },
      {
        id: 'in_chair',
        label: 'Bloque "En Silla Ahora"',
        shortLabel: 'En Silla',
        visible: true,
        x: 36,
        y: 17,
        width: 30,
        height: 81,
        widthPreset: '1/3',
        zIndex: 10,
      },
      {
        id: 'walkin_queue',
        label: 'Bloque "Próximos en Fila"',
        shortLabel: 'Próximos',
        visible: true,
        x: 67,
        y: 17,
        width: 32,
        height: 55,
        widthPreset: '1/3',
        zIndex: 10,
      },
      {
        id: 'qr_checkin',
        label: 'Código QR Registro Rápido',
        shortLabel: 'QR Fila',
        visible: true,
        x: 67,
        y: 74,
        width: 32,
        height: 24,
        widthPreset: '1/3',
        zIndex: 12,
      },
    ];
  }

  // Distribución horizontal 16:9 estándar / salón (40", 50", 55", 65")
  return [
    {
      id: 'header_clock',
      label: 'Reloj Digital & Encabezado Barbería',
      shortLabel: 'Reloj & Marca',
      visible: true,
      x: 1,
      y: 1,
      width: 65,
      height: 15,
      widthPreset: '2/3',
      zIndex: 20,
    },
    {
      id: 'music_player',
      label: 'Reproductor de Música Minimalista',
      shortLabel: 'Audio Sala',
      visible: true,
      x: 67,
      y: 1,
      width: 32,
      height: 15,
      widthPreset: '1/3',
      zIndex: 30,
    },
    {
      id: 'floor_map',
      label: 'Mapa 2D Futurista en Vivo',
      shortLabel: 'Mapa 2D',
      visible: true,
      x: 1,
      y: 18,
      width: 49,
      height: 45,
      widthPreset: '1/2',
      zIndex: 10,
    },
    {
      id: 'in_chair',
      label: 'Bloque "En Silla Ahora"',
      shortLabel: 'En Silla',
      visible: true,
      x: 1,
      y: 65,
      width: 49,
      height: 33,
      widthPreset: '1/2',
      zIndex: 10,
    },
    {
      id: 'walkin_queue',
      label: 'Bloque "Próximos en Fila"',
      shortLabel: 'Próximos',
      visible: true,
      x: 51,
      y: 18,
      width: 48,
      height: 55,
      widthPreset: '1/2',
      zIndex: 10,
    },
    {
      id: 'qr_checkin',
      label: 'Código QR Registro Rápido',
      shortLabel: 'QR Fila',
      visible: true,
      x: 51,
      y: 75,
      width: 48,
      height: 23,
      widthPreset: '1/2',
      zIndex: 12,
    },
  ];
}

export function createDefaultTvConfig(
  screenSize: TvScreenSize = 55,
  orientation: TvOrientation = 'landscape_16_9',
  name = 'TV Principal 55" Sala de Espera',
  id = 'tv-cfg-default-55'
): TvLayoutConfig {
  const preset =
    TV_SCREEN_SIZE_PRESETS.find((p) => p.size === screenSize) ||
    TV_SCREEN_SIZE_PRESETS[2];
  return {
    id,
    name,
    screenSize,
    uiScale: preset.recommendedScale,
    overscanPx: preset.recommendedOverscanPx,
    orientation,
    widgets: createPresetWidgets(orientation, screenSize),
    updatedAtIso: new Date().toISOString(),
  };
}

export function createInitialTvHistory(): TvLayoutHistoryEntry[] {
  const cfg55 = createDefaultTvConfig(
    55,
    'landscape_16_9',
    'TV Principal 55" Sala de Espera',
    'tv-hist-55-main'
  );
  const cfg75 = createDefaultTvConfig(
    75,
    'landscape_16_9',
    'Muro Panorámico 75" (Modo 3 Columnas)',
    'tv-hist-75-wall'
  );
  const cfg40Vertical = createDefaultTvConfig(
    40,
    'portrait_9_16',
    'TV Vertical Entrada 40" (Tótem)',
    'tv-hist-40-totem'
  );

  return [
    {
      id: cfg55.id,
      name: cfg55.name,
      createdAtIso: '2026-11-28T10:00:00.000Z',
      createdAtLabel: '28 Nov 2026 · 10:00 AM',
      config: cfg55,
    },
    {
      id: cfg75.id,
      name: cfg75.name,
      createdAtIso: '2026-11-29T14:30:00.000Z',
      createdAtLabel: '29 Nov 2026 · 02:30 PM',
      config: cfg75,
    },
    {
      id: cfg40Vertical.id,
      name: cfg40Vertical.name,
      createdAtIso: '2026-11-30T09:15:00.000Z',
      createdAtLabel: '30 Nov 2026 · 09:15 AM',
      config: cfg40Vertical,
    },
  ];
}

export function loadActiveTvConfig(): TvLayoutConfig {
  try {
    const raw = localStorage.getItem(TV_ACTIVE_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TvLayoutConfig;
      if (
        parsed &&
        typeof parsed.screenSize === 'number' &&
        Array.isArray(parsed.widgets) &&
        parsed.widgets.length === 6
      ) {
        return parsed;
      }
    }
  } catch {}
  return createDefaultTvConfig(55, 'landscape_16_9', 'TV Principal 55" Sala de Espera', 'tv-hist-55-main');
}

export function saveActiveTvConfig(config: TvLayoutConfig): void {
  try {
    localStorage.setItem(TV_ACTIVE_CONFIG_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new Event(TV_CONFIG_SYNC_EVENT));
  } catch {}
}

export function loadTvLayoutHistory(): TvLayoutHistoryEntry[] {
  try {
    const raw = localStorage.getItem(TV_LAYOUT_HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TvLayoutHistoryEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return createInitialTvHistory();
}

export function saveTvLayoutHistory(history: TvLayoutHistoryEntry[]): void {
  try {
    localStorage.setItem(TV_LAYOUT_HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {}
}
