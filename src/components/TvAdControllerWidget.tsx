/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Widget Interactivo de Control y Vista Previa de Pantalla TV (En Administración):
 * - Estética de monitor oscuro 4K con marco LED índigo/dorado.
 * - Selector dinámico de relación de aspecto entre 'Modo TV 4K (16:9)' y 'Modo Vertical (9:16)'.
 * - Transición de desvanecimiento (fade) de 500ms al cambiar entre anuncios en vivo.
 * - Selector rápido para fijar cualquier patrocinador en pantalla o activar el
 *   Modo Carrusel Automático entre todos los patrocinadores con `showOnTv: true`.
 */

import React, { useEffect, useState } from 'react';
import {
  Tv,
  Play,
  Pin,
  Radio,
  Sparkles,
  Eye,
  MousePointerClick,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  type SponsorAd,
  type TvBroadcastConfig,
} from './SponsoredMonetizationModule';

export interface TvAdControllerWidgetProps {
  tvSponsors: SponsorAd[];
  activeAd: SponsorAd | null;
  activeIndex: number;
  broadcastConfig: TvBroadcastConfig;
  onSetCarouselMode: () => void;
  onPinSponsor: (sponsorId: string) => void;
}

export const TvAdControllerWidget: React.FC<TvAdControllerWidgetProps> = ({
  tvSponsors,
  activeAd,
  activeIndex,
  broadcastConfig,
  onSetCarouselMode,
  onPinSponsor,
}) => {
  const { t } = useLanguage();
  const isCarousel = broadcastConfig.mode === 'carousel';

  // Selector de modo de vista previa: '16:9' (Modo TV 4K) o '9:16' (Modo Vertical)
  const [previewAspectMode, setPreviewAspectMode] = useState<'16:9' | '9:16'>('16:9');

  // Transición suave de desvanecimiento (fade de 500ms) al cambiar entre anuncios
  const [displayedAd, setDisplayedAd] = useState<SponsorAd | null>(activeAd);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    if (!activeAd) {
      setDisplayedAd(null);
      setIsFading(false);
      return;
    }

    if (!displayedAd) {
      setDisplayedAd(activeAd);
      setIsFading(false);
      return;
    }

    if (activeAd.id === displayedAd.id) {
      setDisplayedAd(activeAd);
      return;
    }

    setIsFading(true);
    const fadeTimer = window.setTimeout(() => {
      setDisplayedAd(activeAd);
      setIsFading(false);
    }, 250);

    return () => window.clearTimeout(fadeTimer);
  }, [activeAd, displayedAd]);

  const currentAd = displayedAd || activeAd;

  return (
    <div className="rounded-3xl bg-[#0B0C12] border border-indigo-500/40 p-5 sm:p-6 shadow-[0_0_30px_rgba(99,102,241,0.12)] space-y-5">
      {/* Cabecera del Widget */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-widest text-indigo-400 font-bold">
            <Tv className="w-3.5 h-3.5 text-indigo-400" />
            <span>{t.tvSponsorSystem.widgetBadge}</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F4F4F6] mt-0.5">
            {t.tvSponsorSystem.widgetTitle}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            {t.tvSponsorSystem.widgetSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Selector Modo TV 4K (16:9) vs Modo Vertical (9:16) */}
          <div className="inline-flex p-1 rounded-xl bg-zinc-950 border border-zinc-800">
            <button
              type="button"
              onClick={() => setPreviewAspectMode('16:9')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                previewAspectMode === '16:9'
                  ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-500/50'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Modo TV 4K (16:9)</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewAspectMode('9:16')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                previewAspectMode === '9:16'
                  ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-500/50'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Modo Vertical (9:16)</span>
            </button>
          </div>

          {/* Botón Modo Carrusel Automático */}
          <button
            type="button"
            onClick={onSetCarouselMode}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all shrink-0 ${
              isCarousel
                ? 'bg-indigo-500 text-white shadow-[0_0_18px_rgba(99,102,241,0.45)] border border-indigo-400'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{t.tvSponsorSystem.carouselModeBtn}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Monitor LED en Tiempo Real (7 columnas) con dimensiones dinámicas 16:9 o 9:16 */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div
            className={`relative rounded-2xl bg-zinc-950 border-2 border-indigo-500/70 shadow-[0_0_25px_rgba(99,102,241,0.35)] overflow-hidden select-none transition-all duration-500 ease-in-out ${
              previewAspectMode === '9:16'
                ? 'w-full max-w-[270px] aspect-[9/16]'
                : 'w-full aspect-[16/9]'
            }`}
          >
            {currentAd ? (
              <div
                className={`relative w-full h-full transition-opacity duration-500 ease-in-out ${
                  isFading ? 'opacity-0' : 'opacity-100'
                }`}
              >
                {currentAd.imageUrl ? (
                  <img
                    src={currentAd.imageUrl}
                    alt={currentAd.sponsorName}
                    className="w-full h-full object-cover transition-transform duration-700"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-zinc-950 to-amber-950/50 flex items-center justify-center">
                    <Sparkles className="w-10 h-10 text-amber-400/50" />
                  </div>
                )}

                {/* Gradiente oscuro para legibilidad perfecta */}
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/45 to-transparent" />

                {/* Barra Superior del Monitor TV */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950/85 backdrop-blur-md border border-indigo-500/50 text-[10px] font-mono-tabular font-bold text-indigo-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>{t.tvSponsorSystem.tvLiveBadge}</span>
                  </span>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono-tabular font-bold backdrop-blur-md border ${
                      isCarousel
                        ? 'bg-indigo-950/85 border-indigo-400/50 text-indigo-200'
                        : 'bg-amber-500/90 border-amber-300 text-zinc-950'
                    }`}
                  >
                    {isCarousel
                      ? `${t.tvSponsorSystem.carouselActiveBadge} (${
                          activeIndex + 1
                        }/${tvSponsors.length})`
                      : t.tvSponsorSystem.pinnedModeBadge}
                  </span>
                </div>

                {/* Franja Inferior Semitransparente con Nombre y Descripción Breve */}
                <div className="absolute bottom-0 inset-x-0 p-3.5 sm:p-4 bg-zinc-950/85 backdrop-blur-md border-t border-indigo-500/30 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular uppercase tracking-wider font-extrabold text-amber-400 truncate">
                      {currentAd.sponsorName}
                    </span>
                    <div className="flex items-center gap-2.5 text-[10px] font-mono-tabular text-zinc-400 shrink-0">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3 text-amber-400" />
                        {currentAd.impressions.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <MousePointerClick className="w-3 h-3 text-emerald-400" />
                        {currentAd.clicks.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="text-sm sm:text-base font-display font-bold text-white truncate">
                    {currentAd.headline}
                  </div>
                  <p className="text-xs text-zinc-300 line-clamp-2 leading-snug">
                    {currentAd.shortDescription || currentAd.offerText}
                  </p>
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-zinc-950 via-[#0E101A] to-indigo-950/30">
                <Radio className="w-8 h-8 text-indigo-400 mb-2 animate-pulse" />
                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-indigo-300 tracking-wider">
                  {t.tvSponsorSystem.defaultTvScreenText}
                </div>
                <p className="text-[11px] text-zinc-400 max-w-xs mt-1.5">
                  {t.tvSponsorSystem.noTvSponsorsMsg}
                </p>
              </div>
            )}
          </div>

          {/* Base decorativa del Monitor LED */}
          <div className="mx-auto w-28 h-1.5 rounded-b-full bg-indigo-500/50 shadow-[0_0_12px_rgba(99,102,241,0.6)]" />
        </div>

        {/* Selector Rápido de Patrocinadores para TV (5 columnas) */}
        <div className="lg:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono-tabular uppercase tracking-wider text-zinc-400">
            <span>Patrocinadores en Pauta TV ({tvSponsors.length})</span>
            {isCarousel && tvSponsors.length > 1 && (
              <span className="text-indigo-400 font-bold">Rotando cada 6s · Fade 500ms</span>
            )}
          </div>

          {tvSponsors.length === 0 ? (
            <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 text-xs text-zinc-400">
              {t.tvSponsorSystem.noTvSponsorsMsg}
            </div>
          ) : (
            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
              {tvSponsors.map((sp) => {
                const isCurrentlyShowing = activeAd?.id === sp.id;
                const isPinned =
                  broadcastConfig.mode === 'pinned' &&
                  broadcastConfig.pinnedSponsorId === sp.id;

                return (
                  <div
                    key={sp.id}
                    className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                      isCurrentlyShowing
                        ? 'bg-indigo-950/40 border-indigo-500/70 shadow-[0_0_15px_rgba(99,102,241,0.2)]'
                        : 'bg-[#12131C] border-zinc-800/90 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-9 rounded-lg bg-zinc-900 border border-zinc-700 overflow-hidden shrink-0">
                        {sp.imageUrl ? (
                          <img
                            src={sp.imageUrl}
                            alt={sp.sponsorName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-amber-400 font-bold">
                            TV
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          {isCurrentlyShowing && (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                          )}
                          <span className="truncate">{sp.sponsorName}</span>
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate">
                          {sp.shortDescription || sp.offerText}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        isPinned ? onSetCarouselMode() : onPinSponsor(sp.id)
                      }
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                        isPinned
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-zinc-900 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                      }`}
                    >
                      <Pin className="w-3 h-3 shrink-0" />
                      <span>
                        {isPinned
                          ? t.tvSponsorSystem.pinnedNowBtn
                          : t.tvSponsorSystem.pinToTvBtn}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
