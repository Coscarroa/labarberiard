/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tipos, presets por pulgadas (40" a 75") y utilidades de persistencia para el
 * Módulo de Calibración y Diseño del Modo Pantalla TV (Digital Signage).
 * Incluye los 7 widgets configurables (incorporando 'sponsor_tv_widget': Patrocinador Local TV).
 */

export type TvScreenSize = 40 | 50 | 55 | 65 | 75;

export type TvOrientation = 'landscape_16_9' | 'portrait_9_16';

export type TvWidgetId =
  | 'header_clock'
  | 'music_player'
  | 'floor_map'
  | 'in_chair'
  | 'walkin_queue'
  | 'qr_checkin'
  | 'sponsor_tv_widget'
  | 'now_playing_tv'
  | 'watch_party_tv';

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

export function createDefaultSponsorTvWidget(
  orientation: TvOrientation,
  screenSize: TvScreenSize
): TvWidgetConfig {
  if (orientation === 'portrait_9_16') {
    return {
      id: 'sponsor_tv_widget',
      label: 'Patrocinador Local TV (Publicidad)',
      shortLabel: 'Patrocinador TV',
      visible: true,
      x: 1,
      y: 76,
      width: 98,
      height: 11,
      widthPreset: 'full',
      zIndex: 15,
    };
  }
  if (screenSize === 75) {
    return {
      id: 'sponsor_tv_widget',
      label: 'Patrocinador Local TV (Publicidad)',
      shortLabel: 'Patrocinador TV',
      visible: true,
      x: 67,
      y: 55,
      width: 32,
      height: 20,
      widthPreset: '1/3',
      zIndex: 15,
    };
  }
  return {
    id: 'sponsor_tv_widget',
    label: 'Patrocinador Local TV (Publicidad)',
    shortLabel: 'Patrocinador TV',
    visible: true,
    x: 51,
    y: 58,
    width: 48,
    height: 17,
    widthPreset: '1/2',
    zIndex: 15,
  };
}

export function createDefaultNowPlayingTvWidget(
  orientation: TvOrientation,
  screenSize: TvScreenSize
): TvWidgetConfig {
  if (orientation === 'portrait_9_16') {
    return {
      id: 'now_playing_tv',
      label: 'La Rockola VIP (Sonando Ahora & Pedida por)',
      shortLabel: 'La Rockola VIP',
      visible: true,
      x: 1,
      y: 66,
      width: 98,
      height: 10,
      widthPreset: 'full',
      zIndex: 16,
    };
  }
  if (screenSize === 75) {
    return {
      id: 'now_playing_tv',
      label: 'La Rockola VIP (Sonando Ahora & Pedida por)',
      shortLabel: 'La Rockola VIP',
      visible: true,
      x: 36,
      y: 77,
      width: 30,
      height: 21,
      widthPreset: '1/3',
      zIndex: 16,
    };
  }
  return {
    id: 'now_playing_tv',
    label: 'La Rockola VIP (Sonando Ahora & Pedida por)',
    shortLabel: 'La Rockola VIP',
    visible: true,
    x: 1,
    y: 81,
    width: 49,
    height: 17,
    widthPreset: '1/2',
    zIndex: 16,
  };
}

export function createDefaultWatchPartyTvWidget(
  orientation: TvOrientation,
  screenSize: TvScreenSize
): TvWidgetConfig {
  if (orientation === 'portrait_9_16') {
    return {
      id: 'watch_party_tv',
      label: 'Watch Party & Quiniela Deportiva TV (#9)',
      shortLabel: 'Watch Party TV',
      visible: true,
      x: 1,
      y: 77,
      width: 98,
      height: 10,
      widthPreset: 'full',
      zIndex: 17,
    };
  }
  if (screenSize === 75) {
    return {
      id: 'watch_party_tv',
      label: 'Watch Party & Quiniela Deportiva TV (#9)',
      shortLabel: 'Watch Party TV',
      visible: true,
      x: 36,
      y: 55,
      width: 30,
      height: 20,
      widthPreset: '1/3',
      zIndex: 17,
    };
  }
  return {
    id: 'watch_party_tv',
    label: 'Watch Party & Quiniela Deportiva TV (#9)',
    shortLabel: 'Watch Party TV',
    visible: true,
    x: 51,
    y: 39,
    width: 48,
    height: 18,
    widthPreset: '1/2',
    zIndex: 17,
  };
}

