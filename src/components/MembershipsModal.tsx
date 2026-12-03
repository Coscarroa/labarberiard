/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FUNCIONALIDAD 1: PASE MENSUAL "SIEMPRE FRESCO" + TARJETAS DE REGALO DIGITALES (MembershipsModal.tsx)
 * - 3 Niveles de suscripción configurables (Editables en Admin con SaveButton):
 *   1. Plan Quincenal ($55/mes): 2 cortes completos + perfilado de cejas.
 *   2. Plan Semanal Siempre Fresco ($95/mes): 4 cortes al mes (1 cada semana) + prioridad en Fila Virtual.
 *   3. Plan El Patrón Full ($130/mes): 4 cortes + 4 rituales de barba con vapor + 15% en productos.
 * - Si el cliente tiene membresía activa con cortes disponibles, "Agenda tu Turno" muestra el badge
 *   "Cubierto por tu Pase VIP ($0 a pagar hoy)" y descuenta 1 crédito al confirmar.
 * - Tarjetas de Regalo Digitales (Gift Cards WhatsApp) con montos ($25, $40, $60, $100),
 *   destinatario, dedicatoria y Voucher Digital Dorado con código único (ej. RD-GIFT-8492)
 *   enviable por WhatsApp y canjeable en Agenda tu Turno.
 */

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  MessageCircle,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { CloseButton } from './ui/CloseButton';
import { SaveButton, triggerSaveToast } from './ui/SaveButton';

export interface MembershipTier {
  id: 'quincenal' | 'semanal_fresco' | 'patron_full';
  name: string;
  priceMonthly: number;
  cutsPerMonth: number;
  badgeTag: string;
  perks: string[];
  popular?: boolean;
}

export interface ActiveClientMembership {
  tierId: MembershipTier['id'];
  tierName: string;
  priceMonthly: number;
  totalCutsPerMonth: number;
  remainingCuts: number;
  subscriberName: string;
  activatedAtIso: string;
  renewsAtLabel: string;
}

export interface DigitalGiftCardVoucher {
  code: string;
  initialAmount: number;
  remainingBalance: number;
  recipientName: string;
  senderName: string;
  dedication: string;
  createdAtIso: string;
}

export interface MembershipsStoreState {
  tiers: MembershipTier[];
  activeMembership: ActiveClientMembership | null;
  giftCards: DigitalGiftCardVoucher[];
}

export const MEMBERSHIPS_STORAGE_KEY = 'barber_rd_memberships_giftcards_v1';
export const MEMBERSHIPS_SYNC_EVENT = 'rd-memberships-giftcards-updated';

const DEFAULT_TIERS: MembershipTier[] = [
  {
    id: 'quincenal',
    name: 'Plan Quincenal',
    priceMonthly: 55,
    cutsPerMonth: 2,
    badgeTag: 'ESENCIAL · 2 CORTES/MES',
    perks: [
      '2 cortes completos al mes (cada 15 días)',
      'Perfilado de cejas con navaja incluido',
      'Recordatorio prioritario por WhatsApp',
    ],
  },
  {
    id: 'semanal_fresco',
    name: 'Plan Semanal Siempre Fresco',
    priceMonthly: 95,
    cutsPerMonth: 4,
    badgeTag: 'MÁS POPULAR · 1 POR SEMANA',
    popular: true,
    perks: [
      '4 cortes completos al mes (1 cada semana)',
      'Prioridad VIP en Fila Virtual sin espera',
      'Bebida de cortesía en cada visita',
    ],
  },
  {
    id: 'patron_full',
    name: 'Plan El Patrón Full',
    priceMonthly: 130,
    cutsPerMonth: 4,
    badgeTag: 'ELITE · CORTE + BARBA VAPOR',
    perks: [
      '4 cortes ejecutivos completos al mes',
      '4 rituales de barba con toalla caliente y vapor de ozono',
      '15% de descuento permanente en productos Grooming VIP',
    ],
  },
];

