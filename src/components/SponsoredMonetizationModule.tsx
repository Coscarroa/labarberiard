/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo de Monetización por Vistas e Interacción (Espacios Patrocinados Locales + Pantalla TV 2D).
 * - Incluye estructura `SponsorAd` (`SponsoredPlacement`) con soporte de carga de imagen Base64
 *   (`FileReader`) o URL externa, descripción breve comercial (`maxLength={90}`) e interruptor
 *   "Proyectar en Pantalla TV" (`showOnTv: boolean`).
 * - Hook `useAdTracker` para contabilizar impresiones y clics desde la vitrina o desde la
 *   Pantalla TV interactiva del Mapa 2D.
 * - Hook `useLiveTvSponsorAd` que sincroniza en vivo el Widget de Control de Pantalla TV
 *   en Administración y el elemento `type === 'tv'` del Mapa Visual de Estaciones.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Eye,
  MousePointerClick,
  Trash2,
  ExternalLink,
  Megaphone,
  ToggleLeft,
  ToggleRight,
  TrendingUp,
  Edit3,
  Upload,
  Tv,
  Image as ImageIcon,
} from 'lucide-react';
import { SaveButton } from './ui/SaveButton';
import { useLanguage } from '../context/LanguageContext';
import { TvAdControllerWidget } from './TvAdControllerWidget';

export interface SponsoredPlacement {
  id: string;
  sponsorName: string;
  headline: string;
  offerText: string;
  /** Descripción breve comercial (máx. 90 caracteres) proyectada junto a la foto en Pantalla TV */
  shortDescription?: string;
  /** Imagen del patrocinador en Base64 (FileReader) o URL externa */
  imageUrl?: string;
  /** Interruptor para proyectar o pausar este anuncio en la Pantalla TV del local y Mapa 2D */
  showOnTv?: boolean;
  ctaLabel: string;
  targetUrl: string;
  cpmUsd: number;
  cpcUsd: number;
  impressions: number;
  clicks: number;
  active: boolean;
}

export type SponsorAd = SponsoredPlacement;

export type TvSponsorCardStyle = 'glass' | 'vip_gold' | 'full_overlay';

export interface TvBroadcastConfig {
  mode: 'carousel' | 'pinned';
  pinnedSponsorId: string | null;
  rotationIntervalSeconds?: 5 | 10 | 15 | 30;
  cardStyle?: TvSponsorCardStyle;
}

export const SPONSORED_STORAGE_KEY = 'rd_scranton_sponsored_slots_v1';
export const SPONSORED_SYNC_EVENT = 'rd-sponsored-analytics-updated';
export const TV_BROADCAST_CONFIG_KEY = 'rd_scranton_tv_broadcast_config_v1';
export const TV_BROADCAST_SYNC_EVENT = 'rd-tv-broadcast-config-updated';

const INITIAL_SPONSORED_SLOTS: SponsoredPlacement[] = [
  {
    id: 'sp-1',
    sponsorName: 'Caballero Lab Scranton',
    headline: 'Kit Barba & Pomada Mate — 15% OFF Clientes VIP',
    offerText:
      'Disponible en recepción de La Barbería RD · Formulado para clima frío de Pensilvania.',
    shortDescription:
      '15% OFF en Kit de Barba Imperial y Pomada Mate presentando tu turno VIP en recepción.',
    imageUrl:
      'https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&w=900&q=80',
    showOnTv: true,
    ctaLabel: 'Ver en Tienda',
    targetUrl: '#tienda',
    cpmUsd: 18,
    cpcUsd: 0.45,
    impressions: 6420,
    clicks: 312,
    active: true,
  },
  {
    id: 'sp-2',
    sponsorName: 'Colmado & Café Cibao — Lackawanna Ave',
    headline: 'Café Dominicano Colado + Empanada por $4.50',
    offerText:
      'A 2 cuadras de la barbería. Presenta tu ticket de corte o código QR VIP.',
    shortDescription:
      'Café dominicano recién colado + empanada artesanal por $4.50 con tu QR de la barbería.',
    imageUrl:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
    showOnTv: true,
    ctaLabel: 'Solicitar Promo',
    targetUrl: 'https://wa.me/15705550190',
    cpmUsd: 15,
    cpcUsd: 0.35,
    impressions: 4890,
    clicks: 218,
    active: true,
  },
  {
    id: 'sp-3',
    sponsorName: 'Scranton Prestige Auto Detailing',
    headline: 'Lavado Interior & Cerámica Express mientras te recortas',
    offerText:
      'Recogida y entrega frente a la barbería con 20% de descuento para socios Patrón.',
    shortDescription:
      '20% de descuento en lavado completo y detallado presentando tu turno de barbería.',
    imageUrl:
      'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=900&q=80',
    showOnTv: true,
    ctaLabel: 'Agendar Lavado',
    targetUrl: 'https://wa.me/15705550195',
    cpmUsd: 22,
    cpcUsd: 0.6,
    impressions: 3510,
    clicks: 164,
    active: true,
  },
];

