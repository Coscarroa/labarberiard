/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Ventana Emergente de Edición del Widget de Patrocinador en Pantalla TV (`SponsorTvWidgetModal.tsx`).
 * Permite configurar desde el Editor Visual Drag & Drop de Widgets TV:
 * 1. Selección y Carga de Patrocinador (o Modo Rotación Automática) + subida rápida de foto Base64/URL,
 *    edición de nombre y breve descripción comercial (máx. 90 caracteres).
 * 2. Ajustes Visuales y de Tiempo: Tiempo de rotación (5s, 10s, 15s, 30s), Estilo de tarjeta en TV
 *    (Cristal Oscuro Glass, Borde Dorado VIP, Imagen Completa con Texto Superpuesto) y
 *    Dimensiones Manuales Finas (Ancho % y Alto % sincronizados con sliders e inputs numéricos).
 * 3. Persistencia inmediata en localStorage con `SaveButton` y soporte multilenguaje (ES / EN / FR).
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  Tv,
  Upload,
  Sparkles,
  Clock,
  Layers,
  Maximize2,
  Image as ImageIcon,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SaveButton } from '../ui/SaveButton';
import {
  loadSponsoredPlacements,
  saveSponsoredPlacements,
  loadTvBroadcastConfig,
  saveTvBroadcastConfig,
  type SponsorAd,
  type TvBroadcastConfig,
  type TvSponsorCardStyle,
} from '../SponsoredMonetizationModule';

export interface SponsorTvWidgetModalProps {
  isOpen: boolean;
  initialWidthPercent: number;
  initialHeightPercent: number;
  onClose: () => void;
  onSaveDimensionsAndRefresh: (dims: {
    widthPercent: number;
    heightPercent: number;
    toastMessage: string;
  }) => void;
}

const ROTATION_OPTIONS: Array<5 | 10 | 15 | 30> = [5, 10, 15, 30];

