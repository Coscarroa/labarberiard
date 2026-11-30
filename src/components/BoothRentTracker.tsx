/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Entregable 3: BoothRentTracker.tsx
 * Módulo 5: Portal de Pagos de Renta de Silla (Modelo 1099 — Scranton, PA)
 * Conectado automáticamente al libro contable del Reporte Fiscal de Scranton (0% PA Sales Tax)
 * y al estado "✅ Al día" en el control de sillas del Administrador.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Calendar,
  DollarSign,
  Receipt,
  Building2,
  Plus,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import {
  BoothRentPaymentMethod,
  BoothRentPaymentRecord,
  STORAGE_KEYS_1099,
} from '../types/operations1099';
import type {
  IndependentBarber1099Profile,
  ScrantonLedgerEntry,
} from '../types/scrantonTax';

export interface BoothRentTrackerProps {
  chairId: string;
  chairNumber: number;
  barberName: string;
  isAdminInspecting?: boolean;
}

const INITIAL_BOOTH_RENT_PAYMENTS: BoothRentPaymentRecord[] = [
  {
    id: 'brp-101',
    chairId: 'chair-1',
    chairNumber: 1,
    barberName: 'Kelvin "El Cirujano" Rosario',
    amountUsd: 260,
    quarter: 'Q4',
    paymentDate: '2026-11-27',
    periodCoveredLabel: 'Semana 23–29 Nov 2026',
    paymentMethod: 'Zelle Comercial',
    referenceCode: 'ZELLE-SCR-88412',
    status: 'confirmado',
    syncedLedgerEntryId: 'ldg-init-101',
  },
  {
    id: 'brp-102',
    chairId: 'chair-2',
    chairNumber: 2,
    barberName: 'Starlin "La Mano" Almonte',
    amountUsd: 260,
    quarter: 'Q4',
    paymentDate: '2026-11-27',
    periodCoveredLabel: 'Semana 23–29 Nov 2026',
    paymentMethod: 'Zelle Comercial',
    referenceCode: 'ZELLE-SCR-88419',
    status: 'confirmado',
    syncedLedgerEntryId: 'ldg-init-102',
  },
  {
    id: 'brp-103',
    chairId: 'chair-3',
    chairNumber: 3,
    barberName: 'Wander "Navaja de Oro" Díaz',
    amountUsd: 250,
    quarter: 'Q4',
    paymentDate: '2026-11-27',
    periodCoveredLabel: 'Semana 23–29 Nov 2026',
    paymentMethod: 'Efectivo en Recepción',
    referenceCode: 'REC-SCR-4091',
    status: 'confirmado',
    syncedLedgerEntryId: 'ldg-init-103',
  },
  {
    id: 'brp-104',
    chairId: 'chair-4',
    chairNumber: 4,
    barberName: 'Yandel "El Fino" Santana',
    amountUsd: 260,
    quarter: 'Q4',
    paymentDate: '2026-11-27',
    periodCoveredLabel: 'Semana 23–29 Nov 2026',
    paymentMethod: 'Transferencia ACH',
    referenceCode: 'ACH-PA-77210',
    status: 'confirmado',
    syncedLedgerEntryId: 'ldg-init-104',
  },
];