const FALLBACK_IMAGES_BY_ID: Record<string, string> = {
  'sp-1':
    'https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&w=900&q=80',
  'sp-2':
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
  'sp-3':
    'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=900&q=80',
};

export function loadSponsoredPlacements(): SponsoredPlacement[] {
  try {
    const saved = localStorage.getItem(SPONSORED_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item: SponsoredPlacement) => ({
          ...item,
          imageUrl:
            item.imageUrl ||
            FALLBACK_IMAGES_BY_ID[item.id] ||
            INITIAL_SPONSORED_SLOTS[0].imageUrl,
          shortDescription: (item.shortDescription || item.offerText || '').slice(
            0,
            90
          ),
          showOnTv: item.showOnTv !== undefined ? item.showOnTv : Boolean(item.active),
        }));
      }
    }
  } catch {}
  return INITIAL_SPONSORED_SLOTS;
}

export function saveSponsoredPlacements(items: SponsoredPlacement[]): void {
  try {
    localStorage.setItem(SPONSORED_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(SPONSORED_SYNC_EVENT));
  } catch {}
}

export function loadTvBroadcastConfig(): TvBroadcastConfig {
  try {
    const raw = localStorage.getItem(TV_BROADCAST_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.mode === 'carousel' || parsed.mode === 'pinned')) {
        const validIntervals = [5, 10, 15, 30];
        const interval = validIntervals.includes(
          Number(parsed.rotationIntervalSeconds)
        )
          ? (Number(parsed.rotationIntervalSeconds) as 5 | 10 | 15 | 30)
          : 10;
        const validStyles: TvSponsorCardStyle[] = [
          'glass',
          'vip_gold',
          'full_overlay',
        ];
        const cardStyle = validStyles.includes(parsed.cardStyle)
          ? (parsed.cardStyle as TvSponsorCardStyle)
          : 'glass';
        return {
          mode: parsed.mode,
          pinnedSponsorId: parsed.pinnedSponsorId || null,
          rotationIntervalSeconds: interval,
          cardStyle,
        };
      }
    }
  } catch {}
  return {
    mode: 'carousel',
    pinnedSponsorId: null,
    rotationIntervalSeconds: 10,
    cardStyle: 'glass',
  };
}

export function saveTvBroadcastConfig(config: TvBroadcastConfig): void {
  try {
    localStorage.setItem(TV_BROADCAST_CONFIG_KEY, JSON.stringify(config));
    window.dispatchEvent(new Event(TV_BROADCAST_SYNC_EVENT));
  } catch {}
}

export function isSafeExternalOrAnchorUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('#') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

/**
 * Registra 1 vista/impresión o 1 clic de monetización para cualquier anuncio patrocinado
 * (usado tanto en la vitrina de beneficios como en la Pantalla TV interactiva del Mapa 2D).
 */
export function useAdTracker() {
  const trackImpression = useCallback((sponsorId: string) => {
    if (!sponsorId) return;
    const current = loadSponsoredPlacements();
    const updated = current.map((s) =>
      s.id === sponsorId ? { ...s, impressions: s.impressions + 1 } : s
    );
    saveSponsoredPlacements(updated);
  }, []);

  const trackClick = useCallback((sponsorId: string) => {
    if (!sponsorId) return;
    const current = loadSponsoredPlacements();
    const updated = current.map((s) =>
      s.id === sponsorId ? { ...s, clicks: s.clicks + 1 } : s
    );
    saveSponsoredPlacements(updated);
  }, []);

  return { trackImpression, trackClick };
}

