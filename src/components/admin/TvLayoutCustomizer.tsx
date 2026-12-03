/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo de Calibración y Diseño del Modo Pantalla TV (Acceso Exclusivo Admin).
 * - Presets calibrados por pulgadas (40", 50", 55", 65", 75") + Sliders Zoom/Overscan/Orientación.
 * - Lienzo Interactivo Drag & Drop + Redimensionado de los 6 widgets del televisor con
 *   guías láser de alineación (±2%), controles de ancho (1/3, 1/2, 2/3, Completo) y Vista Previa en Vivo.
 * - Histórico de Configuraciones (localStorage: 'barber_tv_layout_history') con
 *   Aplicar en TV, Editar, Duplicar y Eliminar.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Tv,
  Monitor,
  Smartphone,
  Sliders,
  Eye,
  EyeOff,
  Save,
  Zap,
  Copy,
  Edit3,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Move,
  Maximize2,
  Map as MapIcon,
  Scissors,
  Users,
  Music,
  QrCode,
  Clock,
  Layers,
  Grid,
  Megaphone,
  Trophy,
} from 'lucide-react';
import {
  TvLayoutConfig,
  TvLayoutHistoryEntry,
  TvOrientation,
  TvScreenSize,
  TvWidgetConfig,
  TvWidgetId,
  TvWidgetWidthPreset,
  TV_SCREEN_SIZE_PRESETS,
  TV_WIDTH_PRESET_MAP,
  createPresetWidgets,
  inferWidthPreset,
  loadActiveTvConfig,
  loadTvLayoutHistory,
  saveActiveTvConfig,
  saveTvLayoutHistory,
} from '../../types/tvConfig';
import type { QueueChairItem } from '../WalkInQueueModule';
import { useLanguage } from '../../context/LanguageContext';
import { useLiveTvSponsorAd } from '../SponsoredMonetizationModule';
import { SponsorTvWidgetModal } from './SponsorTvWidgetModal';
import { NowPlayingTvWidget } from '../NowPlayingTvWidget';
import { JukeboxDrawer } from '../JukeboxDrawer';
import { WatchPartyTvWidget } from '../WatchPartyTvWidget';
import { WatchPartyManagerModal } from '../WatchPartyManager';

export interface TvLayoutCustomizerProps {
  brandName: string;
  chairs: QueueChairItem[];
  onLaunchTvPreview: () => void;
}

const WIDGET_ACCENT: Record<
  TvWidgetId,
  {
    border: string;
    bg: string;
    text: string;
    badgeBg: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  header_clock: {
    border: 'border-[#D9A05B]/75',
    bg: 'bg-[#D9A05B]/12',
    text: 'text-[#D9A05B]',
    badgeBg: 'bg-[#D9A05B]/20',
    icon: Clock,
  },
  music_player: {
    border: 'border-[#A78BFA]/70',
    bg: 'bg-[#A78BFA]/12',
    text: 'text-[#C4B5FD]',
    badgeBg: 'bg-[#A78BFA]/20',
    icon: Music,
  },
  floor_map: {
    border: 'border-[#38BDF8]/75',
    bg: 'bg-[#38BDF8]/12',
    text: 'text-[#7DD3FC]',
    badgeBg: 'bg-[#38BDF8]/20',
    icon: MapIcon,
  },
  in_chair: {
    border: 'border-[#22C55E]/75',
    bg: 'bg-[#22C55E]/12',
    text: 'text-[#4ADE80]',
    badgeBg: 'bg-[#22C55E]/20',
    icon: Scissors,
  },
  walkin_queue: {
    border: 'border-[#F59E0B]/75',
    bg: 'bg-[#F59E0B]/12',
    text: 'text-[#FBBF24]',
    badgeBg: 'bg-[#F59E0B]/20',
    icon: Users,
  },
  qr_checkin: {
    border: 'border-[#EC4899]/70',
    bg: 'bg-[#EC4899]/12',
    text: 'text-[#F472B6]',
    badgeBg: 'bg-[#EC4899]/20',
    icon: QrCode,
  },
  sponsor_tv_widget: {
    border: 'border-indigo-400/85',
    bg: 'bg-indigo-500/15',
    text: 'text-amber-300',
    badgeBg: 'bg-indigo-500/25',
    icon: Megaphone,
  },
  now_playing_tv: {
    border: 'border-[#D4AF37]/85',
    bg: 'bg-[#D4AF37]/15',
    text: 'text-[#D4AF37]',
    badgeBg: 'bg-[#D4AF37]/25',
    icon: Music,
  },
  watch_party_tv: {
    border: 'border-emerald-400/85',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-300',
    badgeBg: 'bg-emerald-500/25',
    icon: Trophy,
  },
};

