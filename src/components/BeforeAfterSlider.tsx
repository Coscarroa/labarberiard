/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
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
  beforeImageUrl: string;
  afterImageUrl: string;
  selectedStyle: HairStyle;
  colorPreference: HairColorPreference;
  onProceedToBooking: () => void;
  onBackToStyles: () => void;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImageUrl,
  afterImageUrl,
  selectedStyle,
  colorPreference,
  onProceedToBooking,
  onBackToStyles,
}) => {
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateSliderFromClientX = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const offsetX = clientX - rect.left;
    const percentage = Math.max(4, Math.min(96, (offsetX / rect.width) * 100));
    setSliderPosition(Math.round(percentage));
  };

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging && e.buttons !== 1) return;
    updateSliderFromClientX(e.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      updateSliderFromClientX(e.touches[0].clientX);
    }
  };

  return (
    <div className="bg-[#16161A] border border-[#26262E] rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
      {/* Encabezado del Comparador */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#D9A05B] font-semibold">
            Paso 03 · Comparación Interactiva
          </span>
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F4F6] mt-1">
            Resultado: {selectedStyle.name}
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Desliza la barra central hacia los lados para comparar el antes y el después en alta definición.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToStyles}
            className="min-h-[44px] px-4 py-2.5 text-xs font-semibold bg-[#0B0B0D] text-[#F4F4F6] border border-[#2E2E38] rounded-xl hover:border-[#D9A05B] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#D9A05B]" />
            <span>Probar otro corte</span>
          </button>

          <a
            href={afterImageUrl}
            download={`corte-${selectedStyle.id}.jpg`}
            className="min-h-[44px] px-4 py-2.5 text-xs font-semibold bg-[#0B0B0D] text-[#D9A05B] border border-[#D9A05B]/40 rounded-xl hover:bg-[#D9A05B]/15 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Guardar Foto</span>
          </a>
        </div>
      </div>

      {/* Lienzo Comparador Táctil Before / After */}
      <div className="max-w-[520px] mx-auto space-y-4">
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          onClick={(e) => updateSliderFromClientX(e.clientX)}
          className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden border-2 border-[#D9A05B] bg-[#0B0B0D] select-none cursor-ew-resize touch-none shadow-2xl"
        >
          {/* Capa Inferior (100%): DESPUÉS (Corte Fotorrealista) */}
          <img
            src={afterImageUrl}
            alt={`Después con ${selectedStyle.name}`}
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Capa Superior Recortada: ANTES (Rostro Original) */}
          <div
            className="absolute inset-0 overflow-hidden pointer-events-none"
            style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
          >
            <img
              src={beforeImageUrl}
              alt="Antes del corte"
              draggable={false}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Etiquetas Superiores Flotantes */}
          <div className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-[#0B0B0D]/85 backdrop-blur-sm border border-[#26262E] text-xs font-semibold text-[#F4F4F6] pointer-events-none">
            ANTES
          </div>
          <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-[#0B0B0D]/90 backdrop-blur-sm border border-[#D9A05B] text-xs font-semibold text-[#D9A05B] flex items-center gap-1.5 pointer-events-none">
            <Sparkles className="w-3.5 h-3.5" />
            <span>DESPUÉS · {selectedStyle.name}</span>
          </div>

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

        {/* Control Deslizante Auxiliar de Precisión */}
        <div className="px-2">
          <input
            type="range"
            min={4}
            max={96}
            value={sliderPosition}
            onChange={(e) => setSliderPosition(Number(e.target.value))}
            aria-label="Deslizador de comparación Antes y Después"
            className="w-full accent-[#D9A05B] cursor-pointer"
          />
        </div>
      </div>

      {/* Resumen Comercial del Estilo y CTA Directo a Reserva */}
      <div className="max-w-[520px] mx-auto p-5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-5">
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