export const SponsorTvWidgetModal: React.FC<SponsorTvWidgetModalProps> = ({
  isOpen,
  initialWidthPercent,
  initialHeightPercent,
  onClose,
  onSaveDimensionsAndRefresh,
}) => {
  const { t } = useLanguage();

  const [sponsors, setSponsors] = useState<SponsorAd[]>([]);
  const [broadcastMode, setBroadcastMode] = useState<'carousel' | 'pinned'>(
    'carousel'
  );
  const [selectedSponsorId, setSelectedSponsorId] = useState<string>('');
  const [editingSponsorId, setEditingSponsorId] = useState<string>('');
  const [editName, setEditName] = useState<string>('');
  const [editShortDesc, setEditShortDesc] = useState<string>('');
  const [editImageUrl, setEditImageUrl] = useState<string>('');
  const [rotationSeconds, setRotationSeconds] = useState<5 | 10 | 15 | 30>(10);
  const [cardStyle, setCardStyle] = useState<TvSponsorCardStyle>('glass');
  const [widthPercent, setWidthPercent] = useState<number>(initialWidthPercent);
  const [heightPercent, setHeightPercent] = useState<number>(
    initialHeightPercent
  );
  const [isDirty, setIsDirty] = useState<boolean>(false);

  // Cargar datos actuales al abrir el modal
  useEffect(() => {
    if (!isOpen) return;
    const loadedSponsors = loadSponsoredPlacements();
    const loadedBroadcast = loadTvBroadcastConfig();

    setSponsors(loadedSponsors);
    setBroadcastMode(loadedBroadcast.mode);
    setRotationSeconds(loadedBroadcast.rotationIntervalSeconds || 10);
    setCardStyle(loadedBroadcast.cardStyle || 'glass');
    setWidthPercent(initialWidthPercent);
    setHeightPercent(initialHeightPercent);

    const firstTarget =
      (loadedBroadcast.pinnedSponsorId &&
        loadedSponsors.find((s) => s.id === loadedBroadcast.pinnedSponsorId)) ||
      loadedSponsors.find((s) => s.showOnTv) ||
      loadedSponsors[0];

    const initialPinnedId =
      loadedBroadcast.mode === 'pinned' && loadedBroadcast.pinnedSponsorId
        ? loadedBroadcast.pinnedSponsorId
        : 'auto_carousel';

    setSelectedSponsorId(initialPinnedId);

    if (firstTarget) {
      setEditingSponsorId(firstTarget.id);
      setEditName(firstTarget.sponsorName);
      setEditShortDesc(
        (firstTarget.shortDescription || firstTarget.offerText || '').slice(
          0,
          90
        )
      );
      setEditImageUrl(firstTarget.imageUrl || '');
    }
    setIsDirty(false);
  }, [isOpen, initialWidthPercent, initialHeightPercent]);

  // Cerrar con tecla ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelectEditingSponsor = (sponsorId: string) => {
    const found = sponsors.find((s) => s.id === sponsorId);
    if (!found) return;
    setEditingSponsorId(found.id);
    setEditName(found.sponsorName);
    setEditShortDesc(
      (found.shortDescription || found.offerText || '').slice(0, 90)
    );
    setEditImageUrl(found.imageUrl || '');
  };

  const handleSelectBroadcastOption = (value: string) => {
    setSelectedSponsorId(value);
    setIsDirty(true);
    if (value === 'auto_carousel') {
      setBroadcastMode('carousel');
    } else {
      setBroadcastMode('pinned');
      handleSelectEditingSponsor(value);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditImageUrl(reader.result);
        setIsDirty(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAll = () => {
    // 1. Actualizar el patrocinador editado y asegurar que tenga showOnTv: true
    const updatedSponsors = sponsors.map((sp) => {
      if (sp.id !== editingSponsorId) return sp;
      return {
        ...sp,
        sponsorName: editName.trim() || sp.sponsorName,
        shortDescription: editShortDesc.trim().slice(0, 90),
        imageUrl: editImageUrl.trim() || sp.imageUrl,
        showOnTv: true,
        active: true,
      };
    });
    saveSponsoredPlacements(updatedSponsors);

    // 2. Guardar configuración de transmisión TV (modo, tiempo de rotación y estilo de tarjeta)
    const nextBroadcast: TvBroadcastConfig = {
      mode: selectedSponsorId === 'auto_carousel' ? 'carousel' : 'pinned',
      pinnedSponsorId:
        selectedSponsorId === 'auto_carousel' ? null : selectedSponsorId,
      rotationIntervalSeconds: rotationSeconds,
      cardStyle,
    };
    saveTvBroadcastConfig(nextBroadcast);

    // 3. Actualizar dimensiones del widget en el lienzo del Editor TV y cerrar con confirmación
    const clampedW = Math.max(15, Math.min(98, Math.round(widthPercent)));
    const clampedH = Math.max(8, Math.min(95, Math.round(heightPercent)));
    setIsDirty(false);

    onSaveDimensionsAndRefresh({
      widthPercent: clampedW,
      heightPercent: clampedH,
      toastMessage: t.tvSponsorSystem.modalSavedToast,
    });
    window.setTimeout(() => {
      onClose();
    }, 350);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sponsor-tv-widget-modal-title"
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl bg-[#11121A] border-2 border-amber-500/45 shadow-[0_24px_70px_rgba(0,0,0,0.9)] p-5 sm:p-7 space-y-6 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-widest text-amber-400 font-bold">
              <Tv className="w-3.5 h-3.5 text-amber-400" />
              <span>{t.tvSponsorSystem.modalBadge}</span>
            </div>
            <h3
              id="sponsor-tv-widget-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-white"
            >
              {t.tvSponsorSystem.modalTitle}
            </h3>
            <p className="text-xs text-zinc-400">
              {t.tvSponsorSystem.modalSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.tvSponsorSystem.tvPopupCloseBtn}
            className="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. SELECCIÓN Y CARGA DE PATROCINADOR */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#090A0F] border border-zinc-800/90 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono-tabular uppercase tracking-wider text-amber-400 font-bold">
              {t.tvSponsorSystem.selectSponsorLabel}
            </span>
            {broadcastMode === 'carousel' && sponsors.length > 1 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-zinc-400">Editar ficha:</span>
                <select
                  value={editingSponsorId}
                  onChange={(e) => handleSelectEditingSponsor(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-amber-300 font-semibold focus:outline-none"
                >
                  {sponsors.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.sponsorName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Selector de Modo (Rotación Automática vs Patrocinador Fijo) */}
          <div>
            <select
              value={selectedSponsorId}
              onChange={(e) => handleSelectBroadcastOption(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#14151D] border border-zinc-700 focus:border-amber-400 text-xs sm:text-sm font-bold text-white focus:outline-none"
            >
              <option value="auto_carousel">
                {t.tvSponsorSystem.autoRotationOption}
              </option>
              {sponsors.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  📌 {sp.sponsorName} — {(sp.shortDescription || sp.offerText).slice(0, 48)}
                </option>
              ))}
            </select>
          </div>

          {/* Edición Rápida de Nombre, Foto Base64/URL y Descripción Breve (maxLength 90) */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start pt-1">
            {/* Vista Previa de Foto */}
            <div className="sm:col-span-4 flex flex-col items-center gap-2">
              <div className="relative w-full aspect-[16/10] rounded-xl bg-zinc-900 border border-amber-500/40 overflow-hidden flex items-center justify-center">
                {editImageUrl ? (
                  <img
                    src={editImageUrl}
                    alt={editName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-7 h-7 text-zinc-600" />
                )}
              </div>

              <label className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{t.tvSponsorSystem.uploadFileBtn}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Campos de Nombre, URL y Descripción Comercial (máx 90) */}
            <div className="sm:col-span-8 space-y-3">
              <div>
                <label className="block text-[11px] font-mono-tabular uppercase text-zinc-400 mb-1">
                  {t.tvSponsorSystem.sponsorNameLabel}
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14151D] border border-zinc-700 focus:border-amber-400 text-xs sm:text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-mono-tabular uppercase text-zinc-400 mb-1">
                  <span>{t.tvSponsorSystem.shortDescLabel}</span>
                  <span className="text-amber-400 font-bold">
                    {editShortDesc.length}/90
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={90}
                  value={editShortDesc}
                  placeholder={t.tvSponsorSystem.shortDescPlaceholder}
                  onChange={(e) => {
                    setEditShortDesc(e.target.value.slice(0, 90));
                    setIsDirty(true);
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14151D] border border-zinc-700 focus:border-amber-400 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <input
                  type="url"
                  value={editImageUrl}
                  placeholder={t.tvSponsorSystem.imageUrlPlaceholder}
                  onChange={(e) => {
                    setEditImageUrl(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full min-h-[34px] px-3 py-1 rounded-xl bg-[#14151D] border border-zinc-800 focus:border-amber-400 text-[11px] text-zinc-300 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. AJUSTES VISUALES Y DE TIEMPO */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#090A0F] border border-zinc-800/90 space-y-4">
          <div className="text-xs font-mono-tabular uppercase tracking-wider text-amber-400 font-bold">
            {t.tvSponsorSystem.visualAndTimingHeading}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Tiempo de rotación (5s, 10s, 15s, 30s) */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>{t.tvSponsorSystem.rotationIntervalLabel}</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                {ROTATION_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setRotationSeconds(sec);
                      setIsDirty(true);
                    }}
                    className={`min-h-[38px] rounded-xl font-mono-tabular text-xs font-bold border cursor-pointer transition-all ${
                      rotationSeconds === sec
                        ? 'bg-amber-400 text-zinc-950 border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                        : 'bg-[#14151D] text-zinc-400 border-zinc-800 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {/* Estilo de tarjeta en TV */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>{t.tvSponsorSystem.cardStyleLabel}</span>
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    {
                      id: 'glass',
                      label: t.tvSponsorSystem.cardStyleGlass,
                    },
                    {
                      id: 'vip_gold',
                      label: t.tvSponsorSystem.cardStyleVipGold,
                    },
                    {
                      id: 'full_overlay',
                      label: t.tvSponsorSystem.cardStyleFullOverlay,
                    },
                  ] as const
                ).map((styleOpt) => (
                  <button
                    key={styleOpt.id}
                    type="button"
                    onClick={() => {
                      setCardStyle(styleOpt.id);
                      setIsDirty(true);
                    }}
                    className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-bold border text-left flex items-center justify-between cursor-pointer transition-all ${
                      cardStyle === styleOpt.id
                        ? 'bg-amber-500/20 text-amber-300 border-amber-400'
                        : 'bg-[#14151D] text-zinc-400 border-zinc-800 hover:text-white'
                    }`}
                  >
                    <span>{styleOpt.label}</span>
                    {cardStyle === styleOpt.id && (
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3. DIMENSIONES MANUALES FINAS (ANCHO % Y ALTO % SINCRONIZADOS) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#090A0F] border border-zinc-800/90 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tabular uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{t.tvSponsorSystem.manualDimensionsHeading}</span>
            </span>
            <span className="text-xs font-mono-tabular text-zinc-400">
              {t.tvSponsorSystem.widthPercentLabel}:{' '}
              <strong className="text-amber-400">{widthPercent}%</strong> ·{' '}
              {t.tvSponsorSystem.heightPercentLabel}:{' '}
              <strong className="text-amber-400">{heightPercent}%</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Control de Ancho (%) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span>{t.tvSponsorSystem.widthPercentLabel}</span>
                <input
                  type="number"
                  min={15}
                  max={98}
                  value={widthPercent}
                  onChange={(e) => {
                    setWidthPercent(
                      Math.max(15, Math.min(98, Number(e.target.value) || 15))
                    );
                    setIsDirty(true);
                  }}
                  className="w-16 px-2 py-1 rounded-lg bg-[#14151D] border border-zinc-700 text-center font-mono-tabular text-xs font-bold text-amber-400"
                />
              </div>
              <input
                type="range"
                min={15}
                max={98}
                value={widthPercent}
                onChange={(e) => {
                  setWidthPercent(Number(e.target.value));
                  setIsDirty(true);
                }}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Control de Alto (%) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span>{t.tvSponsorSystem.heightPercentLabel}</span>
                <input
                  type="number"
                  min={8}
                  max={95}
                  value={heightPercent}
                  onChange={(e) => {
                    setHeightPercent(
                      Math.max(8, Math.min(95, Number(e.target.value) || 8))
                    );
                    setIsDirty(true);
                  }}
                  className="w-16 px-2 py-1 rounded-lg bg-[#14151D] border border-zinc-700 text-center font-mono-tabular text-xs font-bold text-amber-400"
                />
              </div>
              <input
                type="range"
                min={8}
                max={95}
                value={heightPercent}
                onChange={(e) => {
                  setHeightPercent(Number(e.target.value));
                  setIsDirty(true);
                }}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Botones de Acción del Modal */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 cursor-pointer transition-colors"
          >
            {t.tvSponsorSystem.tvPopupCloseBtn}
          </button>

          <SaveButton
            onSave={handleSaveAll}
            isDirty={isDirty}
            label={t.saveSystem.saveChanges}
          />
        </div>
      </div>
    </div>
  );
};