const DEFAULT_GIFT_CARDS: DigitalGiftCardVoucher[] = [
  {
    code: 'RD-GIFT-8492',
    initialAmount: 60,
    remainingBalance: 60,
    recipientName: 'Roberto Domínguez',
    senderName: 'Carlos Rodríguez',
    dedication:
      '¡Feliz cumpleaños hermano! Disfruta tu corte VIP y ritual de barba con vapor en La Barbería RD.',
    createdAtIso: new Date().toISOString(),
  },
  {
    code: 'RD-GIFT-2026',
    initialAmount: 40,
    remainingBalance: 40,
    recipientName: 'Mateo Jiménez',
    senderName: 'Familia Jiménez',
    dedication: 'Para que llegues siempre fresco al fin de semana.',
    createdAtIso: new Date().toISOString(),
  },
];

export function loadMembershipsState(): MembershipsStoreState {
  if (typeof window === 'undefined') {
    return {
      tiers: DEFAULT_TIERS,
      activeMembership: null,
      giftCards: DEFAULT_GIFT_CARDS,
    };
  }
  try {
    const raw = window.localStorage.getItem(MEMBERSHIPS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MembershipsStoreState;
      if (parsed && Array.isArray(parsed.tiers) && parsed.tiers.length === 3) {
        return {
          tiers: parsed.tiers,
          activeMembership: parsed.activeMembership || null,
          giftCards: Array.isArray(parsed.giftCards)
            ? parsed.giftCards
            : DEFAULT_GIFT_CARDS,
        };
      }
    }
  } catch {
    // Fallback
  }
  return {
    tiers: DEFAULT_TIERS,
    activeMembership: null,
    giftCards: DEFAULT_GIFT_CARDS,
  };
}

