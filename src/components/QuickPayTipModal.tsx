/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * QuickPayTipModal.tsx:
 * Tarjeta interactiva de Pago Rápido y Propina Directa (Zelle, CashApp, Venmo)
 * para el modelo de barberos independientes (1099).
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  DollarSign,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useLanguage } from '../context/LanguageContext';
import { CloseButton } from './ui/CloseButton';

export interface BarberDirectPayHandles {
  chairId: string;
  barberName: string;
  nickname?: string;
  zelleHandle: string;
  cashAppTag: string;
  venmoHandle: string;
}

export const BARBER_PAY_HANDLES_STORAGE_KEY = 'barber_rd_direct_pay_handles_v1';
export const BARBER_PAY_SYNC_EVENT = 'rd-barber-pay-handles-updated';

export const DEFAULT_BARBER_PAY_HANDLES: Record<string, BarberDirectPayHandles> = {
  'chair-1': {
    chairId: 'chair-1',
    barberName: 'Wilfredo "El Cirujano"',
    nickname: 'El Cirujano',
    zelleHandle: '570-555-0191 (Wilfredo R.)',
    cashAppTag: '$WilfredoCirujanoRD',
    venmoHandle: '@Wilfredo-CirujanoRD',
  },
  'chair-2': {
    chairId: 'chair-2',
    barberName: 'Jhonny "La Navaja"',
    nickname: 'La Navaja',
    zelleHandle: '570-555-0192 (Jhonny M.)',
    cashAppTag: '$JhonnyLaNavaja',
    venmoHandle: '@Jhonny-NavajaRD',
  },
  'chair-3': {
    chairId: 'chair-3',
    barberName: 'Kendry "Master Fade"',
    nickname: 'Master Fade',
    zelleHandle: '570-555-0193 (Kendry P.)',
    cashAppTag: '$KendryMasterFade',
    venmoHandle: '@Kendry-MasterFade',
  },
  'chair-4': {
    chairId: 'chair-4',
    barberName: 'Starlin "El Clásico"',
    nickname: 'El Clásico',
    zelleHandle: '570-555-0194 (Starlin V.)',
    cashAppTag: '$StarlinClasicoRD',
    venmoHandle: '@Starlin-Clasico',
  },
  'chair-5': {
    chairId: 'chair-5',
    barberName: 'Brailyn "King Beard"',
    nickname: 'King Beard',
    zelleHandle: '570-555-0195 (Brailyn D.)',
    cashAppTag: '$BrailynKingBeard',
    venmoHandle: '@Brailyn-KingBeard',
  },
};

export function loadBarberPaymentProfiles(): Record<string, BarberDirectPayHandles> {
  try {
    const raw = localStorage.getItem(BARBER_PAY_HANDLES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, BarberDirectPayHandles>;
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_BARBER_PAY_HANDLES,
          ...parsed,
        };
      }
    }
  } catch {}
  return DEFAULT_BARBER_PAY_HANDLES;
}

export function saveBarberPaymentProfile(
  chairId: string,
  patch: Partial<BarberDirectPayHandles>
): Record<string, BarberDirectPayHandles> {
  const current = loadBarberPaymentProfiles();
  const base = current[chairId] || {
    chairId,
    barberName: patch.barberName || `Estación ${chairId}`,
    zelleHandle: '570-555-0199',
    cashAppTag: '$LaBarberiaRD',
    venmoHandle: '@LaBarberiaRD',
  };
  const updated: Record<string, BarberDirectPayHandles> = {
    ...current,
    [chairId]: {
      ...base,
      ...patch,
      chairId,
    },
  };
  try {
    localStorage.setItem(BARBER_PAY_HANDLES_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(BARBER_PAY_SYNC_EVENT));
  } catch {}
  return updated;
}

interface QuickPayQrSvgProps {
  value: string;
  size?: number;
}

const QuickPayQrSvg: React.FC<QuickPayQrSvgProps> = ({ value, size = 148 }) => {
  const qrData = useMemo(() => {
    try {
      const qr = QRCode.create(value || 'https://cash.app/$LaBarberiaRD', {
        errorCorrectionLevel: 'M',
      });
      const count = qr.modules.size;
      const cells: Array<{ x: number; y: number }> = [];
      for (let y = 0; y < count; y++) {
        for (let x = 0; x < count; x++) {
          if (qr.modules.get(x, y)) {
            cells.push({ x, y });
          }
        }
      }
      return { count, cells };
    } catch {
      return { count: 21, cells: [] as Array<{ x: number; y: number }> };
    }
  }, [value]);

  const margin = 2;
  const viewSize = qrData.count + margin * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      shapeRendering="crispEdges"
      className="rounded-2xl bg-white p-1.5 shadow-xl border-2 border-[#D4AF37]"
      role="img"
      aria-label="Código QR de pago directo al barbero"
    >
      <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
      {qrData.cells.map((cell) => (
        <rect
          key={`${cell.y}-${cell.x}`}
          x={cell.x + margin}
          y={cell.y + margin}
          width={1}
          height={1}
          fill="#0A0B0E"
        />
      ))}
    </svg>
  );
};