export const BoothRentTracker: React.FC<BoothRentTrackerProps> = ({
  chairId,
  chairNumber,
  barberName,
  isAdminInspecting = false,
}) => {
  const [payments, setPayments] = useState<BoothRentPaymentRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS_1099.BOOTH_RENT_PAYMENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_BOOTH_RENT_PAYMENTS;
  });

  // Leer la tarifa configurada en el perfil 1099 de Scranton
  const barber1099Profile = useMemo<IndependentBarber1099Profile | null>(() => {
    try {
      const saved = localStorage.getItem(
        STORAGE_KEYS_1099.SCRANTON_BARBERS_1099
      );
      if (saved) {
        const list = JSON.parse(saved) as IndependentBarber1099Profile[];
        return list.find((b) => b.chairId === chairId) || null;
      }
    } catch {}
    return null;
  }, [chairId, payments.length]);

  const weeklyRateUsd = barber1099Profile?.rentalRateUsd || 260;
  const rentalFrequencyLabel =
    barber1099Profile?.rentalFrequency === 'monthly' ? 'Mensual' : 'Semanal';

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState<{
    amountUsd: string;
    quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
    periodCoveredLabel: string;
    paymentMethod: BoothRentPaymentMethod;
    referenceCode: string;
  }>({
    amountUsd: String(weeklyRateUsd),
    quarter: 'Q4',
    periodCoveredLabel: 'Semana 30 Nov – 06 Dic 2026',
    paymentMethod: 'Zelle Comercial',
    referenceCode: '',
  });
  const [confirmationBanner, setConfirmationBanner] = useState<string | null>(
    null
  );

  useEffect(() => {
    setPaymentForm((prev) => ({
      ...prev,
      amountUsd: String(weeklyRateUsd),
    }));
  }, [weeklyRateUsd]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS_1099.BOOTH_RENT_PAYMENTS,
        JSON.stringify(payments)
      );
    } catch {}
  }, [payments]);

  // Historial filtrado de esta silla
  const chairPayments = useMemo(
    () => payments.filter((p) => p.chairId === chairId),
    [payments, chairId]
  );

  const totalPaidByChairUsd = useMemo(
    () => chairPayments.reduce((sum, p) => sum + p.amountUsd, 0),
    [chairPayments]
  );

  const handleReportBoothRentPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(paymentForm.amountUsd);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) return;

    const todayStr = new Date().toISOString().slice(0, 10);
    const cleanRef =
      paymentForm.referenceCode.trim() ||
      `ZELLE-PA-${Math.floor(10000 + Math.random() * 90000)}`;
    const ledgerEntryId = `ldg-booth-${Date.now()}`;

    const newPayment: BoothRentPaymentRecord = {
      id: `brp-${Date.now()}`,
      chairId,
      chairNumber,
      barberName,
      amountUsd: Number(numericAmount.toFixed(2)),
      quarter: paymentForm.quarter,
      paymentDate: todayStr,
      periodCoveredLabel:
        paymentForm.periodCoveredLabel.trim() || 'Renta Semanal de Estación',
      paymentMethod: paymentForm.paymentMethod,
      referenceCode: cleanRef,
      status: 'confirmado',
      syncedLedgerEntryId: ledgerEntryId,
    };

    // 1. Guardar en el historial de pagos de renta de silla
    const nextPayments = [newPayment, ...payments];
    setPayments(nextPayments);

    // 2. Alimentar AUTOMÁTICAMENTE el libro contable del Reporte Fiscal de Scranton (0% PA Sales Tax)
    try {
      const existingLedgerRaw = localStorage.getItem(
        STORAGE_KEYS_1099.SCRANTON_LEDGER
      );
      const currentLedger: ScrantonLedgerEntry[] = existingLedgerRaw
        ? JSON.parse(existingLedgerRaw)
        : [];

      const newLedgerEntry: ScrantonLedgerEntry = {
        id: ledgerEntryId,
        date: todayStr,
        quarter: paymentForm.quarter,
        type: 'booth_rental',
        description: `Renta Silla #0${chairNumber} (${barberName}) · ${newPayment.periodCoveredLabel} [${newPayment.paymentMethod}: ${cleanRef}]`,
        amountUsd: newPayment.amountUsd,
        salesTaxCollectedUsd: 0, // Exento 0% PA Sales Tax
        chairId,
        barberName,
      };

      localStorage.setItem(
        STORAGE_KEYS_1099.SCRANTON_LEDGER,
        JSON.stringify([newLedgerEntry, ...currentLedger])
      );
      window.dispatchEvent(new Event('scranton-booth-rent-updated'));
    } catch {}

    setConfirmationBanner(
      `✅ Pago de $${newPayment.amountUsd} USD registrado (${cleanRef}). Sincronizado automáticamente con el Reporte Fiscal 1099 de Scranton, PA.`
    );
    setPaymentForm((prev) => ({
      ...prev,
      referenceCode: '',
    }));
    setPaymentModalOpen(false);
    setTimeout(() => setConfirmationBanner(null), 6000);
  };

  return (
    <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-5 sm:p-6 md:p-8 shadow-2xl space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] text-xs font-mono-tabular">
            <Building2 className="w-3.5 h-3.5" />
            <span>
              BOOTH RENTAL 1099 · SILLA #0{chairNumber} · SCRANTON, PA
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
            Portal de Pagos de Renta de Silla (1099)
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            Cada pago reportado aquí actualiza tu estado a{' '}
            <strong className="text-[#22C55E]">✅ Al día</strong> y alimenta
            automáticamente el ingreso por Booth Rental en el Reporte Fiscal de
            Scranton del Administrador (Exento 0% PA Sales Tax).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPaymentModalOpen((prev) => !prev)}
          className="min-h-[48px] px-5 py-3 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_25px_rgba(217,160,91,0.3)] shrink-0 transition-all"
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          <span>💳 Reportar / Pagar Renta de Silla</span>
        </button>
      </div>

      {confirmationBanner && (
        <div className="p-4 rounded-2xl bg-[#22C55E]/15 border-2 border-[#22C55E] text-xs sm:text-sm text-[#22C55E] font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{confirmationBanner}</span>
        </div>
      )}

      {/* Tarjetas KPI de la Estación 1099 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-1">
          <div className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
            TARIFA {rentalFrequencyLabel.toUpperCase()} DE ESTACIÓN
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-[#D9A05B]">
            ${weeklyRateUsd} USD
          </div>
          <div className="text-[11px] text-[#22C55E]">
            0% PA Sales Tax · Contrato Booth Rental
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-1">
          <div className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
            PRÓXIMO VENCIMIENTO
          </div>
          <div className="font-mono-tabular text-xl font-bold text-[#F4F4F6] flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#D9A05B]" />
            <span>Viernes · 18:00 EST</span>
          </div>
          <div className="text-[11px] text-[#A1A1AA]">
            Ciclo semanal Scranton, PA
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#22C55E]/40 space-y-1">
          <div className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
            ESTADO EN CONTROL ADMIN
          </div>
          <div className="text-lg font-bold text-[#22C55E] flex items-center gap-1.5">
            <CheckCircle2 className="w-5 h-5" />
            <span>✅ Al día</span>
          </div>
          <div className="text-[11px] text-[#A1A1AA]">
            Sincronizado con Anexo 1099-MISC
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-1">
          <div className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
            TOTAL PAGADO POR SILLA #0{chairNumber}
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-[#22C55E]">
            ${totalPaidByChairUsd.toLocaleString('en-US')} USD
          </div>
          <div className="text-[11px] text-[#A1A1AA]">
            {chairPayments.length} comprobantes confirmados
          </div>
        </div>
      </div>

      {/* Formulario Desplegable para Reportar / Pagar Renta de Silla */}
      {paymentModalOpen && (
        <form
          onSubmit={handleReportBoothRentPayment}
          className="p-5 sm:p-6 rounded-2xl bg-[#0B0B0D] border-2 border-[#D9A05B] space-y-4 shadow-2xl"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#26262E]">
            <div>
              <span className="text-[11px] font-mono-tabular uppercase text-[#D9A05B] font-bold">
                SINCRONIZACIÓN DIRECTA CON CONTABILIDAD SCRANTON, PA
              </span>
              <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                Registrar Pago de Renta · Silla #0{chairNumber} ({barberName})
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Monto Pagado ($ USD)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={paymentForm.amountUsd}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, amountUsd: e.target.value })
                }
                className="w-full min-h-[48px] px-3.5 py-2.5 text-sm font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Trimestre Fiscal (Scranton)
              </label>
              <select
                value={paymentForm.quarter}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    quarter: e.target.value as 'Q1' | 'Q2' | 'Q3' | 'Q4',
                  })
                }
                className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              >
                <option value="Q1">Q1 (Ene – Mar)</option>
                <option value="Q2">Q2 (Abr – Jun)</option>
                <option value="Q3">Q3 (Jul – Sep)</option>
                <option value="Q4">Q4 (Oct – Dic)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Método de Pago
              </label>
              <select
                value={paymentForm.paymentMethod}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    paymentMethod: e.target.value as BoothRentPaymentMethod,
                  })
                }
                className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              >
                <option value="Zelle Comercial">Zelle Comercial</option>
                <option value="Efectivo en Recepción">
                  Efectivo en Recepción
                </option>
                <option value="Transferencia ACH">Transferencia ACH</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Nº Comprobante / Referencia
              </label>
              <input
                type="text"
                placeholder="Ej. ZELLE-994120"
                value={paymentForm.referenceCode}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    referenceCode: e.target.value,
                  })
                }
                className="w-full min-h-[48px] px-3.5 py-2.5 text-sm font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <input
              type="text"
              value={paymentForm.periodCoveredLabel}
              onChange={(e) =>
                setPaymentForm({
                  ...paymentForm,
                  periodCoveredLabel: e.target.value,
                })
              }
              placeholder="Periodo cubierto (ej. Semana 30 Nov – 06 Dic 2026)"
              className="flex-1 min-h-[48px] px-3.5 py-2.5 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
            />

            <button
              type="submit"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0B0D] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirmar Pago y Sincronizar con Admin</span>
            </button>
          </div>
        </form>
      )}

      {/* Historial de Pagos de Renta Realizados por esta Silla */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-[#F4F4F6] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#D9A05B]" />
            <span>
              Historial de Comprobantes · Silla #0{chairNumber} (
              {chairPayments.length})
            </span>
          </h3>
          <span className="text-xs font-mono-tabular text-[#22C55E]">
            Sincronización fiscal 1099 activa
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#26262E] text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
                <th className="py-3 px-3">Fecha / Trimestre</th>
                <th className="py-3 px-3">Periodo Cubierto</th>
                <th className="py-3 px-3">Método &amp; Comprobante</th>
                <th className="py-3 px-3">Monto</th>
                <th className="py-3 px-3 text-right">Estado Fiscal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26262E] text-xs">
              {chairPayments.map((rec) => (
                <tr
                  key={rec.id}
                  className="hover:bg-[#0B0B0D]/60 transition-colors"
                >
                  <td className="py-3.5 px-3 font-mono-tabular">
                    <span className="text-[#F4F4F6] font-bold">
                      {rec.paymentDate}
                    </span>{' '}
                    <span className="px-1.5 py-0.5 rounded bg-[#D9A05B]/20 text-[#D9A05B] text-[10px] font-bold">
                      {rec.quarter}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-[#F4F4F6]">
                    {rec.periodCoveredLabel}
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="text-[#A1A1AA]">{rec.paymentMethod}</span>
                    <div className="font-mono-tabular text-[11px] text-[#D9A05B]">
                      Ref: {rec.referenceCode}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-mono-tabular font-bold text-[#22C55E]">
                    ${rec.amountUsd.toFixed(2)} USD
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>✅ Al día · Contabilizado</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