export function saveMembershipsState(state: MembershipsStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MEMBERSHIPS_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(MEMBERSHIPS_SYNC_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function consumeMembershipCutCredit(): ActiveClientMembership | null {
  const current = loadMembershipsState();
  if (!current.activeMembership || current.activeMembership.remainingCuts <= 0) {
    return current.activeMembership;
  }
  const updatedMembership: ActiveClientMembership = {
    ...current.activeMembership,
    remainingCuts: Math.max(0, current.activeMembership.remainingCuts - 1),
  };
  saveMembershipsState({
    ...current,
    activeMembership: updatedMembership,
  });
  return updatedMembership;
}

export function findGiftCardByCode(
  codeInput: string
): DigitalGiftCardVoucher | null {
  const clean = codeInput.trim().toUpperCase();
  if (!clean) return null;
  const current = loadMembershipsState();
  const match = current.giftCards.find(
    (g) => g.code.toUpperCase() === clean && g.remainingBalance > 0
  );
  return match || null;
}

export function redeemGiftCardBalance(
  codeInput: string,
  amountToDeduct: number
): DigitalGiftCardVoucher | null {
  const clean = codeInput.trim().toUpperCase();
  if (!clean || amountToDeduct <= 0) return null;
  const current = loadMembershipsState();
  let updatedCard: DigitalGiftCardVoucher | null = null;
  const nextCards = current.giftCards.map((card) => {
    if (card.code.toUpperCase() !== clean) return card;
    const nextBalance = Math.max(0, card.remainingBalance - amountToDeduct);
    updatedCard = {
      ...card,
      remainingBalance: nextBalance,
    };
    return updatedCard;
  });
  if (updatedCard) {
    saveMembershipsState({
      ...current,
      giftCards: nextCards,
    });
  }
  return updatedCard;
}

export interface MembershipsModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientName?: string;
  isAdminOrBarber?: boolean;
  initialTab?: 'passes' | 'giftcards' | 'admin';
  onGoToBooking?: () => void;
}

const GIFT_AMOUNTS = [25, 40, 60, 100];

export const MembershipsModal: React.FC<MembershipsModalProps> = ({
  isOpen,
  onClose,
  clientName = 'Carlos Rodríguez',
  isAdminOrBarber = false,
  initialTab = 'passes',
  onGoToBooking,
}) => {
  const { t } = useLanguage();
  const [store, setStore] = useState<MembershipsStoreState>(() =>
    loadMembershipsState()
  );
  const [activeTab, setActiveTab] = useState<'passes' | 'giftcards' | 'admin'>(
    initialTab
  );

  // Estado para creación de Tarjetas de Regalo (Gift Cards WhatsApp)
  const [giftAmount, setGiftAmount] = useState<number>(60);
  const [recipientName, setRecipientName] = useState<string>('');
  const [senderName, setSenderName] = useState<string>(clientName);
  const [dedication, setDedication] = useState<string>(
    '¡Disfruta tu experiencia de corte y ritual VIP en La Barbería RD!'
  );
  const [generatedVoucher, setGeneratedVoucher] =
    useState<DigitalGiftCardVoucher | null>(() => {
      const initial = loadMembershipsState();
      return initial.giftCards[0] || null;
    });
  const [copiedCode, setCopiedCode] = useState(false);

  // Estado para edición de los 3 planes en Admin
  const [editableTiers, setEditableTiers] = useState<MembershipTier[]>(() =>
    loadMembershipsState().tiers
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    const syncHandler = () => {
      const fresh = loadMembershipsState();
      setStore(fresh);
      setEditableTiers(fresh.tiers);
    };
    window.addEventListener(MEMBERSHIPS_SYNC_EVENT, syncHandler);
    return () => window.removeEventListener(MEMBERSHIPS_SYNC_EVENT, syncHandler);
  }, []);

  if (!isOpen) return null;

  const handleActivateTier = (tier: MembershipTier) => {
    const nextMonthDate = new Date();
    nextMonthDate.setDate(nextMonthDate.getDate() + 30);
    const renewsLabel = nextMonthDate.toLocaleDateString('es-DO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const newMembership: ActiveClientMembership = {
      tierId: tier.id,
      tierName: tier.name,
      priceMonthly: tier.priceMonthly,
      totalCutsPerMonth: tier.cutsPerMonth,
      remainingCuts: tier.cutsPerMonth,
      subscriberName: clientName || 'Cliente VIP',
      activatedAtIso: new Date().toISOString(),
      renewsAtLabel: renewsLabel,
    };

    const nextState: MembershipsStoreState = {
      ...store,
      activeMembership: newMembership,
    };
    setStore(nextState);
    saveMembershipsState(nextState);
    triggerSaveToast(
      `👑 ${tier.name} activado (${tier.cutsPerMonth} cortes disponibles este mes)`
    );
  };

  const handleRefillMembership = () => {
    if (!store.activeMembership) return;
    const tier =
      store.tiers.find((item) => item.id === store.activeMembership?.tierId) ||
      store.tiers[1];
    const updated: ActiveClientMembership = {
      ...store.activeMembership,
      remainingCuts: tier.cutsPerMonth,
      totalCutsPerMonth: tier.cutsPerMonth,
    };
    const nextState: MembershipsStoreState = {
      ...store,
      activeMembership: updated,
    };
    setStore(nextState);
    saveMembershipsState(nextState);
    triggerSaveToast(
      `👑 Ciclo mensual renovado: ${tier.cutsPerMonth} créditos listos`
    );
  };

  const handleCancelMembership = () => {
    const nextState: MembershipsStoreState = {
      ...store,
      activeMembership: null,
    };
    setStore(nextState);
    saveMembershipsState(nextState);
  };

  const handleGenerateGiftVoucher = () => {
    const cleanRecipient = recipientName.trim() || 'Invitado VIP';
    const cleanSender = senderName.trim() || clientName || 'Cliente VIP';
    const cleanDedication =
      dedication.trim() ||
      'Presenta este Voucher Digital Dorado en La Barbería RD para canjear tu servicio.';
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const code = `RD-GIFT-${randomNum}`;

    const newVoucher: DigitalGiftCardVoucher = {
      code,
      initialAmount: giftAmount,
      remainingBalance: giftAmount,
      recipientName: cleanRecipient,
      senderName: cleanSender,
      dedication: cleanDedication,
      createdAtIso: new Date().toISOString(),
    };

    const nextState: MembershipsStoreState = {
      ...store,
      giftCards: [newVoucher, ...store.giftCards],
    };
    setStore(nextState);
    saveMembershipsState(nextState);
    setGeneratedVoucher(newVoucher);
    triggerSaveToast(`🎁 Voucher ${code} ($${giftAmount}) generado con éxito`);
  };

  const handleSendVoucherWhatsApp = (voucher: DigitalGiftCardVoucher) => {
    const messageLines = [
      '👑 *LA BARBERÍA RD · VOUCHER DIGITAL DE REGALO VIP* 🎁',
      '-----------------------------------------',
      `✨ *Para:* ${voucher.recipientName}`,
      `🙌 *De parte de:* ${voucher.senderName}`,
      `💰 *Monto de Regalo:* $${voucher.remainingBalance} USD`,
      `🔑 *Código Único de Canje:* *${voucher.code}*`,
      '',
      `💬 *"${voucher.dedication}"*`,
      '-----------------------------------------',
      '📍 Canjéalo directamente al reservar tu silla en *Agenda tu Turno* en LA BARBERÍA RD.',
    ];
    const encoded = encodeURIComponent(messageLines.join('\n'));
    const link = document.createElement('a');
    link.href = `https://wa.me/?text=${encoded}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyVoucherCode = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleSaveAdminTiers = () => {
    const nextState: MembershipsStoreState = {
      ...store,
      tiers: editableTiers,
      activeMembership: store.activeMembership
        ? {
            ...store.activeMembership,
            tierName:
              editableTiers.find(
                (item) => item.id === store.activeMembership?.tierId
              )?.name || store.activeMembership.tierName,
            priceMonthly:
              editableTiers.find(
                (item) => item.id === store.activeMembership?.tierId
              )?.priceMonthly || store.activeMembership.priceMonthly,
          }
        : null,
    };
    setStore(nextState);
    saveMembershipsState(nextState);
    triggerSaveToast(t.memberships.adminSavedToast);
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.memberships.modalTitle}
    >
      <div className="max-w-5xl w-full bg-[#0A0B0E] border border-[#D4AF37]/40 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.9)] overflow-hidden my-auto max-h-[93vh] flex flex-col">
        {/* Cabecera */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#12141C] via-[#171923] to-[#12141C] border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/50 flex items-center justify-center text-[#D4AF37] shadow-inner">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D4AF37] block">
                {t.memberships.modalBadge}
              </span>
              <h2 className="text-base sm:text-lg font-black text-white">
                {t.memberships.modalTitle}
              </h2>
            </div>
          </div>

          <CloseButton onClick={onClose} />
        </div>

        {/* Subtítulo + Navegación de Pestañas */}
        <div className="px-5 pt-3.5 pb-3 bg-[#0E1016] border-b border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-zinc-400 max-w-2xl">
            {t.memberships.modalSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('passes')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                activeTab === 'passes'
                  ? 'bg-[#D4AF37] text-zinc-950 border-[#D4AF37] shadow-md'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              {t.memberships.tabPasses}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('giftcards')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                activeTab === 'giftcards'
                  ? 'bg-[#D4AF37] text-zinc-950 border-[#D4AF37] shadow-md'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              {t.memberships.tabGiftCards}
            </button>
            {isAdminOrBarber && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'admin'
                    ? 'bg-amber-500 text-zinc-950 border-amber-400 shadow-md'
                    : 'bg-zinc-900 text-amber-300 border-amber-500/30 hover:border-amber-500/60'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                {t.memberships.tabAdminEdit}
              </button>
            )}
          </div>
        </div>

        {/* Cuerpo scrollable */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1">
          {/* ==============================================================
              PESTAÑA 1: PLANES DE SUSCRIPCIÓN MENSUAL "SIEMPRE FRESCO"
             ============================================================== */}
          {activeTab === 'passes' && (
            <div className="space-y-5">
              {/* Banner de Pase Activo si el cliente ya tiene suscripción */}
              {store.activeMembership && (
                <div className="rounded-2xl bg-gradient-to-r from-[#1A160B] via-[#131722] to-[#0E1914] border-2 border-[#D4AF37]/70 p-4 sm:p-5 shadow-[0_0_30px_rgba(212,175,55,0.16)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {t.memberships.activePassBadge}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-[10px] font-black uppercase">
                        {store.activeMembership.tierName} · $
                        {store.activeMembership.priceMonthly}
                        {t.memberships.perMonthLabel}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-white">
                      {t.memberships.coveredByPassBadge}
                    </h3>
                    <p className="text-xs text-zinc-300">
                      {t.memberships.coveredByPassDetail}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="px-4 py-2.5 rounded-2xl bg-zinc-950/90 border border-[#D4AF37]/40 text-center">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        {t.memberships.remainingCutsLabel}
                      </div>
                      <div className="text-2xl font-mono-tabular font-black text-[#D4AF37]">
                        {store.activeMembership.remainingCuts} /{' '}
                        {store.activeMembership.totalCutsPerMonth}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {onGoToBooking && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onGoToBooking();
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-black transition-all cursor-pointer"
                        >
                          ✂️ Usar en Agenda tu Turno →
                        </button>
                      )}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleRefillMembership}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-amber-300 flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          {t.memberships.refillCreditsBtn}
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelMembership}
                          className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-[11px] font-semibold text-red-300 cursor-pointer"
                        >
                          {t.memberships.cancelPassBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tarjetas de los 3 Niveles Configurables */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {store.tiers.map((tier) => {
                  const isCurrentActive =
                    store.activeMembership?.tierId === tier.id;
                  return (
                    <div
                      key={tier.id}
                      className={`rounded-2xl p-5 border flex flex-col justify-between transition-all ${
                        tier.popular
                          ? 'bg-gradient-to-b from-[#171924] to-[#0F1118] border-2 border-[#D4AF37] shadow-[0_12px_35px_rgba(212,175,55,0.16)]'
                          : 'bg-[#12141C] border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                              tier.popular
                                ? 'bg-[#D4AF37] text-zinc-950'
                                : 'bg-zinc-800 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {tier.badgeTag}
                          </span>
                          {isCurrentActive && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black">
                              ✓ ACTIVO
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="text-lg font-black text-white">
                            {tier.name}
                          </h3>
                          <div className="mt-2 flex items-baseline gap-1">
                            <span className="text-3xl font-mono-tabular font-black text-[#D4AF37]">
                              ${tier.priceMonthly}
                            </span>
                            <span className="text-xs font-bold text-zinc-400">
                              USD {t.memberships.perMonthLabel}
                            </span>
                          </div>
                          <p className="text-xs text-emerald-400 font-bold mt-1">
                            ✂️ {tier.cutsPerMonth}{' '}
                            {t.memberships.cutsPerMonthLabel}
                          </p>
                        </div>

                        <ul className="space-y-2 pt-2 border-t border-zinc-800/80">
                          {tier.perks.map((perk, i) => (
                            <li
                              key={i}
                              className="text-xs text-zinc-300 flex items-start gap-2"
                            >
                              <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-5 mt-5 border-t border-zinc-800/80">
                        <SaveButton
                          fullWidth
                          onSave={() => handleActivateTier(tier)}
                          label={
                            isCurrentActive
                              ? `✓ ${t.memberships.activePassBadge}`
                              : `👑 ${t.memberships.subscribeBtn}`
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==============================================================
              PESTAÑA 2: TARJETAS DE REGALO DIGITALES (GIFT CARDS WHATSAPP)
             ============================================================== */}
          {activeTab === 'giftcards' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Configurador de Gift Card */}
              <div className="lg:col-span-6 bg-[#12141C] border border-zinc-800 rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Gift className="w-4 h-4 text-[#D4AF37]" />
                    {t.memberships.giftCardHeading}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t.memberships.giftCardSubtitle}
                  </p>
                </div>

                {/* Selector de Monto ($25, $40, $60, $100) */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-300 block">
                    {t.memberships.selectGiftAmountLabel}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {GIFT_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setGiftAmount(amt)}
                        className={`py-2.5 rounded-xl font-mono-tabular text-sm font-black border transition-all cursor-pointer ${
                          giftAmount === amt
                            ? 'bg-[#D4AF37] text-zinc-950 border-[#D4AF37] shadow-md'
                            : 'bg-zinc-900 text-zinc-200 border-zinc-800 hover:border-zinc-700'
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-zinc-300 block mb-1">
                      {t.memberships.recipientNameLabel}
                    </label>
                    <input
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder={t.memberships.recipientNamePlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-300 block mb-1">
                      {t.memberships.senderNameLabel}
                    </label>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder={t.memberships.senderNamePlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-zinc-300 block mb-1">
                    {t.memberships.dedicationLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={dedication}
                    onChange={(e) => setDedication(e.target.value)}
                    placeholder={t.memberships.dedicationPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <SaveButton
                  fullWidth
                  onSave={handleGenerateGiftVoucher}
                  label={`🎁 ${t.memberships.generateVoucherBtn} ($${giftAmount})`}
                />
              </div>

              {/* Vista Previa del Voucher Digital Dorado + Envío Directo por WhatsApp */}
              <div className="lg:col-span-6 space-y-4">
                {generatedVoucher && (
                  <div className="relative rounded-3xl p-6 bg-gradient-to-br from-[#231B0A] via-[#12131A] to-[#1D1608] border-2 border-[#D4AF37] shadow-[0_20px_50px_rgba(212,175,55,0.22)] overflow-hidden space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/30 pb-3">
                      <div className="flex items-center gap-2">
                        <Crown className="w-5 h-5 text-[#D4AF37]" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D4AF37]">
                          {t.memberships.voucherTitle}
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#D4AF37] text-zinc-950 font-mono-tabular text-xs font-black">
                        ${generatedVoucher.remainingBalance} USD
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 bg-black/40 border border-[#D4AF37]/30 rounded-2xl p-3.5">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                          PARA
                        </span>
                        <p className="text-sm font-black text-white truncate">
                          {generatedVoucher.recipientName}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                          DE PARTE DE
                        </span>
                        <p className="text-sm font-bold text-amber-200 truncate">
                          {generatedVoucher.senderName}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs italic text-zinc-200 bg-zinc-950/60 border border-zinc-800 rounded-xl p-3">
                      &ldquo;{generatedVoucher.dedication}&rdquo;
                    </p>

                    <div className="flex items-center justify-between gap-3 bg-zinc-950/90 border border-[#D4AF37]/60 rounded-2xl px-4 py-3">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block">
                          {t.memberships.voucherCodeLabel}
                        </span>
                        <span className="font-mono-tabular text-lg font-black text-[#D4AF37] tracking-wider">
                          {generatedVoucher.code}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyVoucherCode(generatedVoucher.code)
                        }
                        className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedCode ? '¡Copiado! ✓' : 'Copiar Código'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleSendVoucherWhatsApp(generatedVoucher)
                      }
                      className="w-full py-3.5 px-4 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-zinc-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4 fill-current" />
                      {t.memberships.sendWhatsappGiftBtn}
                    </button>
                  </div>
                )}

                {/* Listado de Vouchers Activos para prueba inmediata */}
                <div className="bg-[#12141C] border border-zinc-800 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                      <Ticket className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Códigos de Regalo Activos (Canjeables en Agenda tu Turno)
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {store.giftCards.length} vouchers
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {store.giftCards.map((card) => (
                      <div
                        key={card.code}
                        onClick={() => setGeneratedVoucher(card)}
                        className="px-3 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800 hover:border-[#D4AF37]/50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <div>
                          <span className="font-mono-tabular font-black text-[#D4AF37]">
                            {card.code}
                          </span>{' '}
                          <span className="text-zinc-400">
                            → {card.recipientName}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono-tabular font-bold">
                          ${card.remainingBalance} disp.
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              PESTAÑA 3: EDITOR DE LOS 3 PLANES EN ADMIN
             ============================================================== */}
          {activeTab === 'admin' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-amber-300 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  {t.memberships.adminEditHeading}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {editableTiers.map((tier, idx) => (
                  <div
                    key={tier.id}
                    className="bg-[#12141C] border border-zinc-800 rounded-2xl p-4 space-y-3"
                  >
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#D4AF37]">
                      NIVEL #{idx + 1} ({tier.id})
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                        {t.memberships.adminTierNameLabel}
                      </label>
                      <input
                        type="text"
                        value={tier.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditableTiers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: val } : item
                            )
                          );
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                          {t.memberships.adminTierPriceLabel}
                        </label>
                        <input
                          type="number"
                          min={10}
                          value={tier.priceMonthly}
                          onChange={(e) => {
                            const val = Math.max(
                              1,
                              Number(e.target.value) || 0
                            );
                            setEditableTiers((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, priceMonthly: val }
                                  : item
                              )
                            );
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                          {t.memberships.adminTierCutsLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={tier.cutsPerMonth}
                          onChange={(e) => {
                            const val = Math.max(
                              1,
                              Number(e.target.value) || 1
                            );
                            setEditableTiers((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, cutsPerMonth: val }
                                  : item
                              )
                            );
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono-tabular"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                        {t.memberships.adminTierPerksLabel}
                      </label>
                      <textarea
                        rows={3}
                        value={tier.perks.join(', ')}
                        onChange={(e) => {
                          const list = e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          setEditableTiers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, perks: list } : item
                            )
                          );
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <SaveButton onSave={handleSaveAdminTiers} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#0D0F15] border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-zinc-400">
            <UserCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>
              Sincronizado con Agenda tu Turno ($0 a pagar hoy con Pase VIP o
              canje de Gift Card)
            </span>
          </div>
          <CloseButton onClick={onClose} />
        </div>
      </div>
    </div>
  );
};