export interface QuickPayTipModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialChairId?: string;
  initialBarberName?: string;
  chairsList?: Array<{
    id: string;
    number?: number;
    barberName: string;
    nickname?: string;
  }>;
}

const QUICK_AMOUNTS = [5, 10, 15, 20];

export const QuickPayTipModal: React.FC<QuickPayTipModalProps> = ({
  isOpen,
  onClose,
  initialChairId = 'chair-1',
  initialBarberName,
  chairsList,
}) => {
  const { t } = useLanguage();
  const [profiles, setProfiles] = useState<Record<string, BarberDirectPayHandles>>(
    () => loadBarberPaymentProfiles()
  );
  const [selectedChairId, setSelectedChairId] = useState<string>(initialChairId);
  const [selectedAmount, setSelectedAmount] = useState<number>(10);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [activeQrMethod, setActiveQrMethod] = useState<'zelle' | 'cashapp' | 'venmo'>('cashapp');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (initialChairId) {
      setSelectedChairId(initialChairId);
    } else if (initialBarberName) {
      const match = Object.values(profiles).find((p) =>
        p.barberName.toLowerCase().includes(initialBarberName.toLowerCase())
      );
      if (match) setSelectedChairId(match.chairId);
    }
  }, [initialChairId, initialBarberName, isOpen, profiles]);

  useEffect(() => {
    const sync = () => setProfiles(loadBarberPaymentProfiles());
    window.addEventListener(BARBER_PAY_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BARBER_PAY_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!isOpen) return null;

  const activeProfile: BarberDirectPayHandles =
    profiles[selectedChairId] ||
    DEFAULT_BARBER_PAY_HANDLES[selectedChairId] ||
    DEFAULT_BARBER_PAY_HANDLES['chair-1'];

  const effectiveAmount =
    customAmount.trim() !== '' && !Number.isNaN(Number(customAmount))
      ? Math.max(1, Number(customAmount))
      : selectedAmount;

  const cleanCashTag = activeProfile.cashAppTag.replace(/^\$/, '');
  const cleanVenmo = activeProfile.venmoHandle.replace(/^@/, '');

  const qrPayloadUrl =
    activeQrMethod === 'cashapp'
      ? `https://cash.app/$${cleanCashTag}/${effectiveAmount}`
      : activeQrMethod === 'venmo'
      ? `https://venmo.com/${cleanVenmo}?txn=pay&amount=${effectiveAmount}&note=LaBarberiaRD`
      : `ZELLE:${activeProfile.zelleHandle}|AMOUNT:$${effectiveAmount}|BARBER:${activeProfile.barberName}`;

  const handleCopy = (key: string, value: string) => {
    try {
      navigator.clipboard.writeText(value);
    } catch {}
    setCopiedField(key);
    window.setTimeout(() => setCopiedField(null), 2200);
  };

  const barberOptions =
    chairsList && chairsList.length > 0
      ? chairsList.map((c) => ({
          id: c.id,
          label: `${c.number ? `#0${c.number} · ` : ''}${c.barberName}`,
        }))
      : Object.values(profiles).map((p, idx) => ({
          id: p.chairId,
          label: `#0${idx + 1} · ${p.barberName}`,
        }));

  return (
    <div
      className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl bg-[#0A0B0E] border border-[#D4AF37]/45 rounded-3xl shadow-[0_25px_80px_rgba(0,0,0,0.9)] overflow-hidden my-auto">
        {/* Cabecera */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#131621] via-[#0F1118] to-[#1A150B] border-b border-zinc-800 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest">
              <Sparkles className="w-3 h-3" />
              {t.quickPayTip.modalBadge}
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white mt-1 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#D4AF37]" />
              {t.quickPayTip.modalTitle}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {t.quickPayTip.modalSubtitle}
            </p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        {/* Cuerpo */}
        <div className="p-5 space-y-5">
          {/* Selector de Barbero Destino */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
                {t.quickPayTip.selectBarberLabel}
              </label>
              <select
                value={selectedChairId}
                onChange={(e) => setSelectedChairId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm font-bold text-white focus:outline-none focus:border-[#D4AF37]"
              >
                {barberOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Selector Rápido de Monto ($5, $10, $15, $20 o monto libre) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
                {t.quickPayTip.selectAmountLabel}
              </label>
              <div className="flex items-center gap-1.5">
                {QUICK_AMOUNTS.map((amt) => {
                  const isSelected = customAmount === '' && selectedAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount('');
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#D4AF37] text-zinc-950 border-[#D4AF37] shadow-md'
                          : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      ${amt}
                    </button>
                  );
                })}
                <div className="relative flex-1 min-w-[85px]">
                  <DollarSign className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder={t.quickPayTip.customAmountPlaceholder}
                    className="w-full pl-7 pr-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Tarjetas 1-Toque: Zelle, CashApp, Venmo + Código QR Escaneable */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-7 space-y-2.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#D4AF37]">
                {t.quickPayTip.paymentMethodsHeading}
              </div>

              {/* Zelle */}
              <div
                onClick={() => setActiveQrMethod('zelle')}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  activeQrMethod === 'zelle'
                    ? 'bg-purple-500/15 border-purple-400/70'
                    : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-purple-600 text-white text-[10px] font-black uppercase">
                      Zelle®
                    </span>
                    <span className="text-xs font-bold text-zinc-300">
                      Envío Bancario Directo (${effectiveAmount})
                    </span>
                  </div>
                  <p className="text-sm font-black text-white truncate mt-1">
                    {activeProfile.zelleHandle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopy('zelle', activeProfile.zelleHandle);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {copiedField === 'zelle' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{t.quickPayTip.copiedBtn}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t.quickPayTip.copyBtn}</span>
                    </>
                  )}
                </button>
              </div>

              {/* CashApp ($Cashtag) */}
              <div
                onClick={() => setActiveQrMethod('cashapp')}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  activeQrMethod === 'cashapp'
                    ? 'bg-emerald-500/15 border-emerald-400/70'
                    : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-500 text-zinc-950 text-[10px] font-black uppercase">
                      Cash App
                    </span>
                    <span className="text-xs font-bold text-zinc-300">
                      $Cashtag · ${effectiveAmount} USD
                    </span>
                  </div>
                  <p className="text-sm font-black text-emerald-300 truncate mt-1">
                    {activeProfile.cashAppTag}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopy('cashapp', activeProfile.cashAppTag);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedField === 'cashapp' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{t.quickPayTip.copiedBtn}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t.quickPayTip.copyBtn}</span>
                      </>
                    )}
                  </button>
                  <a
                    href={`https://cash.app/$${cleanCashTag}/${effectiveAmount}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    title="Abrir en CashApp"
                    className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-emerald-300 border border-zinc-700"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Venmo (@usuario) */}
              <div
                onClick={() => setActiveQrMethod('venmo')}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  activeQrMethod === 'venmo'
                    ? 'bg-sky-500/15 border-sky-400/70'
                    : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-sky-500 text-zinc-950 text-[10px] font-black uppercase">
                      Venmo
                    </span>
                    <span className="text-xs font-bold text-zinc-300">
                      @usuario · ${effectiveAmount} USD
                    </span>
                  </div>
                  <p className="text-sm font-black text-sky-300 truncate mt-1">
                    {activeProfile.venmoHandle}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopy('venmo', activeProfile.venmoHandle);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedField === 'venmo' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{t.quickPayTip.copiedBtn}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t.quickPayTip.copyBtn}</span>
                      </>
                    )}
                  </button>
                  <a
                    href={`https://venmo.com/${cleanVenmo}?txn=pay&amount=${effectiveAmount}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    title="Abrir en Venmo"
                    className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sky-300 border border-zinc-700"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Columna Derecha: Código QR Escaneable en Vivo */}
            <div className="md:col-span-5 rounded-2xl bg-[#11131B] border border-[#D4AF37]/40 p-4 flex flex-col items-center text-center space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-[10px] font-black uppercase">
                <QrCode className="w-3 h-3" />
                <span>
                  QR {activeQrMethod.toUpperCase()} · ${effectiveAmount} USD
                </span>
              </div>

              <QuickPayQrSvg value={qrPayloadUrl} size={142} />

              <p className="text-[11px] text-zinc-300 leading-snug">
                {t.quickPayTip.qrScanHint}{' '}
                <strong className="text-[#D4AF37]">
                  {activeProfile.barberName}
                </strong>
              </p>

              <div className="flex items-center gap-1.5 pt-1">
                {(['cashapp', 'venmo', 'zelle'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setActiveQrMethod(m)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer border ${
                      activeQrMethod === m
                        ? 'bg-[#D4AF37] text-zinc-950 border-[#D4AF37]'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Nota informativa 1099 */}
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{t.quickPayTip.direct1099Note}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#0D0F15] border-t border-zinc-800 flex items-center justify-end">
          <CloseButton onClick={onClose} />
        </div>
      </div>
    </div>
  );
};