function formatHistoryDateLabel(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-DO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

export const TvLayoutCustomizer: React.FC<TvLayoutCustomizerProps> = ({
  brandName,
  chairs,
  onLaunchTvPreview,
}) => {
  const { t } = useLanguage();
  const { activeAd, broadcastConfig } = useLiveTvSponsorAd();
  const [isSponsorModalOpen, setIsSponsorModalOpen] = useState(false);
  const [isJukeboxDrawerOpen, setIsJukeboxDrawerOpen] = useState(false);
  const [isWatchPartyModalOpen, setIsWatchPartyModalOpen] = useState(false);

  const [activeConfigId, setActiveConfigId] = useState<string>(
    () => loadActiveTvConfig().id
  );
  const [draftConfig, setDraftConfig] = useState<TvLayoutConfig>(() =>
    loadActiveTvConfig()
  );
  const [history, setHistory] = useState<TvLayoutHistoryEntry[]>(() =>
    loadTvLayoutHistory()
  );
  const [selectedWidgetId, setSelectedWidgetId] =
    useState<TvWidgetId>('sponsor_tv_widget');
  const [canvasViewMode, setCanvasViewMode] = useState<'editor' | 'preview'>(
    'editor'
  );
  const [profileNameInput, setProfileNameInput] = useState('');
  const [editingHistoryId, setEditingHistoryId] = useState<string | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Estado de interacción Drag & Resize Libre (Alto y Ancho Independientes) en el lienzo proporcional
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize_r' | 'resize_b' | 'resize_br';
    widgetId: TvWidgetId;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);
  const [snapGuides, setSnapGuides] = useState<{
    x: number | null;
    y: number | null;
  }>({ x: null, y: null });

  // Persistir histórico al cambiar
  useEffect(() => {
    saveTvLayoutHistory(history);
  }, [history]);

  // Limpiar toast automáticamente
  useEffect(() => {
    if (!feedbackToast) return;
    const t = window.setTimeout(() => setFeedbackToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [feedbackToast]);

  const selectedWidget = useMemo(
    () =>
      draftConfig.widgets.find((w) => w.id === selectedWidgetId) ||
      draftConfig.widgets[0],
    [draftConfig.widgets, selectedWidgetId]
  );

  const showFeedback = (msg: string) => {
    setFeedbackToast(msg);
  };

  // 1. Selector de Tamaño de Televisor (40" a 75")
  const handleSelectScreenSize = (size: TvScreenSize) => {
    const preset =
      TV_SCREEN_SIZE_PRESETS.find((p) => p.size === size) ||
      TV_SCREEN_SIZE_PRESETS[2];
    setDraftConfig((prev) => ({
      ...prev,
      screenSize: size,
      uiScale: preset.recommendedScale,
      overscanPx: preset.recommendedOverscanPx,
      widgets: createPresetWidgets(prev.orientation, size),
      updatedAtIso: new Date().toISOString(),
    }));
    showFeedback(
      `Calibrado para TV ${size}" (Escala ${Math.round(
        preset.recommendedScale * 100
      )}% · Overscan ${preset.recommendedOverscanPx}px).`
    );
  };

  // 2. Cambio de Orientación (Horizontal 16:9 vs Vertical 9:16)
  const handleChangeOrientation = (orientation: TvOrientation) => {
    if (draftConfig.orientation === orientation) return;
    setDraftConfig((prev) => ({
      ...prev,
      orientation,
      widgets: createPresetWidgets(orientation, prev.screenSize),
      updatedAtIso: new Date().toISOString(),
    }));
    showFeedback(
      orientation === 'landscape_16_9'
        ? 'Orientación Horizontal 16:9 aplicada.'
        : 'Orientación Vertical 9:16 (Tótem) aplicada.'
    );
  };

  // 3. Actualizar propiedades de un widget específico (permitiendo ancho desde 15% y alto desde 8%)
  const updateWidget = (
    widgetId: TvWidgetId,
    patch: Partial<TvWidgetConfig>
  ) => {
    setDraftConfig((prev) => ({
      ...prev,
      updatedAtIso: new Date().toISOString(),
      widgets: prev.widgets.map((w) => {
        if (w.id !== widgetId) return w;
        const merged = { ...w, ...patch };
        const clampedW = Math.max(15, Math.min(98, Math.round(merged.width)));
        const clampedH = Math.max(8, Math.min(96, Math.round(merged.height)));
        const clampedX = Math.max(
          0,
          Math.min(100 - clampedW, Math.round(merged.x))
        );
        const clampedY = Math.max(
          0,
          Math.min(100 - clampedH, Math.round(merged.y))
        );
        return {
          ...merged,
          x: clampedX,
          y: clampedY,
          width: clampedW,
          height: clampedH,
          widthPreset:
            patch.widthPreset || inferWidthPreset(clampedW),
        };
      }),
    }));
  };

  const handleApplyWidthPreset = (
    widgetId: TvWidgetId,
    preset: TvWidgetWidthPreset
  ) => {
    const targetW = TV_WIDTH_PRESET_MAP[preset];
    updateWidget(widgetId, {
      width: targetW,
      widthPreset: preset,
      x: preset === 'full' ? 1 : undefined,
    });
  };

  const handleSnapAllToGrid = () => {
    setDraftConfig((prev) => ({
      ...prev,
      updatedAtIso: new Date().toISOString(),
      widgets: prev.widgets.map((w) => ({
        ...w,
        x: Math.max(0, Math.min(100 - w.width, Math.round(w.x / 2) * 2)),
        y: Math.max(0, Math.min(100 - w.height, Math.round(w.y / 2) * 2)),
        width: Math.max(16, Math.min(98, Math.round(w.width / 2) * 2)),
        height: Math.max(8, Math.min(96, Math.round(w.height / 2) * 2)),
      })),
    }));
    showFeedback('Todos los widgets alineados a la cuadrícula modular.');
  };

  const handleResetLayoutToPreset = () => {
    setDraftConfig((prev) => ({
      ...prev,
      widgets: createPresetWidgets(prev.orientation, prev.screenSize),
      updatedAtIso: new Date().toISOString(),
    }));
    showFeedback(
      `Distribución restaurada al preset óptimo de ${draftConfig.screenSize}".`
    );
  };

  // 4. Pointer Drag & Drop + Redimensionado Libre (right, bottom, bottom-right ↘)
  const handleWidgetPointerDown = (
    e: React.PointerEvent,
    widget: TvWidgetConfig,
    mode: 'move' | 'resize_r' | 'resize_b' | 'resize_br'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedWidgetId(widget.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragState({
      mode,
      widgetId: widget.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: widget.x,
      origY: widget.y,
      origW: widget.width,
      origH: widget.height,
    });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    if (!dragState || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - dragState.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragState.startClientY) / rect.height) * 100;

    if (dragState.mode === 'move') {
      let nextX = Math.max(
        0,
        Math.min(100 - dragState.origW, Math.round(dragState.origX + dxPct))
      );
      let nextY = Math.max(
        0,
        Math.min(100 - dragState.origH, Math.round(dragState.origY + dyPct))
      );

      // Guías láser de alineación (±2%) contra otros widgets visibles y bordes principales
      let snappedX: number | null = null;
      let snappedY: number | null = null;
      const otherWidgets = draftConfig.widgets.filter(
        (w) => w.id !== dragState.widgetId && w.visible
      );
      const snapTargetsX = [1, 50, 51, ...otherWidgets.map((w) => w.x)];
      const snapTargetsY = [1, 18, 50, ...otherWidgets.map((w) => w.y)];

      for (const tx of snapTargetsX) {
        if (Math.abs(nextX - tx) <= 2) {
          nextX = tx;
          snappedX = tx;
          break;
        }
      }
      for (const ty of snapTargetsY) {
        if (Math.abs(nextY - ty) <= 2) {
          nextY = ty;
          snappedY = ty;
          break;
        }
      }

      setSnapGuides({ x: snappedX, y: snappedY });
      updateWidget(dragState.widgetId, { x: nextX, y: nextY });
    } else {
      const nextW =
        dragState.mode === 'resize_b'
          ? dragState.origW
          : Math.max(
              15,
              Math.min(
                100 - dragState.origX,
                Math.round(dragState.origW + dxPct)
              )
            );
      const nextH =
        dragState.mode === 'resize_r'
          ? dragState.origH
          : Math.max(
              8,
              Math.min(
                100 - dragState.origY,
                Math.round(dragState.origH + dyPct)
              )
            );
      setSnapGuides({ x: null, y: null });
      updateWidget(dragState.widgetId, {
        width: nextW,
        height: nextH,
        widthPreset: inferWidthPreset(nextW),
      });
    }
  };

  const handleCanvasPointerUp = () => {
    if (dragState) {
      setDragState(null);
      setSnapGuides({ x: null, y: null });
    }
  };

  // 5. Aplicar configuración actual directamente en TV en vivo
  const handleApplyDraftLiveToTv = () => {
    const livePayload: TvLayoutConfig = {
      ...draftConfig,
      updatedAtIso: new Date().toISOString(),
    };
    saveActiveTvConfig(livePayload);
    setActiveConfigId(livePayload.id);
    setDraftConfig(livePayload);
    showFeedback(
      `Configuración "${livePayload.name}" (${livePayload.screenSize}") aplicada en vivo en Pantalla TV.`
    );
  };

  // 6. Guardar Nueva Versión o Actualizar Versión en el Histórico
  const handleSaveToHistory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName =
      profileNameInput.trim() ||
      `TV ${draftConfig.screenSize}" ${
        draftConfig.orientation === 'portrait_9_16' ? 'Vertical' : 'Salón'
      } (${new Date().toLocaleDateString('es-DO')})`;
    const nowIso = new Date().toISOString();

    if (editingHistoryId) {
      const updatedConfig: TvLayoutConfig = {
        ...draftConfig,
        id: editingHistoryId,
        name: cleanName,
        updatedAtIso: nowIso,
      };
      setHistory((prev) =>
        prev.map((entry) =>
          entry.id === editingHistoryId
            ? {
                ...entry,
                name: cleanName,
                createdAtIso: nowIso,
                createdAtLabel: formatHistoryDateLabel(nowIso),
                config: updatedConfig,
              }
            : entry
        )
      );
      if (activeConfigId === editingHistoryId) {
        saveActiveTvConfig(updatedConfig);
      }
      setDraftConfig(updatedConfig);
      setEditingHistoryId(null);
      setProfileNameInput('');
      showFeedback(`Perfil "${cleanName}" actualizado en el histórico.`);
      return;
    }

    const newId = `tv-hist-${Date.now()}`;
    const newConfig: TvLayoutConfig = {
      ...draftConfig,
      id: newId,
      name: cleanName,
      updatedAtIso: nowIso,
    };
    const newEntry: TvLayoutHistoryEntry = {
      id: newId,
      name: cleanName,
      createdAtIso: nowIso,
      createdAtLabel: formatHistoryDateLabel(nowIso),
      config: newConfig,
    };

    setHistory((prev) => [newEntry, ...prev]);
    setDraftConfig(newConfig);
    setProfileNameInput('');
    showFeedback(`Nueva versión "${cleanName}" guardada en el histórico.`);
  };

  const handleApplyHistoryEntry = (entry: TvLayoutHistoryEntry) => {
    const cloned: TvLayoutConfig = {
      ...entry.config,
      widgets: entry.config.widgets.map((w) => ({ ...w })),
      updatedAtIso: new Date().toISOString(),
    };
    saveActiveTvConfig(cloned);
    setActiveConfigId(entry.id);
    setDraftConfig(cloned);
    setEditingHistoryId(null);
    showFeedback(
      `Perfil "${entry.name}" (${entry.config.screenSize}") activado al instante en Pantalla TV.`
    );
  };

  const handleEditHistoryEntry = (entry: TvLayoutHistoryEntry) => {
    setDraftConfig({
      ...entry.config,
      widgets: entry.config.widgets.map((w) => ({ ...w })),
    });
    setEditingHistoryId(entry.id);
    setProfileNameInput(entry.name);
    showFeedback(
      `Editando "${entry.name}". Ajusta los widgets y pulsa "Guardar Cambios".`
    );
  };

  const handleDuplicateHistoryEntry = (entry: TvLayoutHistoryEntry) => {
    const nowIso = new Date().toISOString();
    const dupId = `tv-hist-${Date.now()}`;
    const dupName = `${entry.name} (Copia)`;
    const dupConfig: TvLayoutConfig = {
      ...entry.config,
      id: dupId,
      name: dupName,
      widgets: entry.config.widgets.map((w) => ({ ...w })),
      updatedAtIso: nowIso,
    };
    const dupEntry: TvLayoutHistoryEntry = {
      id: dupId,
      name: dupName,
      createdAtIso: nowIso,
      createdAtLabel: formatHistoryDateLabel(nowIso),
      config: dupConfig,
    };
    setHistory((prev) => [dupEntry, ...prev]);
    setDraftConfig(dupConfig);
    showFeedback(`Perfil duplicado como "${dupName}".`);
  };

  const handleDeleteHistoryEntry = (entryId: string) => {
    if (history.length <= 1) return;
    setHistory((prev) => prev.filter((item) => item.id !== entryId));
    if (editingHistoryId === entryId) {
      setEditingHistoryId(null);
      setProfileNameInput('');
    }
    showFeedback('Configuración eliminada del histórico.');
  };

  const isPortrait = draftConfig.orientation === 'portrait_9_16';
  const freeChairsCount = chairs.filter((c) => c.status === 'libre').length;

  return (
    <div className="space-y-8">
      {/* =====================================================================
          CABECERA DEL STUDIO DE CALIBRACIÓN TV + ACCIONES EN VIVO
         ===================================================================== */}
      <section className="bg-[#14151D] border border-[#26262E] rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
              <Tv className="w-4 h-4" />
              <span>DIGITAL SIGNAGE STUDIO · CALIBRACIÓN PANTALLA TV</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
              Calibrador por Pulgadas (40&quot;–75&quot;) &amp; Editor Drag &amp; Drop
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">
              Ajusta escala UI, margen de seguridad Overscan, orientación y reorganiza los 6 widgets del televisor en tiempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleApplyDraftLiveToTv}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#22C55E] hover:bg-[#16A34A] text-[#090A0F] font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg transition-colors"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Aplicar en TV en Vivo</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleApplyDraftLiveToTv();
                onLaunchTvPreview();
              }}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#090A0F] font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg transition-colors"
            >
              <Maximize2 className="w-4 h-4 shrink-0" />
              <span>Abrir Pantalla TV</span>
            </button>
          </div>
        </div>

        {feedbackToast && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-[#22C55E]/12 border border-[#22C55E]/40 text-xs font-medium text-[#4ADE80] flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackToast}</span>
          </div>
        )}

        {/* 1. SELECTOR DE PULGADAS (40", 50", 55", 65", 75") */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono-tabular uppercase tracking-wider text-[#A1A1AA] font-semibold">
              1. Presets Inteligentes por Tamaño de Televisor
            </span>
            <span className="text-xs font-mono-tabular text-[#D9A05B]">
              Activo en editor: {draftConfig.screenSize}&quot; · Escala{' '}
              {Math.round(draftConfig.uiScale * 100)}% · Overscan{' '}
              {draftConfig.overscanPx}px
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {TV_SCREEN_SIZE_PRESETS.map((preset) => {
              const selected = draftConfig.screenSize === preset.size;
              return (
                <button
                  key={preset.size}
                  type="button"
                  onClick={() => handleSelectScreenSize(preset.size)}
                  className={`min-h-[96px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                    selected
                      ? 'bg-[#D9A05B]/15 border-[#D9A05B] shadow-[0_0_24px_rgba(217,160,91,0.2)]'
                      : 'bg-[#090A0F] border-[#26262E] hover:border-[#D9A05B]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xl font-bold text-[#F4F4F6]">
                      {preset.size}&quot;
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono-tabular text-[10px] font-bold ${
                        selected
                          ? 'bg-[#D9A05B] text-[#090A0F]'
                          : 'bg-[#14151D] text-[#A1A1AA]'
                      }`}
                    >
                      {Math.round(preset.recommendedScale * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 space-y-0.5">
                    <div className="text-xs font-bold text-[#F4F4F6]">
                      {preset.columnsHint}
                    </div>
                    <div className="text-[10px] text-[#A1A1AA] leading-snug">
                      {preset.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. AJUSTE FINO MANUAL (ZOOM, OVERSCAN, ORIENTACIÓN) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
          {/* Slider Zoom / Escala UI */}
          <div className="p-4 rounded-2xl bg-[#090A0F] border border-[#26262E] space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="tv-zoom-slider"
                className="text-xs font-semibold text-[#F4F4F6] flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5 text-[#D9A05B]" />
                <span>Zoom / Escala UI</span>
              </label>
              <span className="font-mono-tabular text-xs font-bold text-[#D9A05B]">
                {Math.round(draftConfig.uiScale * 100)}%
              </span>
            </div>
            <input
              id="tv-zoom-slider"
              type="range"
              min={80}
              max={130}
              step={1}
              value={Math.round(draftConfig.uiScale * 100)}
              onChange={(e) =>
                setDraftConfig((prev) => ({
                  ...prev,
                  uiScale: Number(e.target.value) / 100,
                  updatedAtIso: new Date().toISOString(),
                }))
              }
              className="w-full h-2 rounded-full accent-[#D9A05B] bg-[#26262E] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono-tabular text-[#71717A]">
              <span>80% (Más densidad)</span>
              <span>100%</span>
              <span>130% (Texto XL)</span>
            </div>
          </div>

          {/* Slider Margen de Seguridad Overscan */}
          <div className="p-4 rounded-2xl bg-[#090A0F] border border-[#26262E] space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="tv-overscan-slider"
                className="text-xs font-semibold text-[#F4F4F6] flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>Margen Seguridad Overscan</span>
              </label>
              <span className="font-mono-tabular text-xs font-bold text-[#22C55E]">
                {draftConfig.overscanPx}px
              </span>
            </div>
            <input
              id="tv-overscan-slider"
              type="range"
              min={0}
              max={32}
              step={2}
              value={draftConfig.overscanPx}
              onChange={(e) =>
                setDraftConfig((prev) => ({
                  ...prev,
                  overscanPx: Number(e.target.value),
                  updatedAtIso: new Date().toISOString(),
                }))
              }
              className="w-full h-2 rounded-full accent-[#22C55E] bg-[#26262E] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono-tabular text-[#71717A]">
              <span>0px (Sin borde)</span>
              <span>Evita recorte en Smart TV</span>
              <span>32px</span>
            </div>
          </div>

          {/* Orientación Modo TV 4K (16:9) vs Modo Vertical (9:16) */}
          <div className="p-4 rounded-2xl bg-[#090A0F] border border-[#26262E] space-y-2.5">
            <div className="text-xs font-semibold text-[#F4F4F6]">
              Modo de Vista Previa &amp; Orientación
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleChangeOrientation('landscape_16_9')}
                className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  !isPortrait
                    ? 'bg-[#D9A05B] text-[#090A0F] border-[#D9A05B]'
                    : 'bg-[#14151D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                }`}
              >
                <Monitor className="w-4 h-4 shrink-0" />
                <span>Modo TV 4K (16:9)</span>
              </button>

              <button
                type="button"
                onClick={() => handleChangeOrientation('portrait_9_16')}
                className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  isPortrait
                    ? 'bg-[#D9A05B] text-[#090A0F] border-[#D9A05B]'
                    : 'bg-[#14151D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                }`}
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Modo Vertical (9:16)</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN CENTRAL: LIENZO INTERACTIVO DRAG & DROP + INSPECTOR DE WIDGETS
         ===================================================================== */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Columna Izquierda (8 cols): Lienzo Proporcional 16:9 o 9:16 */}
        <div className="xl:col-span-8 bg-[#14151D] border border-[#26262E] rounded-3xl p-5 sm:p-7 shadow-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26262E]">
            <div>
              <span className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
                LIENZO PROPORCIONAL ({isPortrait ? 'MODO VERTICAL (9:16)' : 'MODO TV 4K (16:9)'})
              </span>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F4F4F6]">
                Editor Visual Drag &amp; Drop de Widgets TV
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Selector Rápido de Dimensiones de Vista Previa: Modo TV 4K (16:9) vs Modo Vertical (9:16) */}
              <div className="inline-flex p-1 rounded-xl bg-[#090A0F] border border-[#26262E]">
                <button
                  type="button"
                  onClick={() => handleChangeOrientation('landscape_16_9')}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    !isPortrait
                      ? 'bg-indigo-500 text-white shadow-[0_0_12px_rgba(99,102,241,0.45)]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Modo TV 4K (16:9)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeOrientation('portrait_9_16')}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isPortrait
                      ? 'bg-indigo-500 text-white shadow-[0_0_12px_rgba(99,102,241,0.45)]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Modo Vertical (9:16)</span>
                </button>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-[#090A0F] border border-[#26262E]">
                <button
                  type="button"
                  onClick={() => setCanvasViewMode('editor')}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    canvasViewMode === 'editor'
                      ? 'bg-[#D9A05B] text-[#090A0F]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                  }`}
                >
                  Editor Drag &amp; Drop
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasViewMode('preview')}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    canvasViewMode === 'preview'
                      ? 'bg-[#22C55E] text-[#090A0F]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                  }`}
                >
                  Vista Previa Viva
                </button>
              </div>

              <button
                type="button"
                onClick={handleSnapAllToGrid}
                title="Alinear widgets a la cuadrícula modular"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
              >
                <Grid className="w-3.5 h-3.5 text-[#D9A05B]" />
                <span>Encajar</span>
              </button>

              <button
                type="button"
                onClick={handleResetLayoutToPreset}
                title="Restaurar distribución recomendada para estas pulgadas"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#D9A05B]" />
                <span>Restaurar</span>
              </button>
            </div>
          </div>

          {/* Marco del Televisor con Margen Overscan Visual y Dimensiones Dinámicas */}
          <div className="flex justify-center">
            <div
              className={`relative w-full rounded-2xl bg-[#050609] border-4 border-[#26262E] shadow-[0_20px_55px_rgba(0,0,0,0.85)] overflow-hidden select-none transition-all duration-500 ease-in-out ${
                isPortrait
                  ? 'max-w-[380px] aspect-[9/16]'
                  : 'max-w-full aspect-[16/9]'
              }`}
              style={{
                padding: `${Math.round(draftConfig.overscanPx * 0.55)}px`,
              }}
            >
              {/* Indicador visual del área segura Overscan */}
              {draftConfig.overscanPx > 0 && (
                <div
                  className="pointer-events-none absolute inset-0 border border-dashed border-[#22C55E]/35"
                  aria-hidden="true"
                />
              )}

              {/* Lienzo interno donde viven los 6 widgets en coordenadas porcentuales */}
              <div
                ref={canvasRef}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className="relative w-full h-full rounded-xl bg-[#090A0F] overflow-hidden border border-dashed border-[#D9A05B]/30"
                style={{
                  backgroundImage:
                    canvasViewMode === 'editor'
                      ? 'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)'
                      : 'none',
                  backgroundSize: '8.333% 10%',
                }}
              >
                {/* Guías láser de alineación (±2%) */}
                {snapGuides.x !== null && (
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#22C55E] shadow-[0_0_8px_#22C55E] z-40"
                    style={{ left: `${snapGuides.x}%` }}
                  />
                )}
                {snapGuides.y !== null && (
                  <div
                    className="pointer-events-none absolute left-0 right-0 h-px bg-[#22C55E] shadow-[0_0_8px_#22C55E] z-40"
                    style={{ top: `${snapGuides.y}%` }}
                  />
                )}

                {draftConfig.widgets
                  .filter((w) => w.visible)
                  .map((widget) => {
                    const accent = WIDGET_ACCENT[widget.id];
                    const Icon = accent.icon;
                    const isSelected = selectedWidgetId === widget.id;

                    if (canvasViewMode === 'preview') {
                      // Vista Previa a escala real dentro del televisor simulado
                      return (
                        <div
                          key={widget.id}
                          style={{
                            left: `${widget.x}%`,
                            top: `${widget.y}%`,
                            width: `${widget.width}%`,
                            height: `${widget.height}%`,
                            zIndex: widget.zIndex,
                          }}
                          className="absolute p-1"
                        >
                          <div className="w-full h-full rounded-lg bg-[#14151D] border border-[#26262E] p-2 overflow-hidden flex flex-col justify-between">
                            {widget.id === 'header_clock' && (
                              <div className="flex items-center justify-between gap-2 h-full">
                                <div className="min-w-0">
                                  <div className="text-[7px] font-mono-tabular text-[#D9A05B] truncate">
                                    SCRANTON, PA · EN VIVO
                                  </div>
                                  <div
                                    className="font-display font-bold text-[#F4F4F6] truncate"
                                    style={{
                                      fontSize: `${Math.round(
                                        11 * draftConfig.uiScale
                                      )}px`,
                                    }}
                                  >
                                    {brandName}
                                  </div>
                                </div>
                                <div className="font-mono-tabular text-xs font-bold text-[#22C55E] shrink-0">
                                  03:45 PM
                                </div>
                              </div>
                            )}

                            {widget.id === 'music_player' && (
                              <div className="flex items-center justify-between gap-2 h-full px-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Music className="w-3.5 h-3.5 text-[#D9A05B] shrink-0" />
                                  <span className="text-[9px] text-[#F4F4F6] font-semibold truncate">
                                    Groove Salad Lounge
                                  </span>
                                </div>
                                <span className="px-1.5 py-0.5 rounded-full bg-[#D9A05B] text-[#090A0F] text-[8px] font-bold">
                                  ▶ LIVE
                                </span>
                              </div>
                            )}

                            {widget.id === 'floor_map' && (
                              <div className="h-full flex flex-col justify-between">
                                <div className="flex items-center justify-between text-[8px] font-mono-tabular text-[#D9A05B]">
                                  <span>PLANO 2D EN &quot;L&quot;</span>
                                  <span className="text-[#22C55E]">
                                    {freeChairsCount}/{chairs.length} LIBRES
                                  </span>
                                </div>
                                <div className="flex-1 mt-1 rounded bg-[#090A0F] border border-[#26262E] relative">
                                  {chairs.slice(0, 5).map((c) => (
                                    <span
                                      key={c.id}
                                      style={{
                                        left: `${c.x ?? 50}%`,
                                        top: `${c.y ?? 50}%`,
                                      }}
                                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full ${
                                        c.status === 'libre'
                                          ? 'bg-[#22C55E]'
                                          : c.status === 'ocupado'
                                          ? 'bg-[#F59E0B]'
                                          : 'bg-[#EF4444]'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            {widget.id === 'in_chair' && (
                              <div className="h-full flex flex-col gap-1 overflow-hidden">
                                <div className="text-[8px] font-mono-tabular text-[#22C55E] font-bold">
                                  EN SILLA AHORA
                                </div>
                                {chairs.slice(0, 3).map((c) => (
                                  <div
                                    key={c.id}
                                    className="px-1.5 py-0.5 rounded bg-[#090A0F] border border-[#26262E] flex items-center justify-between text-[8px]"
                                  >
                                    <span className="text-[#F4F4F6] truncate">
                                      #0{c.number} {c.nickname}
                                    </span>
                                    <span
                                      className={
                                        c.status === 'libre'
                                          ? 'text-[#22C55E]'
                                          : 'text-[#F59E0B]'
                                      }
                                    >
                                      {c.status === 'libre' ? 'LIBRE' : 'CORTE'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {widget.id === 'walkin_queue' && (
                              <div className="h-full flex flex-col gap-1 overflow-hidden">
                                <div className="text-[8px] font-mono-tabular text-[#D9A05B] font-bold">
                                  PRÓXIMOS EN FILA
                                </div>
                                {[1, 2, 3].map((n) => (
                                  <div
                                    key={n}
                                    className="px-1.5 py-1 rounded bg-[#090A0F] border border-[#26262E] flex items-center justify-between text-[8px]"
                                  >
                                    <span className="text-[#F4F4F6]">
                                      #{n} Turno Walk-In
                                    </span>
                                    <span className="text-[#22C55E] font-mono-tabular">
                                      ~{n * 12}m
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {widget.id === 'qr_checkin' && (
                              <div className="h-full flex items-center justify-between gap-2 px-1">
                                <div className="min-w-0">
                                  <div className="text-[8px] font-mono-tabular text-[#D9A05B] font-bold">
                                    ESCANEA QR
                                  </div>
                                  <div className="text-[8px] text-[#A1A1AA] truncate">
                                    Únete a la fila virtual
                                  </div>
                                </div>
                                <div className="w-8 h-8 rounded bg-white text-[#090A0F] flex items-center justify-center shrink-0">
                                  <QrCode className="w-5 h-5" />
                                </div>
                              </div>
                            )}

                            {widget.id === 'sponsor_tv_widget' && (
                              <div
                                className={`relative w-full h-full rounded-lg overflow-hidden ${
                                  broadcastConfig.cardStyle === 'vip_gold'
                                    ? 'bg-zinc-950 border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                                    : broadcastConfig.cardStyle ===
                                      'full_overlay'
                                    ? 'bg-zinc-950 border border-indigo-500/50'
                                    : 'bg-zinc-950/80 backdrop-blur-md border border-indigo-500/40'
                                }`}
                              >
                                {activeAd ? (
                                  broadcastConfig.cardStyle ===
                                  'full_overlay' ? (
                                    <div className="relative w-full h-full">
                                      {activeAd.imageUrl && (
                                        <img
                                          src={activeAd.imageUrl}
                                          alt={activeAd.sponsorName}
                                          className="w-full h-full object-cover"
                                        />
                                      )}
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent p-1.5 flex flex-col justify-end">
                                        <div className="text-[8px] font-mono-tabular uppercase font-extrabold text-amber-400 truncate">
                                          {activeAd.sponsorName}
                                        </div>
                                        <div className="text-[7px] text-zinc-200 line-clamp-2 leading-tight">
                                          {activeAd.shortDescription ||
                                            activeAd.offerText}
                                        </div>
                                      </div>
                                    </div>
                                  ) : widget.width >= widget.height * 1.35 ? (
                                    /* Formato Ancho (Banner Horizontal): Imagen a la izquierda, texto a la derecha */
                                    <div className="w-full h-full flex items-center gap-2 p-1.5">
                                      {activeAd.imageUrl && (
                                        <img
                                          src={activeAd.imageUrl}
                                          alt={activeAd.sponsorName}
                                          className="h-full w-2/5 rounded object-cover shrink-0 border border-white/10"
                                        />
                                      )}
                                      <div className="min-w-0 flex-1 space-y-0.5">
                                        <div className="text-[7px] font-mono-tabular uppercase font-extrabold text-amber-400 truncate">
                                          ★ {activeAd.sponsorName}
                                        </div>
                                        <div className="text-[8px] font-bold text-white truncate">
                                          {activeAd.headline}
                                        </div>
                                        <div className="text-[7px] text-zinc-300 line-clamp-2 leading-tight">
                                          {activeAd.shortDescription ||
                                            activeAd.offerText}
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    /* Formato Alto o Cuadrado: Imagen arriba y descripción abajo */
                                    <div className="w-full h-full flex flex-col p-1.5 gap-1">
                                      {activeAd.imageUrl && (
                                        <img
                                          src={activeAd.imageUrl}
                                          alt={activeAd.sponsorName}
                                          className="w-full h-3/5 rounded object-cover shrink-0 border border-white/10"
                                        />
                                      )}
                                      <div className="min-w-0 flex-1 flex flex-col justify-center">
                                        <div className="text-[7px] font-mono-tabular uppercase font-extrabold text-amber-400 truncate">
                                          ★ {activeAd.sponsorName}
                                        </div>
                                        <div className="text-[7px] text-zinc-200 line-clamp-2 leading-tight">
                                          {activeAd.shortDescription ||
                                            activeAd.offerText}
                                        </div>
                                      </div>
                                    </div>
                                  )
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[8px] font-mono-tabular text-indigo-300">
                                    {t.tvSponsorSystem.defaultTvScreenText}
                                  </div>
                                )}
                              </div>
                            )}

                            {widget.id === 'now_playing_tv' && (
                              <NowPlayingTvWidget
                                widthPercent={widget.width}
                                heightPercent={widget.height}
                                onDoubleClickEdit={() =>
                                  setIsJukeboxDrawerOpen(true)
                                }
                              />
                            )}

                            {widget.id === 'watch_party_tv' && (
                              <WatchPartyTvWidget
                                compact
                                onEditClick={() =>
                                  setIsWatchPartyModalOpen(true)
                                }
                              />
                            )}
                          </div>
                        </div>
                      );
                    }

                    // Modo Editor Drag & Drop + Redimensionamiento Libre (right, bottom y esquina bottom-right ↘)
                    const isWideSponsor = widget.width >= widget.height * 1.35;
                    const isResizingThis =
                      dragState?.widgetId === widget.id &&
                      dragState.mode !== 'move';

                    return (
                      <div
                        key={widget.id}
                        onPointerDown={(e) =>
                          handleWidgetPointerDown(e, widget, 'move')
                        }
                        onDoubleClick={(e) => {
                          if (widget.id === 'sponsor_tv_widget') {
                            e.stopPropagation();
                            setSelectedWidgetId('sponsor_tv_widget');
                            setIsSponsorModalOpen(true);
                          } else if (widget.id === 'now_playing_tv') {
                            e.stopPropagation();
                            setSelectedWidgetId('now_playing_tv');
                            setIsJukeboxDrawerOpen(true);
                          } else if (widget.id === 'watch_party_tv') {
                            e.stopPropagation();
                            setSelectedWidgetId('watch_party_tv');
                            setIsWatchPartyModalOpen(true);
                          }
                        }}
                        title={
                          widget.id === 'sponsor_tv_widget'
                            ? t.tvSponsorSystem.doubleClickEditHint
                            : widget.id === 'now_playing_tv'
                            ? 'Doble clic para abrir La Rockola VIP'
                            : widget.id === 'watch_party_tv'
                            ? 'Doble clic para editar Watch Party & Quiniela TV'
                            : undefined
                        }
                        style={{
                          left: `${widget.x}%`,
                          top: `${widget.y}%`,
                          width: `${widget.width}%`,
                          height: `${widget.height}%`,
                          zIndex: isSelected ? 35 : widget.zIndex,
                        }}
                        className={`absolute p-1 transition-shadow ${
                          dragState?.widgetId === widget.id
                            ? 'cursor-grabbing'
                            : 'cursor-grab'
                        }`}
                      >
                        {/* Indicador flotante en vivo mientras se redimensiona */}
                        {isResizingThis && (
                          <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 z-50 px-2.5 py-0.5 rounded-md bg-amber-400 text-zinc-950 font-mono-tabular text-[10px] font-extrabold whitespace-nowrap shadow-lg">
                            Ancho: {widget.width}% · Alto: {widget.height}%
                          </div>
                        )}

                        <div
                          className={`relative w-full h-full rounded-xl border-2 p-2 sm:p-2.5 flex flex-col justify-between overflow-hidden backdrop-blur-xs ${
                            accent.border
                          } ${accent.bg} ${
                            isSelected
                              ? 'ring-2 ring-[#F4F4F6] shadow-[0_0_24px_rgba(217,160,91,0.35)]'
                              : 'hover:brightness-110'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Icon
                                className={`w-3.5 h-3.5 shrink-0 ${accent.text}`}
                              />
                              <span className="text-[10px] sm:text-xs font-bold text-[#F4F4F6] truncate">
                                {widget.shortLabel}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {(widget.id === 'sponsor_tv_widget' ||
                                widget.id === 'now_playing_tv' ||
                                widget.id === 'watch_party_tv') && (
                                <button
                                  type="button"
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedWidgetId(widget.id);
                                    if (widget.id === 'sponsor_tv_widget') {
                                      setIsSponsorModalOpen(true);
                                    } else if (widget.id === 'now_playing_tv') {
                                      setIsJukeboxDrawerOpen(true);
                                    } else {
                                      setIsWatchPartyModalOpen(true);
                                    }
                                  }}
                                  className="px-1.5 py-0.5 rounded bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/60 text-[9px] font-bold text-amber-300 cursor-pointer"
                                >
                                  {t.tvSponsorSystem.editWidgetBtn}
                                </button>
                              )}
                              <Move className="w-3 h-3 text-[#A1A1AA] shrink-0" />
                            </div>
                          </div>

                          {/* Vista previa adaptativa en miniatura dentro del bloque del patrocinador en el editor */}
                          {widget.id === 'sponsor_tv_widget' && activeAd && (
                            <div
                              className={`my-1 rounded-lg bg-zinc-950/75 border border-indigo-400/30 p-1.5 overflow-hidden flex ${
                                isWideSponsor
                                  ? 'flex-row items-center gap-2'
                                  : 'flex-col gap-1'
                              }`}
                            >
                              {activeAd.imageUrl && (
                                <img
                                  src={activeAd.imageUrl}
                                  alt={activeAd.sponsorName}
                                  className={`rounded object-cover shrink-0 ${
                                    isWideSponsor
                                      ? 'w-10 h-7'
                                      : 'w-full h-9'
                                  }`}
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="text-[8px] font-mono-tabular font-bold text-amber-300 truncate">
                                  {activeAd.sponsorName}
                                </div>
                                <div className="text-[7px] text-zinc-300 truncate">
                                  {activeAd.shortDescription ||
                                    activeAd.offerText}
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="flex items-end justify-between gap-1">
                            <span className="text-[9px] font-mono-tabular text-[#E4E4E7]/85 truncate">
                              Ancho: {widget.width}% · Alto: {widget.height}%
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[8px] font-mono-tabular font-bold uppercase ${accent.badgeBg} ${accent.text}`}
                            >
                              {widget.widthPreset === 'full'
                                ? '100%'
                                : widget.widthPreset}
                            </span>
                          </div>

                          {/* Tirador Borde Derecho (right) — ajusta Ancho libremente */}
                          <div
                            role="button"
                            tabIndex={0}
                            title="Arrastra el borde derecho para ajustar el ancho"
                            onPointerDown={(e) =>
                              handleWidgetPointerDown(e, widget, 'resize_r')
                            }
                            className="absolute top-1/2 -translate-y-1/2 right-0 w-2.5 h-7 rounded-l bg-[#090A0F]/90 border border-[#D9A05B]/80 cursor-ew-resize flex items-center justify-center hover:bg-[#D9A05B]/30"
                          >
                            <span className="w-0.5 h-3 rounded-full bg-[#D9A05B]" />
                          </div>

                          {/* Tirador Borde Inferior (bottom) — ajusta Alto libremente */}
                          <div
                            role="button"
                            tabIndex={0}
                            title="Arrastra el borde inferior para ajustar el alto"
                            onPointerDown={(e) =>
                              handleWidgetPointerDown(e, widget, 'resize_b')
                            }
                            className="absolute bottom-0 left-1/2 -translate-x-1/2 h-2.5 w-7 rounded-t bg-[#090A0F]/90 border border-[#D9A05B]/80 cursor-ns-resize flex items-center justify-center hover:bg-[#D9A05B]/30"
                          >
                            <span className="h-0.5 w-3 rounded-full bg-[#D9A05B]" />
                          </div>

                          {/* Tirador Esquina Inferior Derecha (bottom-right ↘) — ajusta Ancho y Alto simultáneamente */}
                          <div
                            role="button"
                            tabIndex={0}
                            title="Arrastra la esquina (↘) para redimensionar ancho y alto libremente"
                            onPointerDown={(e) =>
                              handleWidgetPointerDown(e, widget, 'resize_br')
                            }
                            className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-sm bg-[#090A0F]/95 border border-[#D9A05B] cursor-nwse-resize flex items-center justify-center text-[8px] font-bold text-[#D9A05B] hover:bg-[#D9A05B] hover:text-[#090A0F]"
                          >
                            ↘
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>

        {/* Columna Derecha (4 cols): Inspector del Widget Seleccionado + Lista de Visibilidad de los 7 Widgets */}
        <div className="xl:col-span-4 space-y-5">
          {/* Inspector Rápido del Widget Seleccionado */}
          {selectedWidget && (
            <div className="bg-[#14151D] border border-[#26262E] rounded-3xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#26262E]">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
                    WIDGET SELECCIONADO
                  </div>
                  <h4 className="font-display text-lg font-bold text-[#F4F4F6] truncate">
                    {selectedWidget.label}
                  </h4>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {(selectedWidget.id === 'sponsor_tv_widget' ||
                    selectedWidget.id === 'now_playing_tv' ||
                    selectedWidget.id === 'watch_party_tv') && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedWidget.id === 'sponsor_tv_widget') {
                          setIsSponsorModalOpen(true);
                        } else if (selectedWidget.id === 'now_playing_tv') {
                          setIsJukeboxDrawerOpen(true);
                        } else {
                          setIsWatchPartyModalOpen(true);
                        }
                      }}
                      className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/40 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors"
                    >
                      {t.tvSponsorSystem.editWidgetBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      updateWidget(selectedWidget.id, {
                        visible: !selectedWidget.visible,
                      })
                    }
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border shrink-0 ${
                      selectedWidget.visible
                        ? 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40'
                        : 'bg-[#090A0F] text-[#A1A1AA] border-[#26262E]'
                    }`}
                  >
                    {selectedWidget.visible ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Visible</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Oculto</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Ajuste de Ancho Rápido (1/3, 1/2, 2/3, Completo) */}
              <div className="space-y-2">
                <div className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
                  Ancho del Bloque
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: '1/3', label: '1/3' },
                      { id: '1/2', label: '1/2' },
                      { id: '2/3', label: '2/3' },
                      { id: 'full', label: 'Full' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleApplyWidthPreset(selectedWidget.id, opt.id)
                      }
                      className={`min-h-[40px] rounded-xl text-xs font-mono-tabular font-bold border cursor-pointer transition-colors ${
                        selectedWidget.widthPreset === opt.id
                          ? 'bg-[#D9A05B] text-[#090A0F] border-[#D9A05B]'
                          : 'bg-[#090A0F] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Coordenadas & Altura */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono-tabular text-[#A1A1AA]">
                    <span>POSICIÓN X</span>
                    <span className="text-[#F4F4F6]">{selectedWidget.x}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, 100 - selectedWidget.width)}
                    value={selectedWidget.x}
                    onChange={(e) =>
                      updateWidget(selectedWidget.id, {
                        x: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#D9A05B] cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono-tabular text-[#A1A1AA]">
                    <span>POSICIÓN Y</span>
                    <span className="text-[#F4F4F6]">{selectedWidget.y}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, 100 - selectedWidget.height)}
                    value={selectedWidget.y}
                    onChange={(e) =>
                      updateWidget(selectedWidget.id, {
                        y: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#D9A05B] cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono-tabular text-[#A1A1AA]">
                    <span>ANCHO %</span>
                    <span className="text-[#F4F4F6]">
                      {selectedWidget.width}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={98}
                    value={selectedWidget.width}
                    onChange={(e) =>
                      updateWidget(selectedWidget.id, {
                        width: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#D9A05B] cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono-tabular text-[#A1A1AA]">
                    <span>ALTO %</span>
                    <span className="text-[#F4F4F6]">
                      {selectedWidget.height}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={95}
                    value={selectedWidget.height}
                    onChange={(e) =>
                      updateWidget(selectedWidget.id, {
                        height: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#D9A05B] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Lista de Visibilidad de los 7 Widgets + Botón ✏️ Editar en Patrocinador Local TV */}
          <div className="bg-[#14151D] border border-[#26262E] rounded-3xl p-5 shadow-2xl space-y-3">
            <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#A1A1AA]">
              Visibilidad de los {draftConfig.widgets.length} Widgets (
              {draftConfig.widgets.filter((w) => w.visible).length}/
              {draftConfig.widgets.length} activos)
            </div>
            <div className="space-y-2">
              {draftConfig.widgets.map((w) => {
                const accent = WIDGET_ACCENT[w.id];
                const Icon = accent.icon;
                const isSelected = selectedWidgetId === w.id;
                const isSponsorWidget = w.id === 'sponsor_tv_widget';

                return (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWidgetId(w.id)}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#090A0F] border-[#D9A05B]'
                        : 'bg-[#090A0F]/60 border-[#26262E] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${accent.text}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F4F4F6] truncate">
                          {w.label}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#71717A]">
                          ({w.x}%, {w.y}%) · {w.width}% × {w.height}%
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateWidget(w.id, { visible: !w.visible });
                        }}
                        title={
                          w.visible
                            ? 'Ocultar widget en TV'
                            : 'Mostrar widget en TV'
                        }
                        className={`min-h-[34px] min-w-[34px] rounded-xl border flex items-center justify-center cursor-pointer shrink-0 ${
                          w.visible
                            ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
                            : 'bg-[#14151D] border-[#26262E] text-[#71717A]'
                        }`}
                      >
                        {w.visible ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {(isSponsorWidget ||
                        w.id === 'now_playing_tv' ||
                        w.id === 'watch_party_tv') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedWidgetId(w.id);
                            if (isSponsorWidget) {
                              setIsSponsorModalOpen(true);
                            } else if (w.id === 'now_playing_tv') {
                              setIsJukeboxDrawerOpen(true);
                            } else {
                              setIsWatchPartyModalOpen(true);
                            }
                          }}
                          className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/40 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors shrink-0"
                        >
                          {t.tvSponsorSystem.editWidgetBtn}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN INFERIOR: HISTÓRICO DE CONFIGURACIONES (CONTROL DE VERSIONES)
         ===================================================================== */}
      <section className="bg-[#14151D] border border-[#26262E] rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div>
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
              CONTROL DE VERSIONES TV · PERFILES GUARDADOS
            </span>
            <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-1">
              Histórico de Configuraciones ({history.length})
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Guarda versiones por televisor, horario o evento especial y aplícalas en vivo con un solo clic.
            </p>
          </div>

          <form
            onSubmit={handleSaveToHistory}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto"
          >
            <input
              type="text"
              placeholder='Ej. TV Principal 65" Sala de Espera'
              value={profileNameInput}
              onChange={(e) => setProfileNameInput(e.target.value)}
              className="min-h-[48px] sm:w-72 px-4 py-2.5 text-sm bg-[#090A0F] border border-[#26262E] focus:border-[#D9A05B] rounded-xl text-[#F4F4F6] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#090A0F] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-colors"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>
                {editingHistoryId
                  ? 'Guardar Cambios de Perfil'
                  : 'Guardar Configuración Actual'}
              </span>
            </button>
            {editingHistoryId && (
              <button
                type="button"
                onClick={() => {
                  setEditingHistoryId(null);
                  setProfileNameInput('');
                }}
                className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#090A0F] border border-[#26262E] text-xs font-semibold text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </form>
        </div>

        {/* Lista de Perfiles Guardados */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {history.map((entry) => {
            const isActiveOnTv = activeConfigId === entry.id;
            const visibleCount = entry.config.widgets.filter(
              (w) => w.visible
            ).length;

            return (
              <article
                key={entry.id}
                className={`p-5 rounded-2xl border-2 flex flex-col justify-between gap-4 transition-all ${
                  isActiveOnTv
                    ? 'bg-[#090A0F] border-[#22C55E] shadow-[0_0_24px_rgba(34,197,94,0.16)]'
                    : 'bg-[#090A0F]/80 border-[#26262E] hover:border-[#D9A05B]/45'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#D9A05B]/15 border border-[#D9A05B]/40 text-[#D9A05B] font-mono-tabular text-xs font-bold">
                        {entry.config.screenSize}&quot;
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#14151D] border border-[#26262E] text-[#A1A1AA] font-mono-tabular text-[10px]">
                        {entry.config.orientation === 'portrait_9_16'
                          ? '9:16 Vertical'
                          : '16:9 Horiz.'}
                      </span>
                    </div>

                    {isActiveOnTv && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#22C55E] text-[#090A0F] font-mono-tabular text-[10px] font-bold uppercase">
                        ACTIVA EN TV
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-display text-lg font-bold text-[#F4F4F6]">
                      {entry.name}
                    </h4>
                    <div className="text-[11px] font-mono-tabular text-[#A1A1AA] mt-0.5">
                      Guardado: {entry.createdAtLabel}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-[#71717A]">
                    <span>Escala {Math.round(entry.config.uiScale * 100)}%</span>
                    <span>•</span>
                    <span>Overscan {entry.config.overscanPx}px</span>
                    <span>•</span>
                    <span>
                      {visibleCount}/{entry.config.widgets.length} widgets
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#26262E]">
                  <button
                    type="button"
                    onClick={() => handleApplyHistoryEntry(entry)}
                    className={`flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isActiveOnTv
                        ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                        : 'bg-[#22C55E] hover:bg-[#16A34A] text-[#090A0F]'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>{isActiveOnTv ? 'Reaplicar' : 'Aplicar en TV'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEditHistoryEntry(entry)}
                    title="Editar perfil en el lienzo"
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#F4F4F6] flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#D9A05B]" />
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDuplicateHistoryEntry(entry)}
                    title="Duplicar perfil"
                    className="min-h-[42px] min-w-[42px] rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#D9A05B] text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={history.length <= 1}
                    onClick={() => handleDeleteHistoryEntry(entry.id)}
                    title="Eliminar del histórico"
                    className="min-h-[42px] min-w-[42px] rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#EF4444]/60 text-[#A1A1AA] hover:text-[#EF4444] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Ventana Emergente de Edición del Widget de Patrocinador en Pantalla TV */}
      {(() => {
        const sponsorWidget = draftConfig.widgets.find(
          (w) => w.id === 'sponsor_tv_widget'
        );
        return (
          <SponsorTvWidgetModal
            isOpen={isSponsorModalOpen}
            initialWidthPercent={sponsorWidget?.width ?? 48}
            initialHeightPercent={sponsorWidget?.height ?? 17}
            onClose={() => setIsSponsorModalOpen(false)}
            onSaveDimensionsAndRefresh={({
              widthPercent,
              heightPercent,
              toastMessage,
            }) => {
              const nextWidgets = draftConfig.widgets.map((w) => {
                if (w.id !== 'sponsor_tv_widget') return w;
                const clampedW = Math.max(
                  15,
                  Math.min(98, Math.round(widthPercent))
                );
                const clampedH = Math.max(
                  8,
                  Math.min(95, Math.round(heightPercent))
                );
                return {
                  ...w,
                  visible: true,
                  width: clampedW,
                  height: clampedH,
                  x: Math.max(0, Math.min(100 - clampedW, w.x)),
                  y: Math.max(0, Math.min(100 - clampedH, w.y)),
                  widthPreset: inferWidthPreset(clampedW),
                };
              });
              const updatedDraft: TvLayoutConfig = {
                ...draftConfig,
                widgets: nextWidgets,
                updatedAtIso: new Date().toISOString(),
              };
              setDraftConfig(updatedDraft);
              saveActiveTvConfig(updatedDraft);
              showFeedback(toastMessage);
            }}
          />
        );
      })()}

      {/* Cajón / Modal de Edición en Vivo de La Rockola VIP (Widget #8) */}
      <JukeboxDrawer
        isOpen={isJukeboxDrawerOpen}
        onClose={() => setIsJukeboxDrawerOpen(false)}
        isBarberOrAdmin={true}
      />

      {/* Modal Gestor de Eventos Watch Party & Quiniela Deportiva TV (Widget #9) */}
      <WatchPartyManagerModal
        isOpen={isWatchPartyModalOpen}
        onClose={() => setIsWatchPartyModalOpen(false)}
      />
    </div>
  );
};