/**
 * Construye una distribución limpia y sin solapamientos para los 8 widgets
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
        height: 10,
        widthPreset: 'full',
        zIndex: 20,
      },
      {
        id: 'music_player',
        label: 'Reproductor de Música Minimalista',
        shortLabel: 'Audio Sala',
        visible: true,
        x: 1,
        y: 12,
        width: 98,
        height: 8,
        widthPreset: 'full',
        zIndex: 30,
      },
      {
        id: 'floor_map',
        label: 'Mapa 2D Futurista en Vivo',
        shortLabel: 'Mapa 2D',
        visible: true,
        x: 1,
        y: 21,
        width: 98,
        height: 19,
        widthPreset: 'full',
        zIndex: 10,
      },
      {
        id: 'in_chair',
        label: 'Bloque "En Silla Ahora"',
        shortLabel: 'En Silla',
        visible: true,
        x: 1,
        y: 41,
        width: 98,
        height: 12,
        widthPreset: 'full',
        zIndex: 10,
      },
      {
        id: 'walkin_queue',
        label: 'Bloque "Próximos en Fila"',
        shortLabel: 'Próximos',
        visible: true,
        x: 1,
        y: 54,
        width: 98,
        height: 11,
        widthPreset: 'full',
        zIndex: 10,
      },
      createDefaultNowPlayingTvWidget('portrait_9_16', screenSize),
      createDefaultWatchPartyTvWidget('portrait_9_16', screenSize),
      createDefaultSponsorTvWidget('portrait_9_16', screenSize),
      {
        id: 'qr_checkin',
        label: 'Código QR Registro Rápido',
        shortLabel: 'QR Fila',
        visible: true,
        x: 1,
        y: 88,
        width: 98,
        height: 11,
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
        height: 58,
        widthPreset: '1/3',
        zIndex: 10,
      },
      createDefaultNowPlayingTvWidget('landscape_16_9', 75),
      createDefaultWatchPartyTvWidget('landscape_16_9', 75),
      {
        id: 'walkin_queue',
        label: 'Bloque "Próximos en Fila"',
        shortLabel: 'Próximos',
        visible: true,
        x: 67,
        y: 17,
        width: 32,
        height: 36,
        widthPreset: '1/3',
        zIndex: 10,
      },
      createDefaultSponsorTvWidget('landscape_16_9', 75),
      {
        id: 'qr_checkin',
        label: 'Código QR Registro Rápido',
        shortLabel: 'QR Fila',
        visible: true,
        x: 67,
        y: 77,
        width: 32,
        height: 21,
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
      height: 38,
      widthPreset: '1/2',
      zIndex: 10,
    },
    {
      id: 'in_chair',
      label: 'Bloque "En Silla Ahora"',
      shortLabel: 'En Silla',
      visible: true,
      x: 1,
      y: 58,
      width: 49,
      height: 21,
      widthPreset: '1/2',
      zIndex: 10,
    },
    createDefaultNowPlayingTvWidget('landscape_16_9', screenSize),
      {
        id: 'walkin_queue',
        label: 'Bloque "Próximos en Fila"',
        shortLabel: 'Próximos',
        visible: true,
        x: 51,
        y: 18,
        width: 48,
        height: 20,
        widthPreset: '1/2',
        zIndex: 10,
      },
      createDefaultWatchPartyTvWidget('landscape_16_9', screenSize),
      createDefaultSponsorTvWidget('landscape_16_9', screenSize),
    {
      id: 'qr_checkin',
      label: 'Código QR Registro Rápido',
      shortLabel: 'QR Fila',
      visible: true,
      x: 51,
      y: 77,
      width: 48,
      height: 21,
      widthPreset: '1/2',
      zIndex: 12,
    },
  ];
}

function ensureSevenWidgets(config: TvLayoutConfig): TvLayoutConfig {
  let nextWidgets = [...config.widgets];
  const orientation = config.orientation || 'landscape_16_9';
  const screenSize = config.screenSize || 55;

  if (!nextWidgets.some((w) => w.id === 'sponsor_tv_widget')) {
    nextWidgets.push(createDefaultSponsorTvWidget(orientation, screenSize));
  }
  if (!nextWidgets.some((w) => w.id === 'now_playing_tv')) {
    nextWidgets.push(createDefaultNowPlayingTvWidget(orientation, screenSize));
  }
  if (!nextWidgets.some((w) => w.id === 'watch_party_tv')) {
    nextWidgets.push(createDefaultWatchPartyTvWidget(orientation, screenSize));
  }
  return {
    ...config,
    widgets: nextWidgets,
  };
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
        parsed.widgets.length >= 6
      ) {
        return ensureSevenWidgets(parsed);
      }
    }
  } catch {}
  return createDefaultTvConfig(
    55,
    'landscape_16_9',
    'TV Principal 55" Sala de Espera',
    'tv-hist-55-main'
  );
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
        return parsed.map((entry) => ({
          ...entry,
          config: ensureSevenWidgets(entry.config),
        }));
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
