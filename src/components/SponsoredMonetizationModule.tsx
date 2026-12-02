/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo de Monetización por Vistas e Interacción (Espacios Patrocinados Locales).
 * - SponsoredShowcaseStrip: muestra espacios patrocinados locales en la vista cliente
 *   registrando impresiones reales vía IntersectionObserver y clics reales en localStorage.
 * - SponsoredMonetizationAdmin: panel CRUD y analítica de impresiones, clics, CTR e
 *   ingresos estimados dentro del Portal Maestro de Administración.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Eye,
  MousePointerClick,
  Plus,
  Trash2,
  ExternalLink,
  Megaphone,
  ToggleLeft,
  ToggleRight,
  TrendingUp,
  Edit3,
} from 'lucide-react';
import { SaveButton } from './ui/SaveButton';
import { useLanguage } from '../context/LanguageContext';

export interface SponsoredPlacement {
  id: string;
  sponsorName: string;
  headline: string;
  offerText: string;
  ctaLabel: string;
  targetUrl: string;
  cpmUsd: number;
  cpcUsd: number;
  impressions: number;
  clicks: number;
  active: boolean;
}

export const SPONSORED_STORAGE_KEY = 'rd_scranton_sponsored_slots_v1';
export const SPONSORED_SYNC_EVENT = 'rd-sponsored-analytics-updated';

const INITIAL_SPONSORED_SLOTS: SponsoredPlacement[] = [
  {
    id: 'sp-1',
    sponsorName: 'Caballero Lab Scranton',
    headline: 'Kit Barba & Pomada Mate — 15% OFF Clientes VIP',
    offerText:
      'Disponible en recepción de La Barbería RD · Formulado para clima frío de Pensilvania.',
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
    ctaLabel: 'Agendar Lavado',
    targetUrl: 'https://wa.me/15705550195',
    cpmUsd: 22,
    cpcUsd: 0.6,
    impressions: 3510,
    clicks: 164,
    active: true,
  },
];

export function loadSponsoredPlacements(): SponsoredPlacement[] {
  try {
    const saved = localStorage.getItem(SPONSORED_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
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

function isSafeExternalOrAnchorUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('#') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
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
              className="p-5 rounded-2xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B]/50 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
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
                  {slot.offerText}
                </p>
              </div>

              {isExternal ? (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleSponsorClick(slot)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14151D] border border-[#D9A05B]/50 hover:bg-[#D9A05B] text-[#D9A05B] hover:text-[#090A0F] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>{slot.ctaLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSponsorClick(slot)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14151D] border border-[#D9A05B]/50 hover:bg-[#D9A05B] text-[#D9A05B] hover:text-[#090A0F] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>{slot.ctaLabel}</span>
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};

/**
 * Panel Administrativo de Monetización por Vistas e Interacción (CRUD + Analítica)
 */
export const SponsoredMonetizationAdmin: React.FC = () => {
  const { t } = useLanguage();
  const [slots, setSlots] = useState<SponsoredPlacement[]>(() =>
    loadSponsoredPlacements()
  );
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [savedTrigger, setSavedTrigger] = useState<number>(0);
  const [form, setForm] = useState({
    sponsorName: '',
    headline: '',
    offerText: '',
    ctaLabel: 'Ver Beneficio',
    targetUrl: 'https://wa.me/15705550199',
    cpmUsd: '18',
    cpcUsd: '0.45',
  });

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

  const handleAddSponsor = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.sponsorName.trim().length < 2 || form.headline.trim().length < 3) {
      return;
    }

    if (editingSlotId) {
      const updated = slots.map((item) =>
        item.id === editingSlotId
          ? {
              ...item,
              sponsorName: form.sponsorName.trim(),
              headline: form.headline.trim(),
              offerText:
                form.offerText.trim() || 'Promoción local en Scranton, PA.',
              ctaLabel: form.ctaLabel.trim() || 'Ver Oferta',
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
        offerText: form.offerText.trim() || 'Promoción local en Scranton, PA.',
        ctaLabel: form.ctaLabel.trim() || 'Ver Oferta',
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
      offerText: '',
      ctaLabel: 'Ver Beneficio',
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
      offerText: slot.offerText,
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
            <span>MONETIZACIÓN POR VISTAS E INTERACCIÓN (INTERSECTION OBSERVER)</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulario Espacio Patrocinado y Configuración Publicitaria */}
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
                    offerText: '',
                    ctaLabel: 'Ver Beneficio',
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
          <div>
            <label className="block text-xs font-semibold text-[#F4F4F6] mb-1">
              Descripción Breve
            </label>
            <input
              type="text"
              placeholder="Ubicación o beneficio exclusivo"
              value={form.offerText}
              onChange={(e) => {
                setIsDirty(true);
                setForm({ ...form, offerText: e.target.value });
              }}
              className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-[#14151D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
            />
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

        {/* Listado de Espacios y Analítica en Vivo */}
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
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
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
                  <div className="text-[11px] font-mono-tabular text-[#A1A1AA] flex flex-wrap items-center gap-3">
                    <span>{slot.impressions.toLocaleString()} vistas</span>
                    <span>{slot.clicks.toLocaleString()} clics</span>
                    <span>CTR {ctr}%</span>
                    <span className="text-[#22C55E] font-bold">
                      ${estRev.toFixed(2)} USD
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEditSlot(slot)}
                    title="Editar configuración de este patrocinador"
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#D9A05B]" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(slot.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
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
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-[#14151D] border border-[#26262E] hover:border-[#EF4444] text-[#EF4444] flex items-center justify-center cursor-pointer"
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