/**
 * Hook reactivo compartido entre `TvAdControllerWidget` (Admin), `TvLayoutCustomizer`,
 * `TvDisplayScreen` y `FloorElementRender` (Mapa 2D) para mantener sincronizada la rotación
 * automática o el anuncio fijado.
 */
export function useLiveTvSponsorAd() {
  const [slots, setSlots] = useState<SponsoredPlacement[]>(() =>
    loadSponsoredPlacements()
  );
  const [broadcastConfig, setBroadcastConfig] = useState<TvBroadcastConfig>(() =>
    loadTvBroadcastConfig()
  );
  const rotationMs =
    (broadcastConfig.rotationIntervalSeconds || 10) * 1000;
  const [tickIndex, setTickIndex] = useState<number>(() =>
    Math.floor(Date.now() / rotationMs)
  );

  useEffect(() => {
    const syncSlots = () => setSlots(loadSponsoredPlacements());
    const syncConfig = () => setBroadcastConfig(loadTvBroadcastConfig());

    window.addEventListener(SPONSORED_SYNC_EVENT, syncSlots);
    window.addEventListener(TV_BROADCAST_SYNC_EVENT, syncConfig);
    window.addEventListener('storage', () => {
      syncSlots();
      syncConfig();
    });

    return () => {
      window.removeEventListener(SPONSORED_SYNC_EVENT, syncSlots);
      window.removeEventListener(TV_BROADCAST_SYNC_EVENT, syncConfig);
    };
  }, []);

  const tvSponsors = slots.filter((s) => s.active && s.showOnTv);

  useEffect(() => {
    if (broadcastConfig.mode !== 'carousel' || tvSponsors.length <= 1) return;
    const interval = window.setInterval(() => {
      setTickIndex(Math.floor(Date.now() / rotationMs));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [broadcastConfig.mode, tvSponsors.length, rotationMs]);

  let activeAd: SponsorAd | null = null;
  let activeIndex = 0;

  if (tvSponsors.length > 0) {
    if (
      broadcastConfig.mode === 'pinned' &&
      broadcastConfig.pinnedSponsorId
    ) {
      const pinnedIdx = tvSponsors.findIndex(
        (s) => s.id === broadcastConfig.pinnedSponsorId
      );
      if (pinnedIdx !== -1) {
        activeIndex = pinnedIdx;
        activeAd = tvSponsors[pinnedIdx];
      } else {
        activeIndex = tickIndex % tvSponsors.length;
        activeAd = tvSponsors[activeIndex];
      }
    } else {
      activeIndex = tickIndex % tvSponsors.length;
      activeAd = tvSponsors[activeIndex];
    }
  }

  const setCarouselMode = useCallback(() => {
    const current = loadTvBroadcastConfig();
    const next: TvBroadcastConfig = {
      ...current,
      mode: 'carousel',
      pinnedSponsorId: null,
    };
    saveTvBroadcastConfig(next);
    setBroadcastConfig(next);
  }, []);

  const pinSponsorToTv = useCallback((sponsorId: string) => {
    const current = loadTvBroadcastConfig();
    const next: TvBroadcastConfig = {
      ...current,
      mode: 'pinned',
      pinnedSponsorId: sponsorId,
    };
    saveTvBroadcastConfig(next);
    setBroadcastConfig(next);
  }, []);

  return {
    allSponsors: slots,
    tvSponsors,
    activeAd,
    activeIndex,
    broadcastConfig,
    setCarouselMode,
    pinSponsorToTv,
  };
}

/**
 * Vitrina pública de espacios patrocinados locales con tracking real de impresiones
 * mediante IntersectionObserver y conteo real de clics.
 */
export const SponsoredShowcaseStrip: React.FC<{
  onNavigateInternal?: (anchor: string) => void;
}> = ({ onNavigateInternal }) => {
  const [slots, setSlots] = useState<SponsoredPlacement[]>(() =>
    loadSponsoredPlacements()
  );
  const trackedInSessionRef = useRef<Set<string>>(new Set());
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const sync = () => setSlots(loadSponsoredPlacements());
    window.addEventListener(SPONSORED_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SPONSORED_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const activeSlots = slots.filter((s) => s.active);

  // IntersectionObserver real: registra 1 impresión cuando la tarjeta alcanza >=50% visible
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || activeSlots.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const newlyViewedIds: string[] = [];
        entries.forEach((entry) => {
          const slotId = (entry.target as HTMLElement).dataset.sponsorId;
          if (
            entry.isIntersecting &&
            entry.intersectionRatio >= 0.5 &&
            slotId &&
            !trackedInSessionRef.current.has(slotId)
          ) {
            trackedInSessionRef.current.add(slotId);
            newlyViewedIds.push(slotId);
          }
        });

        if (newlyViewedIds.length > 0) {
          const current = loadSponsoredPlacements();
          const updated = current.map((s) =>
            newlyViewedIds.includes(s.id)
              ? { ...s, impressions: s.impressions + 1 }
              : s
          );
          saveSponsoredPlacements(updated);
          setSlots(updated);
        }
      },
      { threshold: 0.5 }
    );

    activeSlots.forEach((slot) => {
      const el = cardRefs.current[slot.id];
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [activeSlots.map((s) => s.id).join(',')]);

  if (activeSlots.length === 0) return null;

  const handleSponsorClick = (slot: SponsoredPlacement) => {
    const current = loadSponsoredPlacements();
    const updated = current.map((s) =>
      s.id === slot.id ? { ...s, clicks: s.clicks + 1 } : s
    );
    saveSponsoredPlacements(updated);
    setSlots(updated);

    if (slot.targetUrl.startsWith('#') && onNavigateInternal) {
      onNavigateInternal(slot.targetUrl);
    }
  };

  return (
    <section className="bg-[#14151D] border border-[#26262E] rounded-3xl p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#26262E]">
        <div>
          <span className="text-xs font-mono-tabular text-[#D9A05B] font-semibold">
            Aliados Locales en Scranton, PA
          </span>
          <h2 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
            Beneficios &amp; Espacios Patrocinados
          </h2>
        </div>
        <span className="text-xs text-[#A1A1AA]">
          Promociones exclusivas para clientes de la barbería
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {activeSlots.map((slot) => {
          const safeHref = isSafeExternalOrAnchorUrl(slot.targetUrl)
            ? slot.targetUrl
            : '#tienda';
          const isExternal = safeHref.startsWith('http');

          return (
            <article
              key={slot.id}
              data-sponsor-id={slot.id}
              ref={(el) => {
                cardRefs.current[slot.id] = el;
              }}
              className="rounded-2xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B]/50 transition-colors overflow-hidden flex flex-col justify-between"
            >
              <div>
                {slot.imageUrl && (
                  <div className="relative h-36 w-full bg-zinc-900 overflow-hidden border-b border-[#26262E]">
                    <img
                      src={slot.imageUrl}
                      alt={slot.sponsorName}
                      className="w-full h-full object-cover"
                    />
                    {slot.showOnTv && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-zinc-950/85 border border-indigo-500/50 text-[10px] font-mono-tabular font-bold text-indigo-300 flex items-center gap-1">
                        <Tv className="w-3 h-3" />
                        <span>TV</span>
                      </span>
                    )}
                  </div>
                )}
                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#A1A1AA]">
                    <span className="font-semibold text-[#D9A05B] truncate">
                      {slot.sponsorName}
                    </span>
                    <span className="font-mono-tabular shrink-0">Patrocinado</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#F4F4F6] leading-snug">
                    {slot.headline}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    {slot.shortDescription || slot.offerText}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5">
                {isExternal ? (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleSponsorClick(slot)}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#14151D] border border-[#D9A05B]/50 hover:bg-[#D9A05B] text-[#D9A05B] hover:text-[#090A0F] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{slot.ctaLabel}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSponsorClick(slot)}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#14151D] border border-[#D9A05B]/50 hover:bg-[#D9A05B] text-[#D9A05B] hover:text-[#090A0F] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <span>{slot.ctaLabel}</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

/**
 * Panel Administrativo de Monetización por Vistas e Interacción (CRUD + Carga de Imagen + Widget TV + Analítica)
 */
export const SponsoredMonetizationAdmin: React.FC = () => {
  const { t } = useLanguage();
  const [slots, setSlots] = useState<SponsoredPlacement[]>(() =>
    loadSponsoredPlacements()
  );
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [savedTrigger, setSavedTrigger] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    sponsorName: '',
    headline: '',
    shortDescription: '',
    imageUrl: '',
    showOnTv: true,
    ctaLabel: 'Ver oferta / Canjear',
    targetUrl: 'https://wa.me/15705550199',
    cpmUsd: '18',
    cpcUsd: '0.45',
  });

  const {
    tvSponsors,
    activeAd,
    activeIndex,
    broadcastConfig,
    setCarouselMode,
    pinSponsorToTv,
  } = useLiveTvSponsorAd();

  useEffect(() => {
    const sync = () => setSlots(loadSponsoredPlacements());
    window.addEventListener(SPONSORED_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SPONSORED_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const totalImpressions = slots.reduce((s, item) => s + item.impressions, 0);
  const totalClicks = slots.reduce((s, item) => s + item.clicks, 0);
  const avgCtr =
    totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : '0.00';
  const estimatedAdRevenue = slots.reduce(
    (sum, item) => sum + (item.impressions / 1000) * item.cpmUsd + item.clicks * item.cpcUsd,
    0
  );

  // Convierte la foto subida a Base64 (FileReader) para guardarla en estado y localStorage
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIsDirty(true);
        setForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddSponsor = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.sponsorName.trim().length < 2 || form.headline.trim().length < 3) {
      return;
    }

    const cleanShortDesc =
      form.shortDescription.trim().slice(0, 90) ||
      'Promoción exclusiva presentando tu turno de barbería.';
    const cleanImageUrl =
      form.imageUrl.trim() || INITIAL_SPONSORED_SLOTS[0].imageUrl;

    if (editingSlotId) {
      const updated = slots.map((item) =>
        item.id === editingSlotId
          ? {
              ...item,
              sponsorName: form.sponsorName.trim(),
              headline: form.headline.trim(),
              offerText: cleanShortDesc,
              shortDescription: cleanShortDesc,
              imageUrl: cleanImageUrl,
              showOnTv: form.showOnTv,
              ctaLabel: form.ctaLabel.trim() || 'Ver oferta / Canjear',
              targetUrl: isSafeExternalOrAnchorUrl(form.targetUrl)
                ? form.targetUrl.trim()
                : '#tienda',
              cpmUsd: Math.max(1, Number(form.cpmUsd) || 15),
              cpcUsd: Math.max(0.05, Number(form.cpcUsd) || 0.35),
            }
          : item
      );
      saveSponsoredPlacements(updated);
      setSlots(updated);
      setEditingSlotId(null);
    } else {
      const newItem: SponsoredPlacement = {
        id: `sp-${Date.now()}`,
        sponsorName: form.sponsorName.trim(),
        headline: form.headline.trim(),
        offerText: cleanShortDesc,
        shortDescription: cleanShortDesc,
        imageUrl: cleanImageUrl,
        showOnTv: form.showOnTv,
        ctaLabel: form.ctaLabel.trim() || 'Ver oferta / Canjear',
        targetUrl: isSafeExternalOrAnchorUrl(form.targetUrl)
          ? form.targetUrl.trim()
          : '#tienda',
        cpmUsd: Math.max(1, Number(form.cpmUsd) || 15),
        cpcUsd: Math.max(0.05, Number(form.cpcUsd) || 0.35),
        impressions: 0,
        clicks: 0,
        active: true,
      };
      const updated = [newItem, ...slots];
      saveSponsoredPlacements(updated);
      setSlots(updated);
    }

    setIsDirty(false);
    setSavedTrigger((n) => n + 1);
    setForm({
      sponsorName: '',
      headline: '',
      shortDescription: '',
      imageUrl: '',
      showOnTv: true,
      ctaLabel: 'Ver oferta / Canjear',
      targetUrl: 'https://wa.me/15705550199',
      cpmUsd: '18',
      cpcUsd: '0.45',
    });
  };

  const handleStartEditSlot = (slot: SponsoredPlacement) => {
    setEditingSlotId(slot.id);
    setForm({
      sponsorName: slot.sponsorName,
      headline: slot.headline,
      shortDescription: (slot.shortDescription || slot.offerText || '').slice(0, 90),
      imageUrl: slot.imageUrl || '',
      showOnTv: Boolean(slot.showOnTv),
      ctaLabel: slot.ctaLabel,
      targetUrl: slot.targetUrl,
      cpmUsd: String(slot.cpmUsd),
      cpcUsd: String(slot.cpcUsd),
    });
    setIsDirty(true);
  };

  const handleToggleActive = (id: string) => {
    const updated = slots.map((s) =>
      s.id === id ? { ...s, active: !s.active } : s
    );
    saveSponsoredPlacements(updated);
    setSlots(updated);
  };

  const handleToggleShowOnTv = (id: string) => {
    const updated = slots.map((s) =>
      s.id === id ? { ...s, showOnTv: !s.showOnTv } : s
    );
    saveSponsoredPlacements(updated);
    setSlots(updated);
  };

  const handleDelete = (id: string) => {
    const updated = slots.filter((s) => s.id !== id);
    saveSponsoredPlacements(updated);
    setSlots(updated);
  };

  return (
    <section className="bg-[#14151D] border border-[#26262E] rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
        <div>
          <div className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold flex items-center gap-1.5">
            <Megaphone className="w-4 h-4" />
            <span>MONETIZACIÓN POR VISTAS E INTERACCIÓN (INTERSECTION OBSERVER &amp; TV 2D)</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F4F4F6] mt-1">
            Gestor de Espacios Patrocinados Locales
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#090A0F] border border-[#26262E]">
            <div className="text-[10px] font-mono-tabular text-[#A1A1AA] flex items-center gap-1">
              <Eye className="w-3 h-3 text-[#D9A05B]" />
              <span>IMPRESIONES</span>
            </div>
            <div className="font-mono-tabular text-lg font-bold text-[#F4F4F6]">
              {totalImpressions.toLocaleString()}
            </div>
          </div>
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#090A0F] border border-[#26262E]">
            <div className="text-[10px] font-mono-tabular text-[#A1A1AA] flex items-center gap-1">
              <MousePointerClick className="w-3 h-3 text-[#22C55E]" />
              <span>CLICS</span>
            </div>
            <div className="font-mono-tabular text-lg font-bold text-[#22C55E]">
              {totalClicks.toLocaleString()}
            </div>
          </div>
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#090A0F] border border-[#26262E]">
            <div className="text-[10px] font-mono-tabular text-[#A1A1AA]">
              CTR PROMEDIO
            </div>
            <div className="font-mono-tabular text-lg font-bold text-[#D9A05B]">
              {avgCtr}%
            </div>
          </div>
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#090A0F] border border-[#26262E]">
            <div className="text-[10px] font-mono-tabular text-[#A1A1AA] flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-[#22C55E]" />
              <span>INGRESO EST.</span>
            </div>
            <div className="font-mono-tabular text-lg font-bold text-[#22C55E]">
              ${estimatedAdRevenue.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* WIDGET INTERACTIVO DE CONTROL Y VISTA PREVIA DE PANTALLA TV */}
      <TvAdControllerWidget
        tvSponsors={tvSponsors}
        activeAd={activeAd}
        activeIndex={activeIndex}
        broadcastConfig={broadcastConfig}
        onSetCarouselMode={setCarouselMode}
        onPinSponsor={pinSponsorToTv}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulario Espacio Patrocinado con Carga de Imagen Base64 / URL y Descripción Comercial */}
        <form
          onSubmit={handleAddSponsor}
          className="lg:col-span-5 p-5 rounded-2xl bg-[#090A0F] border border-[#26262E] space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
              {editingSlotId
                ? 'Editar Espacio Patrocinado'
                : 'Nuevo Espacio Patrocinado'}
            </h3>
            {editingSlotId && (
              <button
                type="button"
                onClick={() => {
                  setEditingSlotId(null);
                  setIsDirty(false);
                  setForm({
                    sponsorName: '',
                    headline: '',
                    shortDescription: '',
                    imageUrl: '',
                    showOnTv: true,
                    ctaLabel: 'Ver oferta / Canjear',
                    targetUrl: 'https://wa.me/15705550199',
                    cpmUsd: '18',
                    cpcUsd: '0.45',
                  });
                }}
                className="text-xs text-[#A1A1AA] hover:text-[#F4F4F6] underline cursor-pointer"
              >
                Cancelar edición
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F4F4F6] mb-1">
              Negocio Patrocinador *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Café Cibao Scranton"
              value={form.sponsorName}
              onChange={(e) => {
                setIsDirty(true);
                setForm({ ...form, sponsorName: e.target.value });
              }}
              className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#14151D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F4F4F6] mb-1">
              Titular de la Oferta *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. 15% OFF presentando tu QR VIP"
              value={form.headline}
              onChange={(e) => {
                setIsDirty(true);
                setForm({ ...form, headline: e.target.value });
              }}
              className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#14151D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
            />
          </div>

          {/* 1. Carga de Imagen del Patrocinador (Archivo Base64 + URL Externa + Miniatura) */}
          <div className="space-y-2 p-3 rounded-xl bg-[#14151D] border border-[#26262E]">
            <label className="block text-xs font-semibold text-[#F4F4F6]">
              {t.tvSponsorSystem.uploadImageLabel}
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#090A0F] hover:bg-[#D9A05B]/15 border border-[#D9A05B]/50 text-xs font-bold text-[#D9A05B] flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.tvSponsorSystem.uploadFileBtn}</span>
              </button>
              <input
                type="text"
                placeholder={t.tvSponsorSystem.imageUrlPlaceholder}
                value={
                  form.imageUrl.startsWith('data:image/')
                    ? ''
                    : form.imageUrl
                }
                onChange={(e) => {
                  setIsDirty(true);
                  setForm({ ...form, imageUrl: e.target.value });
                }}
                className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-[#090A0F] border border-[#26262E] rounded-xl text-[#F4F4F6]"
              />
            </div>

            {/* Vista previa en miniatura inmediata */}
            {form.imageUrl ? (
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={form.imageUrl}
                    alt="Vista previa miniatura"
                    className="w-16 h-11 rounded-lg object-cover border border-[#D9A05B]/60 shrink-0"
                  />
                  <span className="text-[11px] text-emerald-400 font-semibold truncate">
                    ✓ {t.tvSponsorSystem.imagePreviewLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsDirty(true);
                    setForm({ ...form, imageUrl: '' });
                  }}
                  className="text-[11px] text-zinc-400 hover:text-red-400 cursor-pointer"
                >
                  Quitar
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Sube un archivo JPG/PNG/WebP o pega un enlace externo.</span>
              </div>
            )}
          </div>

          {/* 2. Descripción Breve Comercial (maxLength={90}) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-[#F4F4F6]">
                {t.tvSponsorSystem.shortDescLabel}
              </label>
              <span className="text-[10px] font-mono-tabular text-[#D9A05B]">
                {form.shortDescription.length}/90
              </span>
            </div>
            <input
              type="text"
              maxLength={90}
              placeholder={t.tvSponsorSystem.shortDescPlaceholder}
              value={form.shortDescription}
              onChange={(e) => {
                setIsDirty(true);
                setForm({
                  ...form,
                  shortDescription: e.target.value.slice(0, 90),
                });
              }}
              className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#14151D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
            />
          </div>

          {/* 3. Interruptor "Proyectar en Pantalla TV" (showOnTv: boolean) */}
          <div className="p-3 rounded-xl bg-[#14151D] border border-indigo-500/35 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#F4F4F6] flex items-center gap-1.5">
                <Tv className="w-3.5 h-3.5 text-indigo-400" />
                <span>{t.tvSponsorSystem.showOnTvLabel}</span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5">
                {t.tvSponsorSystem.showOnTvHint}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.showOnTv}
              onClick={() => {
                setIsDirty(true);
                setForm((prev) => ({ ...prev, showOnTv: !prev.showOnTv }));
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                form.showOnTv ? 'bg-indigo-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  form.showOnTv ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1">
                Tarifa CPM ($/1k)
              </label>
              <input
                type="number"
                step="1"
                min="1"
                value={form.cpmUsd}
                onChange={(e) => {
                  setIsDirty(true);
                  setForm({ ...form, cpmUsd: e.target.value });
                }}
                className="w-full min-h-[44px] px-3 py-2 text-xs font-mono-tabular bg-[#14151D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1">
                Tarifa CPC ($/clic)
              </label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={form.cpcUsd}
                onChange={(e) => {
                  setIsDirty(true);
                  setForm({ ...form, cpcUsd: e.target.value });
                }}
                className="w-full min-h-[44px] px-3 py-2 text-xs font-mono-tabular bg-[#14151D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F4F4F6] mb-1">
              Enlace Destino (https:// o #tienda)
            </label>
            <input
              type="text"
              value={form.targetUrl}
              onChange={(e) => {
                setIsDirty(true);
                setForm({ ...form, targetUrl: e.target.value });
              }}
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-mono-tabular bg-[#14151D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
            />
          </div>

          <SaveButton
            type="submit"
            label={t.saveSystem.saveSettings}
            isDirty={isDirty}
            externalSavedTrigger={savedTrigger}
            toastMessage={t.saveSystem.toastSettingsSaved}
            fullWidth
          />
        </form>

        {/* Listado de Espacios Patrocinados con Miniatura, Toggle TV y Analítica en Vivo */}
        <div className="lg:col-span-7 space-y-3">
          {slots.map((slot) => {
            const ctr =
              slot.impressions > 0
                ? ((slot.clicks / slot.impressions) * 100).toFixed(2)
                : '0.00';
            const estRev =
              (slot.impressions / 1000) * slot.cpmUsd + slot.clicks * slot.cpcUsd;

            return (
              <div
                key={slot.id}
                className={`p-4 rounded-2xl bg-[#090A0F] border ${
                  slot.active ? 'border-[#26262E]' : 'border-[#26262E] opacity-60'
                } flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {/* Miniatura de imagen del patrocinador */}
                  <div className="w-16 h-14 rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden shrink-0">
                    {slot.imageUrl ? (
                      <img
                        src={slot.imageUrl}
                        alt={slot.sponsorName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                        AD
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-[#D9A05B] truncate">
                        {slot.sponsorName}
                      </span>
                      <span className="text-[#A1A1AA]">·</span>
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold ${
                          slot.active ? 'text-[#22C55E]' : 'text-[#A1A1AA]'
                        }`}
                      >
                        {slot.active ? 'Activo' : 'Pausado'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#F4F4F6] truncate">
                      {slot.headline}
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-1">
                      {slot.shortDescription || slot.offerText}
                    </p>
                    <div className="text-[11px] font-mono-tabular text-[#A1A1AA] flex flex-wrap items-center gap-3 pt-0.5">
                      <span>{slot.impressions.toLocaleString()} vistas</span>
                      <span>{slot.clicks.toLocaleString()} clics</span>
                      <span>CTR {ctr}%</span>
                      <span className="text-[#22C55E] font-bold">
                        ${estRev.toFixed(2)} USD
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {/* Interruptor directo "Proyectar en Pantalla TV" */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(slot.showOnTv)}
                    onClick={() => handleToggleShowOnTv(slot.id)}
                    title={t.tvSponsorSystem.showOnTvLabel}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      slot.showOnTv
                        ? 'bg-indigo-500/20 border-indigo-500/60 text-indigo-300'
                        : 'bg-[#14151D] border-[#26262E] text-zinc-500'
                    }`}
                  >
                    <Tv className="w-3.5 h-3.5 shrink-0" />
                    <span>TV {slot.showOnTv ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartEditSlot(slot)}
                    title="Editar configuración de este patrocinador"
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#D9A05B]" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(slot.id)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
                  >
                    {slot.active ? (
                      <ToggleRight className="w-4 h-4 text-[#22C55E]" />
                    ) : (
                      <ToggleLeft className="w-4 h-4 text-[#A1A1AA]" />
                    )}
                    <span>{slot.active ? 'Pausar' : 'Activar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(slot.id)}
                    aria-label={`Eliminar patrocinador ${slot.sponsorName}`}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#EF4444] text-[#EF4444] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="pt-2 flex justify-end">
            <SaveButton
              label={t.saveSystem.saveSettings}
              toastMessage={t.saveSystem.toastSettingsSaved}
              onSave={() => {
                saveSponsoredPlacements(slots);
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
