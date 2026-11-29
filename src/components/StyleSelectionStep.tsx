/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Sparkles,
  Clock,
  Check,
  Camera,
  ChevronDown,
  SlidersHorizontal,
  AlertTriangle,
  RotateCw,
} from 'lucide-react';
import {
  HairStyle,
  HairColorPreference,
  HairStyleFilterCategory,
} from '../types/hairstyle';
import {
  HAIRSTYLES_CATALOG,
  HAIRSTYLE_FILTER_CATEGORIES,
  PROGRESSIVE_AI_LOADING_STEPS,
} from '../data/hairstyles';

export interface StyleSelectionStepProps {
  userPhotoUrl: string;
  selectedStyle: HairStyle;
  colorPreference: HairColorPreference;
  isGenerating: boolean;
  loadingStepIndex: number;
  errorMessage?: string | null;
  onSelectStyle: (style: HairStyle) => void;
  onChangeColorPreference: (pref: HairColorPreference) => void;
  onGenerateTryOn: () => void;
  onBackToCamera: () => void;
}

export const StyleSelectionStep: React.FC<StyleSelectionStepProps> = ({
  userPhotoUrl,
  selectedStyle,
  colorPreference,
  isGenerating,
  loadingStepIndex,
  errorMessage,
  onSelectStyle,
  onChangeColorPreference,
  onGenerateTryOn,
  onBackToCamera,
}) => {
  const [activeCategory, setActiveCategory] =
    useState<HairStyleFilterCategory>('Todos');

  const filteredStyles =
    activeCategory === 'Todos'
      ? HAIRSTYLES_CATALOG
      : HAIRSTYLES_CATALOG.filter((style) => style.category === activeCategory);

  const progressPercentage = isGenerating
    ? Math.min(100, Math.round(((loadingStepIndex + 1) / PROGRESSIVE_AI_LOADING_STEPS.length) * 100))
    : 0;

  return (
    <div className="space-y-10">
      {/* =====================================================================
          SECCIÓN SUPERIOR: VISTA SPLIT LADO A LADO (TU ROSTRO VS CORTE ELEGIDO)
         ===================================================================== */}
      <div className="bg-[#16161A] border border-[#26262E] rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#D9A05B] font-semibold">
              Paso 02 · Mesa de Diseño Capilar
            </span>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F4F6] mt-1">
              Compara tu rostro con el corte seleccionado
            </h2>
          </div>

          <button
            type="button"
            onClick={onBackToCamera}
            disabled={isGenerating}
            className="self-start md:self-auto min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#0B0B0D] text-[#A1A1AA] hover:text-[#F4F4F6] border border-[#2E2E38] rounded-xl hover:border-[#D9A05B] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#D9A05B]" />
            <span>Cambiar fotografía</span>
          </button>
        </div>

        {/* Dos Tarjetas Grandes Lado a Lado */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Izquierda: Tu Rostro */}
          <div className="bg-[#0B0B0D] border border-[#26262E] rounded-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[#26262E] flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Tu rostro
              </span>
              <span className="text-xs font-mono-tabular text-[#22c55e]">
                Base original
              </span>
            </div>
            <div className="relative aspect-[3/4] w-full bg-[#0B0B0D] overflow-hidden">
              <img
                src={userPhotoUrl}
                alt="Tu rostro capturado"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Derecha: Corte Seleccionado */}
          <div className="bg-[#0B0B0D] border-2 border-[#D9A05B] rounded-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[#26262E] flex items-center justify-between bg-[#16161A]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D9A05B]">
                Corte seleccionado
              </span>
              <span className="text-xs font-mono-tabular font-semibold text-[#F4F4F6]">
                ${selectedStyle.priceUsd} USD · {selectedStyle.durationMinutes} min
              </span>
            </div>
            <div className="relative aspect-[3/4] w-full bg-[#0B0B0D] overflow-hidden">
              <img
                src={selectedStyle.imageUrl}
                alt={selectedStyle.name}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== selectedStyle.unsplashFallbackUrl) {
                    target.src = selectedStyle.unsplashFallbackUrl;
                  }
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/85 to-transparent p-5 pt-12">
                <div className="text-xs uppercase tracking-wider text-[#D9A05B] font-semibold">
                  {selectedStyle.category}
                </div>
                <h3 className="font-display text-2xl font-bold text-[#F4F4F6]">
                  {selectedStyle.name}
                </h3>
                <p className="text-xs text-[#D4D4D8] mt-1 leading-relaxed">
                  {selectedStyle.commercialDescription}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Controles Táctiles de Tono y Botón Principal Dorado */}
        <div className="max-w-4xl mx-auto pt-2 space-y-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#0B0B0D] border border-[#26262E]">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-4 h-4 text-[#D9A05B]" />
              <div>
                <div className="text-xs font-semibold text-[#F4F4F6]">
                  Preferencia de Tono Capilar
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  Elige si deseas conservar tu pigmentación o adoptar el tono de la referencia
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:w-80">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onChangeColorPreference('natural')}
                className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  colorPreference === 'natural'
                    ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B]'
                    : 'bg-[#16161A] text-[#A1A1AA] border-[#2E2E38] hover:text-[#F4F4F6]'
                }`}
              >
                Mi color natural
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onChangeColorPreference('style')}
                className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  colorPreference === 'style'
                    ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B]'
                    : 'bg-[#16161A] text-[#A1A1AA] border-[#2E2E38] hover:text-[#F4F4F6]'
                }`}
              >
                Color del estilo
              </button>
            </div>
          </div>

          {/* Mensaje claro de error y reintento si el servidor gratuito de IA tarda o falla */}
          {errorMessage && !isGenerating && (
            <div
              role="alert"
              className="p-5 rounded-2xl bg-[#ef4444]/10 border border-[#ef4444]/50 space-y-3"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#ef4444] shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-[#fca5a5]">
                    No se pudo completar la transferencia capilar en este intento
                  </div>
                  <p className="text-[#e4e4e7] leading-relaxed">{errorMessage}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onGenerateTryOn}
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Reintentar con {selectedStyle.name}</span>
                </button>
              </div>
            </div>
          )}

          {/* Estado de Carga Progresivo Elegante o Botón Principal Dorado */}
          {isGenerating ? (
            <div className="p-6 rounded-2xl bg-[#0B0B0D] border-2 border-[#D9A05B] space-y-4">
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-[#D9A05B] font-semibold">
                  PROCESANDO TRANSFERENCIA CAPILAR FOTORREALISTA (768×1024)
                </span>
                <span className="text-[#F4F4F6] font-bold">{progressPercentage}%</span>
              </div>

              {/* Barra de Progreso Fluida */}
              <div className="w-full h-2.5 bg-[#16161A] rounded-full overflow-hidden border border-[#26262E]">
                <div
                  className="h-full bg-[#D9A05B] transition-all duration-500 ease-out"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>

              {/* Pasos Reales Progresivos */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {PROGRESSIVE_AI_LOADING_STEPS.map((stepLabel, idx) => {
                  const isDone = idx < loadingStepIndex;
                  const isCurrent = idx === loadingStepIndex;
                  return (
                    <div
                      key={stepLabel}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs transition-all flex items-center gap-2 ${
                        isCurrent
                          ? 'bg-[#D9A05B]/15 border-[#D9A05B] text-[#F4F4F6] font-semibold'
                          : isDone
                          ? 'bg-[#22c55e]/10 border-[#22c55e]/40 text-[#22c55e]'
                          : 'bg-[#16161A] border-[#26262E] text-[#71717A]'
                      }`}
                    >
                      <span className="truncate">{stepLabel}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onGenerateTryOn}
              className="w-full min-h-[56px] px-8 py-4 text-base font-semibold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xl"
            >
              <Sparkles className="w-5 h-5" />
              <span>✨ Probar {selectedStyle.name} con IA</span>
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          SECCIÓN INFERIOR: CATÁLOGO VISUAL CON FOTOGRAFÍAS REALES (FILTRABLE)
         ===================================================================== */}
      <div className="bg-[#16161A] border border-[#26262E] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#26262E]">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#F4F4F6]">
              Catálogo de Cortes de Autor
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Selecciona cualquier estilo para actualizar la mesa de comparación superior
            </p>
          </div>

          {/* Filtros por Categoría: Todos, Fade, Clásico, Moderno */}
          <div className="flex flex-wrap items-center gap-2">
            {HAIRSTYLE_FILTER_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`min-h-[38px] px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B]'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:border-[#D9A05B]/50 hover:text-[#F4F4F6]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cuadrícula de Tarjetas Fotográficas aspect-[3/4] */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStyles.map((style) => {
            const isSelected = selectedStyle.id === style.id;
            return (
              <button
                key={style.id}
                type="button"
                disabled={isGenerating}
                onClick={() => onSelectStyle(style)}
                className={`group text-left rounded-2xl overflow-hidden border-2 transition-all flex flex-col justify-between bg-[#0B0B0D] cursor-pointer ${
                  isSelected
                    ? 'border-[#D9A05B] ring-2 ring-[#D9A05B]/30'
                    : 'border-[#26262E] hover:border-[#D9A05B]/60'
                }`}
              >
                {/* Fotografía Real 3:4 */}
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0B0B0D]">
                  <img
                    src={style.imageUrl}
                    alt={style.name}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (target.src !== style.unsplashFallbackUrl) {
                        target.src = style.unsplashFallbackUrl;
                      }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Etiqueta Superior Categoría & Precio */}
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-md bg-[#0B0B0D]/85 backdrop-blur-sm border border-[#26262E] text-[11px] font-semibold text-[#F4F4F6]">
                      {style.category}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-[#0B0B0D]/90 backdrop-blur-sm border border-[#D9A05B]/50 text-xs font-mono-tabular font-bold text-[#D9A05B]">
                      ${style.priceUsd} USD
                    </span>
                  </div>

                  {/* Indicador de Selección */}
                  {isSelected && (
                    <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-[#D9A05B] text-[#0B0B0D] text-xs font-bold flex items-center gap-1 shadow-lg">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Seleccionado</span>
                    </div>
                  )}
                </div>

                {/* Información Comercial Limpia (Cero Prompts Técnicos Expuestos) */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h4 className="font-display text-xl font-bold text-[#F4F4F6] group-hover:text-[#D9A05B] transition-colors">
                      {style.name}
                    </h4>
                    <p className="text-xs text-[#A1A1AA] mt-1.5 leading-relaxed">
                      {style.commercialDescription}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#26262E] flex items-center justify-between text-xs text-[#A1A1AA]">
                    <span className="flex items-center gap-1.5 font-mono-tabular">
                      <Clock className="w-3.5 h-3.5 text-[#D9A05B]" />
                      {style.durationMinutes} min
                    </span>
                    <span className="font-semibold text-[#D9A05B]">
                      {isSelected ? 'Listo para probar' : 'Elegir corte →'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Acordeón Colapsado por Defecto: Detalles Técnicos */}
        <details className="group pt-2 border-t border-[#26262E] text-xs text-[#71717A]">
          <summary className="cursor-pointer select-none flex items-center justify-between py-2 text-[#A1A1AA] hover:text-[#F4F4F6] font-medium">
            <span>Detalles técnicos</span>
            <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-3 p-4 rounded-xl bg-[#0B0B0D] border border-[#26262E] font-mono-tabular text-[11px] space-y-1.5 text-[#A1A1AA]">
            <div>
              <strong className="text-[#D9A05B]">Motor IA:</strong> AIRI-Institute/HairFastGAN (@gradio/client)
            </div>
            <div>
              <strong className="text-[#D9A05B]">Referencia Activa:</strong>{' '}
              {selectedStyle.technicalConfig.hairFastGanRef} (Align: {selectedStyle.technicalConfig.alignMode})
            </div>
            <div>
              <strong className="text-[#D9A05B]">Descriptor interno:</strong>{' '}
              {selectedStyle.technicalConfig.inpaintingPrompt}
            </div>
          </div>
        </details>
      </div>
    </div>
  );
};
