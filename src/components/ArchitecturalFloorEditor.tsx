/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * EDITOR ARQUITECTÓNICO 2D · DRAG & DROP + GUÍAS LÁSER (±2%)
 * - Lienzo porcentual universal (0% a 100%) adaptable a laptop, tablet, móvil y TV.
 * - Estética de plano técnico oscuro (#0A0B0E) con cuadrícula radial CAD y selector
 *   de distribución perimetral (En "L", Rectangular, Espacio Abierto).
 * - Catálogo arrastrable de 9 elementos (Sillas de Barbero, Lavacabezas, Espejos LED,
 *   Sofá VIP, Plantas, Recepción POS, Pantalla TV, Entrada & Barber Pole, Barra Café).
 * - Motor Drag & Drop fluido con Pointer Events, Guías Láser ±2% (Snap-to-Align),
 *   redimensionamiento con tirador de esquina (↘), rotación (0°, 90°, 180°, 270°),
 *   duplicado rápido y botón "Aplicar tamaño a todas las sillas".
 * - En vista pública de clientes: muebles decorativos estáticos y Tarjeta Flotante
 *   Inteligente (ChairHoverCard) al pasar el mouse o tocar una silla de barbero.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Grid,
  Layers,
  Maximize2,
  Minus,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  Sliders,
  Sparkles,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import {
  ARCHITECTURAL_FLOORPLAN_STORAGE_KEY,
  ARCHITECTURAL_LAYOUT_SHAPE_STORAGE_KEY,
  DEFAULT_DOMINICAN_FLOORPLAN_ELEMENTS,
  FLOOR_CATALOG_ITEMS,
  type FloorCatalogItem,
  type FloorChairStatus,
  type FloorElement,
  type FloorElementType,
  type FloorLayoutShape,
  type LaserGuide,
} from '../types/floorplan';
import { CHAIR_STATUS_META, FloorElementRender } from './FloorElementRender';
import { ChairHoverCard } from './ChairHoverCard';
import type { FloorChairItem, FloorZoneLabel } from './FuturisticFloorPlan';
import { useLanguage } from '../context/LanguageContext';
import {
  SaveButton,
  UnsavedChangesPrompt,
  triggerSaveToast,
} from './ui/SaveButton';
import { CloseButton } from './ui/CloseButton';
import {
  useAdTracker,
  useLiveTvSponsorAd,
  isSafeExternalOrAnchorUrl,
} from './SponsoredMonetizationModule';

export interface ArchitecturalFloorEditorProps {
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
  onAddChairFromEditor?: (newChair: FloorChairItem) => void;
  onDeleteChairFromEditor?: (chairId: string) => void;
  onResetFloorPlan?: () => void;
  compact?: boolean;
}

const SNAP_THRESHOLD_PERCENT = 2.0;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function loadArchitecturalElements(): FloorElement[] {
  try {
    const raw = localStorage.getItem(ARCHITECTURAL_FLOORPLAN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((el: FloorElement) =>
          el.type === 'tv' && el.heightPercent < 9
            ? {
                ...el,
                widthPercent: Math.max(el.widthPercent, 18),
                heightPercent: Math.max(el.heightPercent, 10.5),
              }
            : el
        );
      }
    }
  } catch {}
  return DEFAULT_DOMINICAN_FLOORPLAN_ELEMENTS;
}

export function saveArchitecturalElements(elements: FloorElement[]): void {
  try {
    localStorage.setItem(
      ARCHITECTURAL_FLOORPLAN_STORAGE_KEY,
      JSON.stringify(elements)
    );
    window.dispatchEvent(new Event('rd-architectural-floorplan-updated'));
  } catch {}
}

export function loadArchitecturalShape(): FloorLayoutShape {
  try {
    const raw = localStorage.getItem(ARCHITECTURAL_LAYOUT_SHAPE_STORAGE_KEY);
    if (raw === 'l_shape' || raw === 'rectangular' || raw === 'open_space') {
      return raw;
    }
  } catch {}
  return 'l_shape';
}

