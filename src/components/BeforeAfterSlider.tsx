/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  CalendarCheck,
  MoveHorizontal,
  ArrowLeft,
  Download,
  Clock,
  Sparkles,
} from 'lucide-react';
import { HairStyle, HairColorPreference } from '../types/hairstyle';

export interface BeforeAfterSliderProps {
  /** Imagen original del cliente normalizada a 768x1024 (3:4) */
  beforeImageUrl: string;
  /** Resultado generado por la IA con dimensiones idénticas 768x1024 (3:4) */
  afterImageUrl: string;
  selectedStyle: HairStyle;
  colorPreference: HairColorPreference;
  normalizedDimensions?: { width: number; height: number } | null;
  onProceedToBooking: () => void;
  onBackToStyles: () => void;
}

/**
 * Clases estrictamente idénticas para ambas capas (ANTES y DESPUÉS),
 * bloqueando posición, tamaño y encuadre centrado 1:1 sin deformación.
 */
const SYMMETRIC_LAYER_IMG_CLASSES =
  'absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none';

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImageUrl,
  afterImageUrl,
  selectedStyle,
  colorPreference,
  normalizedDimensions,
  onProceedToBooking,
  onBackToStyles,
}) => {
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateSliderFromClientX = useCallback((clientX: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;

    const relativeX = clientX - rect.left;
    const clampedPct = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    // Precisión de 0.5% para coincidir exactamente con el control range inferior
    setSliderPosition(Math.round(clampedPct * 2) / 2);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging && e.buttons !== 1) return;
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      updateSliderFromClientX(e.touches[0].clientX);
    }
  };

  const clipInsetRight = Math.max(0, Math.min(100, 100 - sliderPosition));

  return (
    <div className="bg-[#16161A] border border-[#26262E] rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
      {/* Encabezado del Comparador */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#D9A05B] font-semibold">
            Paso 03 · Comparación Interactiva 1:1
          </span>
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F4F6] mt-1">
            Resultado: {selectedStyle.name}
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Desliza la barra central o usa el control inferior para comparar tu rostro original con el nuevo corte en escala simétrica.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToStyles}
            className="min-h-[48px] px-4 py-2.5 text-xs font-semibold bg-[#0B0B0D] text-[#F4F4F6] border border-[#2E2E38] rounded-xl hover:border-[#D9A05B] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#D9A05B]" />
            <span>Probar otro corte</span>
          </button>

          <a
            href={afterImageUrl}
            download={`corte-${selectedStyle.id}.jpg`}
            className="min-h-[48px] px-4 py-2.5 text-xs font-semibold bg-[#0B0B0D] text-[#D9A05B] border border-[#D9A05B]/40 rounded-xl hover:bg-[#D9A05B]/15 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Guardar Foto</span>
          </a>
        </div>
      </div>

      {/* Lienzo Comparador con Superposición Simétrica Estricta (aspect-[3/4] max-w-md) */}
      <div className="w-full max-w-md mx-auto space-y-4">
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onTouchMove={handleTouchMove}
          className="aspect-[3/4] w-full max-w-md mx-auto relative overflow-hidden rounded-2xl border-2 border-[#D9A05B] bg-[#0B0B0D] select-none cursor-ew-resize touch-none shadow-2xl"
        >
          {/* Capa Base (100%): DESPUÉS — Identidad y fondo preservados con el nuevo corte */}
          <img
            src={afterImageUrl}
            alt={`Después con ${selectedStyle.name}`}
            draggable={false}
            className={SYMMETRIC_LAYER_IMG_CLASSES}
          />

          {/* Capa Superior: ANTES — Mismas clases CSS exactas, recortada únicamente con clip-path */}
          <img
            src={beforeImageUrl}
            alt="Antes del corte"
            draggable={false}
            className={SYMMETRIC_LAYER_IMG_CLASSES}
            style={{
              clipPath: `inset(0 ${clipInsetRight}% 0 0)`,
              WebkitClipPath: `inset(0 ${clipInsetRight}% 0 0)`,
            }}
          />

          {/* Etiquetas Superiores Flotantes */}
          <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-lg bg-[#0B0B0D]/85 backdrop-blur-sm border border-[#26262E] text-xs font-semibold text-[#F4F4F6] pointer-events-none">
            ANTES
          </div>
          <div className="absolute top-3.5 right-3.5 px-3 py-1.5 rounded-lg bg-[#0B0B0D]/90 backdrop-blur-sm border border-[#D9A05B] text-xs font-semibold text-[#D9A05B] flex items-center gap-1.5 pointer-events-none">
            <Sparkles className="w-3.5 h-3.5" />
            <span>DESPUÉS · {selectedStyle.name}</span>
          </div>

          {/* Indicador de Normalización de Coordenadas */}
          {normalizedDimensions && (
            <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-[#0B0B0D]/80 backdrop-blur-sm border border-[#26262E] text-[10px] font-mono-tabular text-[#A1A1AA] pointer-events-none">
              {normalizedDimensions.width}×{normalizedDimensions.height} px · Alineación 1:1
            </div>
          )}

          {/* Línea Divisoria Vertical Interactiva */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#D9A05B] pointer-events-none shadow-[0_0_15px_rgba(217,160,91,0.9)]"
            style={{ left: `${sliderPosition}%` }}
          >
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-[#D9A05B] text-[#0B0B0D] border-2 border-[#0B0B0D] flex items-center justify-center shadow-xl">
              <MoveHorizontal className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Control Deslizante Inferior Sincronizado con Precisión Milimétrica */}
        <div className="px-1 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#A1A1AA]">
            <span>ANTES (0%)</span>
            <span className="text-[#D9A05B] font-semibold">
              Divisor: {Math.round(sliderPosition)}%
            </span>
            <span>DESPUÉS (100%)</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={sliderPosition}
            onChange={(e) => setSliderPosition(Number(e.target.value))}
            aria-label="Deslizador de comparación Antes y Después"
            className="w-full h-2 accent-[#D9A05B] cursor-pointer"
          />
        </div>
      </div>

      {/* Resumen Comercial del Estilo y CTA Directo a Reserva */}
      <div className="w-full max-w-md mx-auto p-5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs text-[#D9A05B] font-semibold uppercase tracking-wider">
              {selectedStyle.category} ·{' '}
              {colorPreference === 'natural' ? 'Tono natural' : 'Tono de referencia'}
            </div>
            <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
              {selectedStyle.name}
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-1">
              {selectedStyle.commercialDescription}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono-tabular text-xl font-bold text-[#D9A05B]">
              ${selectedStyle.priceUsd} USD
            </div>
            <div className="text-[11px] font-mono-tabular text-[#A1A1AA] flex items-center justify-end gap-1 mt-0.5">
              <Clock className="w-3 h-3 text-[#D9A05B]" />
              <span>{selectedStyle.durationMinutes} min</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onProceedToBooking}
          className="w-full min-h-[56px] px-6 py-4 text-base font-semibold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xl"
        >
          <CalendarCheck className="w-5 h-5" />
          <span>Me gusta, agendar cita con este corte</span>
        </button>
      </div>
    </div>
  );
};