export const ArchitecturalFloorEditor: React.FC<ArchitecturalFloorEditorProps> = ({
  chairs,
  mode,
  selectedChairId,
  activeBarberChairId,
  watchedChairIds = [],
  pulsingChairStatus = {},
  appointmentsCountByChair = {},
  allowToggleEditInClientMode = false,
  onSelectChair,
  onToggleWatchChair,
  onCycleChairStatus,
  onMoveChair,
  onAddChairFromEditor,
  onDeleteChairFromEditor,
  onResetFloorPlan,
  compact = false,
}) => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const hoverCloseTimeoutRef = useRef<number | null>(null);

  // Modo edición activo por defecto en vista Admin, o conmutable con botón "✏️ Editar Plano"
  const [isEditing, setIsEditing] = useState<boolean>(mode === 'admin');
  useEffect(() => {
    setIsEditing(mode === 'admin');
  }, [mode]);

  const [layoutShape, setLayoutShape] = useState<FloorLayoutShape>(() =>
    loadArchitecturalShape()
  );

  const [elements, setElements] = useState<FloorElement[]>(() =>
    loadArchitecturalElements()
  );

  // Estado Dirty (cambios pendientes sin confirmar con "Guardar Plano") y snapshot de respaldo
  const [isFloorDirty, setIsFloorDirty] = useState<boolean>(false);
  const [unsavedPromptOpen, setUnsavedPromptOpen] = useState<boolean>(false);
  const savedSnapshotRef = useRef<{
    elements: FloorElement[];
    shape: FloorLayoutShape;
  }>({
    elements: loadArchitecturalElements(),
    shape: loadArchitecturalShape(),
  });

  // Elemento seleccionado en modo edición
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    null
  );

  // Silla activa en Hover / Tap para mostrar ChairHoverCard en vista pública
  const [hoveredChairId, setHoveredChairId] = useState<string | null>(null);

  // Pantalla TV activa en Hover / Tap para mostrar Tarjeta Ampliada del Anuncio en vista pública
  const [hoveredTvElementId, setHoveredTvElementId] = useState<string | null>(
    null
  );
  const tvHoverCloseTimeoutRef = useRef<number | null>(null);
  const trackedTvImpressionRefs = useRef<Set<string>>(new Set());
  const { activeAd } = useLiveTvSponsorAd();
  const { trackImpression, trackClick } = useAdTracker();

  const openTvAdPopup = (tvElementId: string) => {
    if (tvHoverCloseTimeoutRef.current) {
      window.clearTimeout(tvHoverCloseTimeoutRef.current);
      tvHoverCloseTimeoutRef.current = null;
    }
    setHoveredChairId(null);
    setHoveredTvElementId(tvElementId);
    if (activeAd && !trackedTvImpressionRefs.current.has(activeAd.id)) {
      trackedTvImpressionRefs.current.add(activeAd.id);
      trackImpression(activeAd.id);
    }
  };

  const scheduleCloseTvAdPopup = () => {
    if (tvHoverCloseTimeoutRef.current) {
      window.clearTimeout(tvHoverCloseTimeoutRef.current);
    }
    tvHoverCloseTimeoutRef.current = window.setTimeout(() => {
      setHoveredTvElementId(null);
    }, 260);
  };

  // Estado de interacción Pointer (Drag o Resize)
  const [interactionState, setInteractionState] = useState<{
    mode: 'drag' | 'resize';
    elementId: string;
    startClientX: number;
    startClientY: number;
    initialXPercent: number;
    initialYPercent: number;
    initialWidthPercent: number;
    initialHeightPercent: number;
  } | null>(null);

  // Guías láser activas (±2%)
  const [laserGuides, setLaserGuides] = useState<LaserGuide[]>([]);
  const [isAlignedSnap, setIsAlignedSnap] = useState<boolean>(false);
  const [uniformSavedToast, setUniformSavedToast] = useState<boolean>(false);

  // Escuchar cambios de otras instancias del plano en la misma pantalla
  useEffect(() => {
    const handleStorageSync = () => {
      if (!interactionState) {
        setElements(loadArchitecturalElements());
        setLayoutShape(loadArchitecturalShape());
      }
    };
    window.addEventListener(
      'rd-architectural-floorplan-updated',
      handleStorageSync
    );
    return () => {
      window.removeEventListener(
        'rd-architectural-floorplan-updated',
        handleStorageSync
      );
    };
  }, [interactionState]);

  // Sincronizar sillas en vivo (chairs de App.tsx) dentro de los elementos del plano
  const mergedElements = useMemo<FloorElement[]>(() => {
    const nonChairElements = elements.filter((el) => el.type !== 'chair');
    const existingChairElements = elements.filter((el) => el.type === 'chair');

    const syncedChairs: FloorElement[] = chairs.map((liveChair, idx) => {
      const existing = existingChairElements.find(
        (el) =>
          el.id === liveChair.id || el.barber?.chairId === liveChair.id
      );

      const defaultTemplate =
        DEFAULT_DOMINICAN_FLOORPLAN_ELEMENTS.find(
          (d) => d.id === liveChair.id
        ) || DEFAULT_DOMINICAN_FLOORPLAN_ELEMENTS.find((d) => d.type === 'chair');

      const xPercent = existing ? existing.xPercent : liveChair.x;
      const yPercent = existing ? existing.yPercent : liveChair.y;
      const widthPercent =
        existing?.widthPercent || defaultTemplate?.widthPercent || 11.5;
      const heightPercent =
        existing?.heightPercent || defaultTemplate?.heightPercent || 16.5;
      const rotation =
        existing?.rotation !== undefined
          ? existing.rotation
          : defaultTemplate?.rotation || 0;

      const defaultBarberMeta = defaultTemplate?.barber;
      const appointmentsToday =
        appointmentsCountByChair[liveChair.id] ??
        existing?.barber?.appointmentsToday ??
        defaultBarberMeta?.appointmentsToday ??
        6 + (idx % 4);

      return {
        id: liveChair.id,
        type: 'chair',
        label: `Silla #0${liveChair.number}`,
        xPercent,
        yPercent,
        widthPercent,
        heightPercent,
        rotation,
        barber: {
          chairId: liveChair.id,
          chairNumber: liveChair.number,
          barberName: liveChair.barberName,
          nickname: liveChair.nickname,
          specialty: liveChair.specialty,
          rating: existing?.barber?.rating || defaultBarberMeta?.rating || 4.9,
          status: liveChair.status,
          estimatedFreeTime:
            liveChair.status === 'libre'
              ? 'Disponible ahora'
              : existing?.barber?.estimatedFreeTime ||
                defaultBarberMeta?.estimatedFreeTime ||
                '2:30 PM',
          appointmentsToday,
          positionDescription:
            existing?.barber?.positionDescription ||
            defaultBarberMeta?.positionDescription ||
            `Estación #0${liveChair.number} • Frente a Espejo LED`,
        },
      };
    });

    return [...nonChairElements, ...syncedChairs];
  }, [elements, chairs, appointmentsCountByChair]);

  const persistElements = (next: FloorElement[], markDirty = true) => {
    setElements(next);
    saveArchitecturalElements(next);
    if (markDirty) {
      setIsFloorDirty(true);
    }
  };

  const handleSelectShape = (shape: FloorLayoutShape, markDirty = true) => {
    setLayoutShape(shape);
    if (markDirty) {
      setIsFloorDirty(true);
    }
    try {
      localStorage.setItem(ARCHITECTURAL_LAYOUT_SHAPE_STORAGE_KEY, shape);
      window.dispatchEvent(new Event('rd-architectural-floorplan-updated'));
    } catch {}
  };

  const handleCommitSaveFloorPlan = () => {
    saveArchitecturalElements(mergedElements);
    try {
      localStorage.setItem(ARCHITECTURAL_LAYOUT_SHAPE_STORAGE_KEY, layoutShape);
      window.dispatchEvent(new Event('rd-architectural-floorplan-updated'));
    } catch {}
    mergedElements.forEach((el) => {
      if (el.type === 'chair' && onMoveChair) {
        onMoveChair(el.id, Math.round(el.xPercent), Math.round(el.yPercent));
      }
    });
    savedSnapshotRef.current = {
      elements: mergedElements,
      shape: layoutShape,
    };
    setIsFloorDirty(false);
    setSelectedElementId(null);
    if (mode !== 'admin') {
      window.setTimeout(() => {
        setIsEditing(false);
      }, 650);
    }
  };

  const handleRequestCloseEditor = () => {
    if (isFloorDirty) {
      setUnsavedPromptOpen(true);
      return;
    }
    setIsEditing(false);
    setSelectedElementId(null);
  };

  // ===========================================================================
  // CÁLCULO DE GUÍAS LÁSER (±2% SNAP-TO-ALIGN)
  // ===========================================================================
  const computeSnappedPosition = (
    activeEl: FloorElement,
    rawX: number,
    rawY: number
  ): {
    snappedX: number;
    snappedY: number;
    guides: LaserGuide[];
    aligned: boolean;
  } => {
    const guides: LaserGuide[] = [];
    let snappedX = rawX;
    let snappedY = rawY;
    let alignedX = false;
    let alignedY = false;

    const others = mergedElements.filter((el) => el.id !== activeEl.id);

    // 1. Verificar alineación con centros y bordes de otros elementos
    for (const other of others) {
      // Centro X con Centro X
      if (Math.abs(rawX - other.xPercent) <= SNAP_THRESHOLD_PERCENT) {
        snappedX = other.xPercent;
        alignedX = true;
        guides.push({
          id: `laser-x-${other.id}`,
          axis: 'x',
          percent: other.xPercent,
          color: other.type === activeEl.type ? 'gold' : 'cyan',
          label: `Alineado X ${round1(other.xPercent)}%`,
        });
        break;
      }

      // Borde izquierdo o derecho
      const activeLeft = rawX - activeEl.widthPercent / 2;
      const otherLeft = other.xPercent - other.widthPercent / 2;
      if (Math.abs(activeLeft - otherLeft) <= SNAP_THRESHOLD_PERCENT) {
        snappedX = otherLeft + activeEl.widthPercent / 2;
        alignedX = true;
        guides.push({
          id: `laser-edge-x-${other.id}`,
          axis: 'x',
          percent: otherLeft,
          color: 'cyan',
          label: `Borde X ${round1(otherLeft)}%`,
        });
        break;
      }
    }

    // Eje central X del plano (50%)
    if (!alignedX && Math.abs(rawX - 50) <= SNAP_THRESHOLD_PERCENT) {
      snappedX = 50;
      alignedX = true;
      guides.push({
        id: 'laser-center-x',
        axis: 'x',
        percent: 50,
        color: 'gold',
        label: 'Eje Central X 50%',
      });
    }

    for (const other of others) {
      // Centro Y con Centro Y
      if (Math.abs(rawY - other.yPercent) <= SNAP_THRESHOLD_PERCENT) {
        snappedY = other.yPercent;
        alignedY = true;
        guides.push({
          id: `laser-y-${other.id}`,
          axis: 'y',
          percent: other.yPercent,
          color: other.type === activeEl.type ? 'gold' : 'cyan',
          label: `Alineado Y ${round1(other.yPercent)}%`,
        });
        break;
      }

      // Borde superior o inferior
      const activeTop = rawY - activeEl.heightPercent / 2;
      const otherTop = other.yPercent - other.heightPercent / 2;
      if (Math.abs(activeTop - otherTop) <= SNAP_THRESHOLD_PERCENT) {
        snappedY = otherTop + activeEl.heightPercent / 2;
        alignedY = true;
        guides.push({
          id: `laser-edge-y-${other.id}`,
          axis: 'y',
          percent: otherTop,
          color: 'cyan',
          label: `Borde Y ${round1(otherTop)}%`,
        });
        break;
      }
    }

    // Eje central Y del plano (50%)
    if (!alignedY && Math.abs(rawY - 50) <= SNAP_THRESHOLD_PERCENT) {
      snappedY = 50;
      alignedY = true;
      guides.push({
        id: 'laser-center-y',
        axis: 'y',
        percent: 50,
        color: 'gold',
        label: 'Eje Central Y 50%',
      });
    }

    return {
      snappedX: round1(snappedX),
      snappedY: round1(snappedY),
      guides,
      aligned: alignedX || alignedY,
    };
  };

  // ===========================================================================
  // EVENTOS POINTER: ARRASTRE FLUIDO Y REDIMENSIONAMIENTO DE ESQUINA (↘)
  // ===========================================================================
  const handleStartDragElement = (
    e: React.PointerEvent,
    element: FloorElement
  ) => {
    if (!isEditing) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedElementId(element.id);
    setHoveredChairId(null);

    setInteractionState({
      mode: 'drag',
      elementId: element.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialXPercent: element.xPercent,
      initialYPercent: element.yPercent,
      initialWidthPercent: element.widthPercent,
      initialHeightPercent: element.heightPercent,
    });
  };

  const handleStartResizeElement = (
    e: React.PointerEvent,
    element: FloorElement
  ) => {
    if (!isEditing) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedElementId(element.id);

    setInteractionState({
      mode: 'resize',
      elementId: element.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialXPercent: element.xPercent,
      initialYPercent: element.yPercent,
      initialWidthPercent: element.widthPercent,
      initialHeightPercent: element.heightPercent,
    });
  };

  const handlePointerMoveCanvas = (e: React.PointerEvent) => {
    if (!isEditing || !interactionState || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const activeEl = mergedElements.find(
      (el) => el.id === interactionState.elementId
    );
    if (!activeEl) return;

    const deltaXPercent =
      ((e.clientX - interactionState.startClientX) / rect.width) * 100;
    const deltaYPercent =
      ((e.clientY - interactionState.startClientY) / rect.height) * 100;

    if (interactionState.mode === 'drag') {
      const halfW = activeEl.widthPercent / 2;
      const halfH = activeEl.heightPercent / 2;
      const rawX = clamp(
        interactionState.initialXPercent + deltaXPercent,
        Math.max(4, halfW),
        Math.min(96, 100 - halfW)
      );
      const rawY = clamp(
        interactionState.initialYPercent + deltaYPercent,
        Math.max(5, halfH),
        Math.min(95, 100 - halfH)
      );

      const { snappedX, snappedY, guides, aligned } = computeSnappedPosition(
        activeEl,
        rawX,
        rawY
      );

      setLaserGuides(guides);
      setIsAlignedSnap(aligned);

      const nextElements = mergedElements.map((el) =>
        el.id === activeEl.id
          ? { ...el, xPercent: snappedX, yPercent: snappedY }
          : el
      );
      persistElements(nextElements);

      if (activeEl.type === 'chair' && onMoveChair) {
        onMoveChair(
          activeEl.id,
          Math.round(snappedX),
          Math.round(snappedY)
        );
      }
    } else if (interactionState.mode === 'resize') {
      // Escala proporcional con tirador de esquina (↘)
      const scaleDelta = (deltaXPercent + deltaYPercent) * 0.7;
      const ratio =
        interactionState.initialHeightPercent /
        Math.max(1, interactionState.initialWidthPercent);

      const nextWidth = round1(
        clamp(interactionState.initialWidthPercent + scaleDelta, 4.0, 38.0)
      );
      const nextHeight = round1(
        clamp(nextWidth * ratio, 3.5, 38.0)
      );

      const nextElements = mergedElements.map((el) =>
        el.id === activeEl.id
          ? { ...el, widthPercent: nextWidth, heightPercent: nextHeight }
          : el
      );
      persistElements(nextElements);
    }
  };

  const handlePointerUpCanvas = () => {
    if (interactionState) {
      setInteractionState(null);
      setLaserGuides([]);
      setIsAlignedSnap(false);
    }
  };

  // ===========================================================================
  // ACCIONES DEL CATÁLOGO: AÑADIR, ROTAR, DUPLICAR, ESCALAR, UNIFORMIZAR Y BORRAR
  // ===========================================================================
  const handleAddElementFromCatalog = (
    catalogItem: FloorCatalogItem,
    customX?: number,
    customY?: number
  ) => {
    const xPercent = round1(clamp(customX ?? 50, 10, 90));
    const yPercent = round1(clamp(customY ?? 50, 12, 88));

    if (catalogItem.type === 'chair') {
      const nextNum =
        chairs.length > 0 ? Math.max(...chairs.map((c) => c.number)) + 1 : 1;
      const newChairId = `chair-${Date.now()}`;
      const newChairItem: FloorChairItem = {
        id: newChairId,
        number: nextNum,
        barberName: `Barbero Estación #0${nextNum}`,
        nickname: `Barbero #0${nextNum}`,
        specialty: 'Skin Fade & Cerquillo a Navaja',
        status: 'libre',
        x: Math.round(xPercent),
        y: Math.round(yPercent),
      };

      const newElement: FloorElement = {
        id: newChairId,
        type: 'chair',
        label: `Silla #0${nextNum}`,
        xPercent,
        yPercent,
        widthPercent: catalogItem.defaultWidthPercent,
        heightPercent: catalogItem.defaultHeightPercent,
        rotation: catalogItem.defaultRotation,
        barber: {
          chairId: newChairId,
          chairNumber: nextNum,
          barberName: newChairItem.barberName,
          nickname: newChairItem.nickname,
          specialty: newChairItem.specialty,
          rating: 4.9,
          status: 'libre',
          estimatedFreeTime: 'Disponible ahora',
          appointmentsToday: 4,
          positionDescription: `Silla #0${nextNum} • Frente a Espejo LED`,
        },
      };

      persistElements([...mergedElements, newElement]);
      if (onAddChairFromEditor) {
        onAddChairFromEditor(newChairItem);
      }
      setSelectedElementId(newChairId);
      return;
    }

    const sameTypeCount =
      mergedElements.filter((el) => el.type === catalogItem.type).length + 1;

    const newElement: FloorElement = {
      id: `el-${catalogItem.type}-${Date.now()}`,
      type: catalogItem.type,
      label: `${catalogItem.shortLabel} #0${sameTypeCount}`,
      xPercent,
      yPercent,
      widthPercent: catalogItem.defaultWidthPercent,
      heightPercent: catalogItem.defaultHeightPercent,
      rotation: catalogItem.defaultRotation,
    };

    persistElements([...mergedElements, newElement]);
    setSelectedElementId(newElement.id);
  };

  const handleSetElementRotation = (elementId: string, angle: number) => {
    const normalized = ((angle % 360) + 360) % 360;
    const next = mergedElements.map((el) =>
      el.id === elementId ? { ...el, rotation: normalized } : el
    );
    persistElements(next);
  };

  const handleAdjustElementScale = (elementId: string, factor: number) => {
    const next = mergedElements.map((el) => {
      if (el.id !== elementId) return el;
      return {
        ...el,
        widthPercent: round1(clamp(el.widthPercent * factor, 3.8, 38)),
        heightPercent: round1(clamp(el.heightPercent * factor, 3.5, 38)),
      };
    });
    persistElements(next);
  };

  const handleDuplicateElement = (element: FloorElement) => {
    const offsetX = round1(clamp(element.xPercent + 8, 8, 92));
    const offsetY = round1(clamp(element.yPercent + 6, 8, 92));

    if (element.type === 'chair') {
      const nextNum =
        chairs.length > 0 ? Math.max(...chairs.map((c) => c.number)) + 1 : 1;
      const newChairId = `chair-${Date.now()}`;
      const newChairItem: FloorChairItem = {
        id: newChairId,
        number: nextNum,
        barberName: `Barbero Estación #0${nextNum}`,
        nickname: `Barbero #0${nextNum}`,
        specialty: element.barber?.specialty || 'Skin Fade & Cerquillo a Navaja',
        status: 'libre',
        x: Math.round(offsetX),
        y: Math.round(offsetY),
      };

      const clonedChair: FloorElement = {
        ...element,
        id: newChairId,
        label: `Silla #0${nextNum}`,
        xPercent: offsetX,
        yPercent: offsetY,
        barber: {
          chairId: newChairId,
          chairNumber: nextNum,
          barberName: newChairItem.barberName,
          nickname: newChairItem.nickname,
          specialty: newChairItem.specialty,
          rating: 4.9,
          status: 'libre',
          estimatedFreeTime: 'Disponible ahora',
          appointmentsToday: 5,
          positionDescription: `Silla #0${nextNum} • Frente a Espejo LED`,
        },
      };

      persistElements([...mergedElements, clonedChair]);
      if (onAddChairFromEditor) {
        onAddChairFromEditor(newChairItem);
      }
      setSelectedElementId(newChairId);
      return;
    }

    const sameTypeCount =
      mergedElements.filter((el) => el.type === element.type).length + 1;
    const baseName = element.label.replace(/\s*#\d+$/, '');
    const cloned: FloorElement = {
      ...element,
      id: `el-${element.type}-${Date.now()}`,
      label: `${baseName} #0${sameTypeCount}`,
      xPercent: offsetX,
      yPercent: offsetY,
    };

    persistElements([...mergedElements, cloned]);
    setSelectedElementId(cloned.id);
  };

  const handleDeleteElement = (element: FloorElement) => {
    if (element.type === 'chair') {
      const totalChairs = mergedElements.filter((e) => e.type === 'chair').length;
      if (totalChairs <= 1) return;
      if (onDeleteChairFromEditor) {
        onDeleteChairFromEditor(element.id);
      }
    }
    const next = mergedElements.filter((el) => el.id !== element.id);
    persistElements(next);
    if (selectedElementId === element.id) {
      setSelectedElementId(null);
    }
  };

  const handleApplySizeToAllChairs = () => {
    const referenceChair =
      mergedElements.find(
        (el) => el.id === selectedElementId && el.type === 'chair'
      ) || mergedElements.find((el) => el.type === 'chair');

    if (!referenceChair) return;

    const next = mergedElements.map((el) =>
      el.type === 'chair'
        ? {
            ...el,
            widthPercent: referenceChair.widthPercent,
            heightPercent: referenceChair.heightPercent,
          }
        : el
    );
    persistElements(next);
    setUniformSavedToast(true);
    window.setTimeout(() => setUniformSavedToast(false), 2200);
  };

  const handleResetToDefaultDominicanPlan = () => {
    persistElements(DEFAULT_DOMINICAN_FLOORPLAN_ELEMENTS);
    handleSelectShape('l_shape');
    setSelectedElementId(null);
    if (onResetFloorPlan) {
      onResetFloorPlan();
    }
  };

  const nextStatusOf = (s: FloorChairStatus): FloorChairStatus =>
    s === 'libre' ? 'ocupado' : s === 'ocupado' ? 'fuera' : 'libre';

  const selectedElement = useMemo(
    () => mergedElements.find((el) => el.id === selectedElementId) || null,
    [mergedElements, selectedElementId]
  );

  const hoveredChairElement = useMemo(
    () =>
      mergedElements.find(
        (el) => el.id === hoveredChairId && el.type === 'chair'
      ) || null,
    [mergedElements, hoveredChairId]
  );

  // Detectar el espejo más cercano a una silla para enriquecer la descripción de posición
  const getNearestMirrorLabel = (chairEl: FloorElement): string => {
    const mirrors = mergedElements.filter((el) => el.type === 'mirror');
    if (mirrors.length === 0) return 'Frente a Espejo LED';
    let best = mirrors[0];
    let bestDist = Infinity;
    for (const m of mirrors) {
      const dist = Math.hypot(
        m.xPercent - chairEl.xPercent,
        m.yPercent - chairEl.yPercent
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = m;
      }
    }
    return `Frente a ${best.label}`;
  };

  const openHoverCard = (chairId: string) => {
    if (isEditing || mode === 'tv') return;
    if (hoverCloseTimeoutRef.current) {
      window.clearTimeout(hoverCloseTimeoutRef.current);
      hoverCloseTimeoutRef.current = null;
    }
    setHoveredChairId(chairId);
  };

  const scheduleCloseHoverCard = () => {
    if (hoverCloseTimeoutRef.current) {
      window.clearTimeout(hoverCloseTimeoutRef.current);
    }
    hoverCloseTimeoutRef.current = window.setTimeout(() => {
      setHoveredChairId(null);
    }, 190);
  };

  // Drag & Drop HTML5 desde la barra de catálogo hacia el lienzo
  const handleDropCatalogItemOnCanvas = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isEditing || !canvasRef.current) return;
    e.preventDefault();
    const catalogType = e.dataTransfer.getData(
      'application/x-barber-floor-item'
    ) as FloorElementType;
    if (!catalogType) return;

    const item = FLOOR_CATALOG_ITEMS.find((c) => c.type === catalogType);
    if (!item) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const dropX = ((e.clientX - rect.left) / rect.width) * 100;
    const dropY = ((e.clientY - rect.top) / rect.height) * 100;

    handleAddElementFromCatalog(item, dropX, dropY);
  };

  return (
    <div className="space-y-3.5">
      {/* =====================================================================
          BARRA SUPERIOR DE CONTROLES DEL PLANO ARQUITECTÓNICO 2D (SOLO ADMIN)
         ===================================================================== */}
      {!compact && (mode === 'admin' || isEditing) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#0D0E14] border border-[#26262E]">
          {/* Izquierda: Estado del plano y selector de forma perimetral */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#14151D] border border-[#D9A05B]/40 text-[11px] font-mono-tabular font-bold text-[#D9A05B]">
              <Grid className="w-3.5 h-3.5" />
              <span>
                {isEditing
                  ? 'CAD 2D · GUÍAS LÁSER ±2% ACTIVAS'
                  : 'VISTA INTERACTIVA EN VIVO'}
              </span>
            </span>

            {isEditing && (
              <div className="flex items-center gap-1 bg-[#090A0F] p-1 rounded-xl border border-[#26262E]">
                {(
                  [
                    { id: 'l_shape', label: 'Planta en "L"' },
                    { id: 'rectangular', label: 'Rectangular' },
                    { id: 'open_space', label: 'Espacio Abierto' },
                  ] as const
                ).map((shapeOpt) => (
                  <button
                    key={shapeOpt.id}
                    type="button"
                    onClick={() => handleSelectShape(shapeOpt.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                      layoutShape === shapeOpt.id
                        ? 'bg-[#D9A05B] text-[#090A0F] font-bold'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                    }`}
                  >
                    {shapeOpt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Derecha: Botón Global Uniformizar Sillas, Restaurar y Toggle "✏️ Editar Plano" */}
          <div className="flex flex-wrap items-center gap-2">
            {isEditing && (
              <>
                <button
                  type="button"
                  onClick={handleApplySizeToAllChairs}
                  title="Aplica el ancho y alto de la silla actual a todas las sillas del plano"
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#14151D] hover:bg-[#D9A05B]/15 border border-[#D9A05B]/45 text-[11px] font-semibold text-[#D9A05B] flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>
                    {uniformSavedToast
                      ? '¡Tamaño aplicado a todas!'
                      : 'Aplicar tamaño a todas las sillas'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleResetToDefaultDominicanPlan}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#090A0F] hover:bg-[#14151D] border border-[#26262E] hover:border-[#D9A05B]/50 text-[11px] font-semibold text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#D9A05B]" />
                  <span>Restaurar Plano RD</span>
                </button>

                {/* Botón Estándar "Guardar Plano" (Persiste coordenadas %, tamaños, rotaciones y mobiliario) */}
                <SaveButton
                  label={t.saveSystem.saveFloorPlan}
                  size="sm"
                  isDirty={isFloorDirty}
                  toastMessage={t.saveSystem.toastFloorSaved}
                  onSave={handleCommitSaveFloorPlan}
                />

                {mode !== 'admin' && (
                  <CloseButton
                    onClick={handleRequestCloseEditor}
                    label={t.nav.close}
                  />
                )}
              </>
            )}

            {!isEditing &&
              (mode === 'admin' || (allowToggleEditInClientMode && mode !== 'client')) &&
              mode !== 'tv' && (
                <button
                  type="button"
                  onClick={() => {
                    savedSnapshotRef.current = {
                      elements: mergedElements,
                      shape: layoutShape,
                    };
                    setIsFloorDirty(false);
                    setIsEditing(true);
                    setSelectedElementId(null);
                    setHoveredChairId(null);
                  }}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all bg-[#14151D] hover:bg-[#D9A05B]/20 text-[#D9A05B] border border-[#D9A05B]/50"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>✏️ Editar Plano</span>
                </button>
              )}
          </div>
        </div>
      )}

      {/* Modal de Protección contra pérdida de cambios sin guardar en el Editor 2D */}
      <UnsavedChangesPrompt
        isOpen={unsavedPromptOpen}
        onKeepEditing={() => setUnsavedPromptOpen(false)}
        onDiscardAndClose={() => {
          const snap = savedSnapshotRef.current;
          persistElements(snap.elements, false);
          handleSelectShape(snap.shape, false);
          snap.elements.forEach((el) => {
            if (el.type === 'chair' && onMoveChair) {
              onMoveChair(
                el.id,
                Math.round(el.xPercent),
                Math.round(el.yPercent)
              );
            }
          });
          setIsFloorDirty(false);
          setUnsavedPromptOpen(false);
          setIsEditing(false);
          setSelectedElementId(null);
        }}
        onSaveAndClose={() => {
          handleCommitSaveFloorPlan();
          triggerSaveToast(t.saveSystem.toastFloorSaved);
          setUnsavedPromptOpen(false);
          setIsEditing(false);
        }}
      />

      {/* =====================================================================
          CATÁLOGO DE MOBILIARIO ARRASTRABLE (VISIBLE EN MODO "✏️ EDITAR PLANO")
         ===================================================================== */}
      {isEditing && !compact && (
        <div className="p-3.5 rounded-2xl bg-[#0D0E14] border border-[#D9A05B]/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#D9A05B]" />
              <span className="text-xs font-bold text-[#F4F4F6]">
                Catálogo Arquitectónico Arrastrable (Clic o Arrastrar al Plano)
              </span>
            </div>
            <span className="text-[11px] text-[#A1A1AA]">
              Alineación láser automática dentro de{' '}
              <strong className="text-[#D9A05B]">±2%</strong> • Selección con
              rotación y escala
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-2">
            {FLOOR_CATALOG_ITEMS.map((item) => {
              const isWorkstation = item.category === 'workstation';
              return (
                <button
                  key={item.type}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      'application/x-barber-floor-item',
                      item.type
                    );
                  }}
                  onClick={() => handleAddElementFromCatalog(item)}
                  title={`${item.name}: ${item.description}`}
                  className={`group p-2.5 rounded-xl border text-left transition-all cursor-grab active:cursor-grabbing flex flex-col justify-between gap-1.5 ${
                    isWorkstation
                      ? 'bg-[#14151D] border-[#D9A05B]/50 hover:border-[#D9A05B] hover:bg-[#D9A05B]/10'
                      : 'bg-[#090A0F] border-[#26262E] hover:border-[#D9A05B]/60 hover:bg-[#14151D]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-base leading-none">
                      {item.badgeEmoji}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#090A0F] border border-[#27272A] text-[9px] font-mono-tabular text-[#D9A05B] group-hover:bg-[#D9A05B] group-hover:text-[#090A0F] font-bold transition-colors">
                      + Añadir
                    </span>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#F4F4F6] truncate">
                      {item.shortLabel}
                    </div>
                    <div className="text-[9.5px] text-[#A1A1AA] truncate">
                      {isWorkstation ? 'Estación' : 'Arquitectura'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          BARRA INSPECTORA DEL ELEMENTO SELECCIONADO (MODO EDICIÓN)
         ===================================================================== */}
      {isEditing && selectedElement && !compact && (
        <div className="px-3.5 py-2.5 rounded-2xl bg-[#14151D] border border-[#D9A05B] flex flex-wrap items-center justify-between gap-3 shadow-[0_0_20px_rgba(217,160,91,0.15)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded-md bg-[#D9A05B] text-[#090A0F] font-mono-tabular text-[10px] font-extrabold uppercase">
              SELECCIONADO
            </span>
            <input
              type="text"
              value={selectedElement.label}
              onChange={(e) => {
                const val = e.target.value;
                persistElements(
                  mergedElements.map((el) =>
                    el.id === selectedElement.id ? { ...el, label: val } : el
                  )
                );
              }}
              aria-label="Editar etiqueta del elemento"
              className="px-2.5 py-1 rounded-lg bg-[#090A0F] border border-[#26262E] focus:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] w-36 sm:w-44"
            />
            <span className="text-[11px] font-mono-tabular text-[#A1A1AA] hidden sm:inline">
              X: <strong className="text-[#D9A05B]">{round1(selectedElement.xPercent)}%</strong>{' '}
              • Y: <strong className="text-[#D9A05B]">{round1(selectedElement.yPercent)}%</strong>{' '}
              • Tam:{' '}
              <strong className="text-[#F4F4F6]">
                {round1(selectedElement.widthPercent)}%×{round1(selectedElement.heightPercent)}%
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Botones directos de Rotación: 0°, 90°, 180°, 270° */}
            <div className="flex items-center gap-1 bg-[#090A0F] p-1 rounded-xl border border-[#26262E]">
              {[0, 90, 180, 270].map((deg) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() =>
                    handleSetElementRotation(selectedElement.id, deg)
                  }
                  className={`px-2 py-1 rounded-lg font-mono-tabular text-[10px] font-bold cursor-pointer transition-colors ${
                    selectedElement.rotation === deg
                      ? 'bg-[#D9A05B] text-[#090A0F]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                  }`}
                >
                  {deg}°
                </button>
              ))}
            </div>

            {/* Escala (- / +) */}
            <div className="flex items-center gap-1 bg-[#090A0F] p-1 rounded-xl border border-[#26262E]">
              <button
                type="button"
                onClick={() =>
                  handleAdjustElementScale(selectedElement.id, 0.9)
                }
                title="Reducir tamaño (-10%)"
                className="w-7 h-7 rounded-lg hover:bg-[#14151D] text-[#E4E4E7] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-mono-tabular text-[#A1A1AA] px-1">
                Escala
              </span>
              <button
                type="button"
                onClick={() =>
                  handleAdjustElementScale(selectedElement.id, 1.1)
                }
                title="Aumentar tamaño (+10%)"
                className="w-7 h-7 rounded-lg hover:bg-[#14151D] text-[#E4E4E7] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Duplicar */}
            <button
              type="button"
              onClick={() => handleDuplicateElement(selectedElement)}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#090A0F] hover:bg-[#D9A05B]/15 border border-[#26262E] hover:border-[#D9A05B] text-[11px] font-semibold text-[#F4F4F6] flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#D9A05B]" />
              <span>Duplicar</span>
            </button>

            {/* Cambiar Estado si es Silla */}
            {selectedElement.type === 'chair' &&
              selectedElement.barber &&
              onCycleChairStatus && (
                <button
                  type="button"
                  onClick={() =>
                    onCycleChairStatus(
                      selectedElement.id,
                      nextStatusOf(selectedElement.barber!.status)
                    )
                  }
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#090A0F] border border-[#D9A05B]/50 text-[11px] font-mono-tabular font-bold text-[#D9A05B] cursor-pointer"
                >
                  Estado:{' '}
                  {CHAIR_STATUS_META[selectedElement.barber.status].label} ↻
                </button>
              )}

            {/* Eliminar */}
            <button
              type="button"
              onClick={() => handleDeleteElement(selectedElement)}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/40 text-[11px] font-semibold text-[#EF4444] flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          LIENZO ARQUITECTÓNICO 2D (SISTEMA PORCENTUAL UNIVERSAL 0% - 100%)
         ===================================================================== */}
      <div
        ref={canvasRef}
        onPointerMove={handlePointerMoveCanvas}
        onPointerUp={handlePointerUpCanvas}
        onPointerCancel={handlePointerUpCanvas}
        onDragOver={(e) => {
          if (isEditing) e.preventDefault();
        }}
        onDrop={handleDropCatalogItemOnCanvas}
        onClick={() => {
          if (isEditing) setSelectedElementId(null);
          else {
            setHoveredChairId(null);
            setHoveredTvElementId(null);
          }
        }}
        className={`barber-floor-canvas relative rounded-2xl bg-[#0A0B0E] bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:20px_20px] border transition-colors select-none overflow-hidden ${
          isEditing
            ? 'border-2 border-dashed border-[#D9A05B]/75 shadow-[inset_0_0_40px_rgba(217,160,91,0.08)]'
            : 'border-[#26262E]'
        } ${compact ? 'min-h-[320px] max-h-[430px]' : 'min-h-[440px] sm:min-h-[520px]'}`}
      >
        {/* MUROS PERIMETRALES ARQUITECTÓNICOS SEGÚN LA DISTRIBUCIÓN ELEGIDA */}
        <svg
          viewBox="0 0 1000 620"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="cadPerimeterStroke"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#D9A05B" stopOpacity="0.75" />
              <stop offset="50%" stopColor="#F4F4F6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#D9A05B" stopOpacity="0.6" />
            </linearGradient>
          </defs>

          {/* Muro Perimetral: En "L", Rectangular o Espacio Abierto */}
          {layoutShape === 'l_shape' && (
            <>
              <path
                d="M 28 24 H 972 V 456 H 728 V 596 H 28 Z"
                fill="#12131C"
                fillOpacity="0.46"
                stroke="url(#cadPerimeterStroke)"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M 38 34 H 962 V 446 H 718 V 586 H 38 Z"
                fill="none"
                stroke="rgba(217,160,91,0.16)"
                strokeWidth="1.2"
              />
            </>
          )}

          {layoutShape === 'rectangular' && (
            <>
              <rect
                x="26"
                y="24"
                width="948"
                height="572"
                rx="16"
                fill="#12131C"
                fillOpacity="0.46"
                stroke="url(#cadPerimeterStroke)"
                strokeWidth="4"
              />
              <rect
                x="36"
                y="34"
                width="928"
                height="552"
                rx="12"
                fill="none"
                stroke="rgba(217,160,91,0.16)"
                strokeWidth="1.2"
              />
            </>
          )}

          {layoutShape === 'open_space' && (
            <rect
              x="18"
              y="18"
              width="964"
              height="584"
              rx="22"
              fill="#12131C"
              fillOpacity="0.25"
              stroke="rgba(217,160,91,0.35)"
              strokeWidth="2"
              strokeDasharray="10 6"
            />
          )}

          {/* Cotas técnicas sutiles en las esquinas del plano */}
          <text
            x="46"
            y="50"
            fill="rgba(217,160,91,0.45)"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="2"
          >
            PLANO CAD 2D • ESCALA 0%-100% • LA BARBERÍA RD
          </text>
        </svg>

        {/* ===================================================================
            GUÍAS LÁSER INTELIGENTES (±2% SNAP-TO-ALIGN)
           =================================================================== */}
        {isEditing &&
          laserGuides.map((guide) => {
            const isGold = guide.color === 'gold';
            const lineColor = isGold ? '#D9A05B' : '#22D3EE';
            const glowColor = isGold
              ? 'rgba(217,160,91,0.75)'
              : 'rgba(34,211,238,0.75)';

            if (guide.axis === 'x') {
              return (
                <div
                  key={guide.id}
                  style={{
                    left: `${guide.percent}%`,
                    boxShadow: `0 0 10px ${glowColor}`,
                    backgroundColor: lineColor,
                  }}
                  className="absolute top-0 bottom-0 w-[1.5px] z-30 pointer-events-none"
                >
                  <span
                    style={{ backgroundColor: lineColor }}
                    className="absolute top-2 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono-tabular font-extrabold text-[#090A0F] whitespace-nowrap shadow-md"
                  >
                    {guide.label}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={guide.id}
                style={{
                  top: `${guide.percent}%`,
                  boxShadow: `0 0 10px ${glowColor}`,
                  backgroundColor: lineColor,
                }}
                className="absolute left-0 right-0 h-[1.5px] z-30 pointer-events-none"
              >
                <span
                  style={{ backgroundColor: lineColor }}
                  className="absolute left-2 -top-5 px-1.5 py-0.5 rounded text-[9px] font-mono-tabular font-extrabold text-[#090A0F] whitespace-nowrap shadow-md"
                >
                  {guide.label}
                </span>
              </div>
            );
          })}

        {/* ===================================================================
            RENDERIZADO POR CAPAS (Z-INDEX INTELIGENTE: MUEBLES z-10, SILLAS z-20)
           =================================================================== */}
        {mergedElements.map((element) => {
          const isChair = element.type === 'chair';
          const isTv = element.type === 'tv';
          const isSelectedInEditor =
            isEditing && selectedElementId === element.id;
          const isActivelyInteracting =
            interactionState?.elementId === element.id;

          const isClientSelectedChair =
            !isEditing && isChair && selectedChairId === element.id;
          const isBarberMine =
            !isEditing && isChair && activeBarberChairId === element.id;
          const isWatched = isChair && watchedChairIds.includes(element.id);
          const pulseInfo = isChair ? pulsingChairStatus[element.id] : undefined;

          // Z-Index Inteligente: Muebles base z-10, Sillas y Pantalla TV interactiva z-20, Elemento activo en edición z-30
          const zIndexClass = isSelectedInEditor
            ? 'z-30'
            : isChair || isTv
            ? 'z-20'
            : 'z-10';

          // En modo público de clientes, las sillas y la Pantalla TV publicitaria son interactivas
          const pointerBehaviorClass = isEditing
            ? 'cursor-grab active:cursor-grabbing pointer-events-auto'
            : isChair || isTv
            ? mode === 'tv'
              ? 'pointer-events-none'
              : 'cursor-pointer pointer-events-auto'
            : 'pointer-events-none';

          const handleElementClick = (e: React.MouseEvent) => {
            e.stopPropagation();
            if (isEditing) {
              setSelectedElementId(element.id);
              return;
            }
            if (isTv && mode !== 'tv') {
              openTvAdPopup(element.id);
              return;
            }
            if (!isChair) return;

            if (mode === 'client' && onSelectChair) {
              onSelectChair(element.id);
              setHoveredChairId(element.id);
            } else if (
              mode === 'barber' &&
              onCycleChairStatus &&
              element.barber
            ) {
              onCycleChairStatus(
                element.id,
                nextStatusOf(element.barber.status)
              );
            }
          };

          const showFloatingBarAbove = element.yPercent > 24;

          return (
            <div
              key={`${element.id}-${pulseInfo ? pulseInfo.pulseId : 'idle'}`}
              onPointerDown={(e) => handleStartDragElement(e, element)}
              onClick={handleElementClick}
              onMouseEnter={() => {
                if (isChair && !isEditing && mode === 'client') {
                  setHoveredTvElementId(null);
                  openHoverCard(element.id);
                } else if (isTv && !isEditing && mode !== 'tv') {
                  openTvAdPopup(element.id);
                }
              }}
              onMouseLeave={() => {
                if (isChair && !isEditing && mode === 'client') {
                  scheduleCloseHoverCard();
                } else if (isTv && !isEditing && mode !== 'tv') {
                  scheduleCloseTvAdPopup();
                }
              }}
              style={{
                left: `${element.xPercent}%`,
                top: `${element.yPercent}%`,
                width: `${element.widthPercent}%`,
                height: `${element.heightPercent}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute ${zIndexClass} ${pointerBehaviorClass} ${
                isChair
                  ? `barber-chair-node barber-chair-node--status-${
                      element.barber?.status || 'libre'
                    } ${pulseInfo ? 'barber-chair-node--status-pop' : ''}`
                  : ''
              } rounded-2xl transition-shadow ${
                isSelectedInEditor
                  ? 'ring-2 ring-[#D9A05B] bg-[#D9A05B]/10 shadow-[0_0_26px_rgba(217,160,91,0.38)]'
                  : isEditing
                  ? 'hover:ring-1 hover:ring-[#D9A05B]/55'
                  : isClientSelectedChair || isBarberMine
                  ? 'ring-2 ring-[#D9A05B] bg-[#14151D]/80 shadow-[0_0_24px_rgba(217,160,91,0.35)]'
                  : isChair
                  ? 'hover:bg-[#14151D]/55'
                  : ''
              }`}
            >
              {/* Renderizado SVG Cenital del Elemento */}
              <FloorElementRender
                element={element}
                isSelected={
                  isSelectedInEditor || isClientSelectedChair || isBarberMine
                }
                isBarberMine={isBarberMine}
                isWatched={isWatched}
                isEditing={isEditing}
                compact={compact}
                onToggleWatchChair={onToggleWatchChair}
              />

              {/* BADGE FLOTANTE DE COORDENADAS EN VIVO AL ARRASTRAR */}
              {isEditing && isActivelyInteracting && (
                <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-[#090A0F]/95 border border-[#D9A05B] font-mono-tabular text-[9.5px] font-bold text-[#F4F4F6] whitespace-nowrap shadow-xl z-40 pointer-events-none">
                  X: {round1(element.xPercent)}% • Y: {round1(element.yPercent)}%
                  {isAlignedSnap && (
                    <span className="ml-1 text-[#22C55E]">[ALINEADO]</span>
                  )}
                </div>
              )}

              {/* BARRA RÁPIDA FLOTANTE ENCIMA DEL ELEMENTO SELECCIONADO + TIRADOR DE ESQUINA (↘) */}
              {isSelectedInEditor && !compact && (
                <>
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute left-1/2 -translate-x-1/2 ${
                      showFloatingBarAbove ? '-top-11' : '-bottom-11'
                    } z-40 flex items-center gap-1 px-2 py-1 rounded-xl bg-[#090A0F]/95 border border-[#D9A05B] shadow-[0_10px_28px_rgba(0,0,0,0.85)] whitespace-nowrap`}
                  >
                    {[0, 90, 180, 270].map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() =>
                          handleSetElementRotation(element.id, deg)
                        }
                        title={`Rotar a ${deg}°`}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono-tabular font-bold cursor-pointer ${
                          element.rotation === deg
                            ? 'bg-[#D9A05B] text-[#090A0F]'
                            : 'text-[#E4E4E7] hover:bg-[#1E202B]'
                        }`}
                      >
                        {deg}°
                      </button>
                    ))}

                    <span className="w-[1px] h-3.5 bg-[#27272A] mx-0.5" />

                    <button
                      type="button"
                      onClick={() => handleAdjustElementScale(element.id, 0.9)}
                      title="Reducir escala"
                      className="w-6 h-6 rounded hover:bg-[#1E202B] text-[#E4E4E7] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustElementScale(element.id, 1.1)}
                      title="Aumentar escala"
                      className="w-6 h-6 rounded hover:bg-[#1E202B] text-[#E4E4E7] flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicateElement(element)}
                      title="Duplicar elemento"
                      className="w-6 h-6 rounded hover:bg-[#D9A05B]/20 text-[#D9A05B] flex items-center justify-center cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteElement(element)}
                      title="Eliminar elemento"
                      className="w-6 h-6 rounded hover:bg-[#EF4444]/20 text-[#EF4444] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Tirador de esquina (↘) para redimensionar proporcionalmente */}
                  <div
                    onPointerDown={(e) => handleStartResizeElement(e, element)}
                    title="Arrastra la esquina (↘) para redimensionar proporcionalmente"
                    className="absolute -bottom-2 -right-2 w-5 h-5 rounded-md bg-[#D9A05B] text-[#090A0F] border border-[#090A0F] shadow-md flex items-center justify-center text-[10px] font-extrabold cursor-nwse-resize z-40"
                  >
                    ↘
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* ===================================================================
            TARJETA HOVER / POPOVER EN VIVO DEL BARBERO Y POSICIÓN (VISTA CLIENTE)
           =================================================================== */}
        {!isEditing &&
          mode === 'client' &&
          hoveredChairElement &&
          onSelectChair && (
            <ChairHoverCard
              chairElement={hoveredChairElement}
              isSelected={selectedChairId === hoveredChairElement.id}
              isWatched={watchedChairIds.includes(hoveredChairElement.id)}
              nearestMirrorLabel={getNearestMirrorLabel(hoveredChairElement)}
              onSelectChair={(chairId) => {
                onSelectChair(chairId);
                setHoveredChairId(null);
              }}
              onToggleWatchChair={onToggleWatchChair}
              onClose={() => setHoveredChairId(null)}
              onMouseEnterCard={() => {
                if (hoverCloseTimeoutRef.current) {
                  window.clearTimeout(hoverCloseTimeoutRef.current);
                  hoverCloseTimeoutRef.current = null;
                }
              }}
              onMouseLeaveCard={scheduleCloseHoverCard}
            />
          )}

        {/* ===================================================================
            TARJETA AMPLIADA DEL ANUNCIO DE PANTALLA TV (HOVER / TOQUE + MONETIZACIÓN)
           =================================================================== */}
        {!isEditing && hoveredTvElementId && activeAd && (
          <div
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={() => {
              if (tvHoverCloseTimeoutRef.current) {
                window.clearTimeout(tvHoverCloseTimeoutRef.current);
                tvHoverCloseTimeoutRef.current = null;
              }
            }}
            onMouseLeave={scheduleCloseTvAdPopup}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92%] max-w-[340px] rounded-2xl bg-zinc-950/95 backdrop-blur-md border-2 border-indigo-500/80 shadow-[0_18px_50px_rgba(0,0,0,0.9),0_0_25px_rgba(99,102,241,0.45)] overflow-hidden animate-fadeIn"
          >
            {/* Imagen nítida del patrocinador */}
            <div className="relative h-40 w-full bg-zinc-900 overflow-hidden border-b border-indigo-500/30">
              {activeAd.imageUrl ? (
                <img
                  src={activeAd.imageUrl}
                  alt={activeAd.sponsorName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-zinc-950 to-amber-950/60" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />

              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950/85 backdrop-blur-md border border-indigo-400/50 text-[10px] font-mono-tabular font-bold text-indigo-300">
                  <Tv className="w-3 h-3 text-indigo-400" />
                  <span>{t.tvSponsorSystem.tvPopupBadge}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setHoveredTvElementId(null)}
                  aria-label={t.tvSponsorSystem.tvPopupCloseBtn}
                  className="w-7 h-7 rounded-lg bg-zinc-950/85 border border-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Detalles completos del patrocinador y botón de acción con tracking */}
            <div className="p-4 space-y-3">
              <div className="space-y-1">
                <div className="text-xs font-mono-tabular uppercase tracking-wider font-extrabold text-amber-400">
                  {activeAd.sponsorName}
                </div>
                <h4 className="font-display text-lg font-bold text-white leading-snug">
                  {activeAd.headline}
                </h4>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {activeAd.shortDescription || activeAd.offerText}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                {isSafeExternalOrAnchorUrl(activeAd.targetUrl) &&
                activeAd.targetUrl.startsWith('http') ? (
                  <a
                    href={activeAd.targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      trackClick(activeAd.id);
                      setHoveredTvElementId(null);
                    }}
                    className="flex-1 min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-lg"
                  >
                    <span>
                      {activeAd.ctaLabel || t.tvSponsorSystem.tvPopupRedeemBtn}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      trackClick(activeAd.id);
                      setHoveredTvElementId(null);
                    }}
                    className="flex-1 min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-lg"
                  >
                    <span>
                      {activeAd.ctaLabel || t.tvSponsorSystem.tvPopupRedeemBtn}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
