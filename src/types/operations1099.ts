/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tipos compartidos para los Módulos Operativos, Privacidad OTP WhatsApp,
 * CRUD de Clientes y Fidelización 1099 (Scranton, PA).
 */

export type WalkInStatus = 'en_fila' | 'en_silla' | 'atendido';

export interface WalkInQueueEntry {
  id: string;
  ticketCode: string;
  clientName: string;
  clientPhone: string;
  preferredChairId: string; // 'first_available' o ID de silla ('chair-1', etc.)
  assignedChairId: string;
  barberName: string;
  serviceId: string;
  serviceName: string;
  serviceDurationMinutes: number;
  servicePriceUsd: number;
  joinedAtIso: string;
  joinedAtTimeLabel: string;
  status: WalkInStatus;
  technicalSpecNote?: string;
}

export type ClientVipLevel = 'Bronce' | 'Plata' | 'Oro';

export interface ClientHaircutHistoryEntry {
  id: string;
  date: string;
  serviceName: string;
  barberName: string;
  priceUsd: number;
  tryOnPhotoUrl?: string;
  notes?: string;
}

export interface ClientRewardCoupon {
  id: string;
  code: string;
  rewardTitle: string;
  pointsCost: number;
  redeemedAtDate: string;
  status: 'activo' | 'usado';
}

export interface ClientTechnicalHairSpec {
  id: string;
  clientName: string;
  clientPhone: string;
  /** Solo dígitos (con código de país), clave única para validación OTP WhatsApp */
  normalizedPhone: string;
  vipCode: string;
  pointsBalance: number;
  fadeType: string;
  sideGuardNumber: string;
  topWorkStyle: string;
  lineupAndBeardStyle: string;
  specialNotes: string;
  referencePhotoUrl: string;
  referenceStyleName: string;
  preferredBarberChairId: string;
  lastUpdatedDate: string;
  lastUpdatedBy: string;
  haircutHistory: ClientHaircutHistoryEntry[];
  redeemedCoupons: ClientRewardCoupon[];
}

export interface BarberDirectTipConfig1099 {
  chairId: string;
  chairNumber: number;
  barberName: string;
  nickname: string;
  cashAppTag: string;
  venmoHandle: string;
  zelleContact: string;
}

export type BoothRentPaymentMethod =
  | 'Zelle Comercial'
  | 'Efectivo en Recepción'
  | 'Transferencia ACH';

export interface BoothRentPaymentRecord {
  id: string;
  chairId: string;
  chairNumber: number;
  barberName: string;
  amountUsd: number;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  paymentDate: string;
  periodCoveredLabel: string;
  paymentMethod: BoothRentPaymentMethod;
  referenceCode: string;
  status: 'confirmado';
  syncedLedgerEntryId: string;
}

export const STORAGE_KEYS_1099 = {
  WALK_IN_QUEUE: 'rd_scranton_walkin_queue_v1',
  HAIR_SPECS_DIRECTORY: 'rd_scranton_client_hair_specs_v2',
  BARBER_TIPS_1099: 'rd_scranton_barber_tips_1099_v1',
  BOOTH_RENT_PAYMENTS: 'rd_scranton_booth_rent_payments_v1',
  SCRANTON_LEDGER: 'rd_scranton_pa_1099_ledger_v1',
  SCRANTON_BARBERS_1099: 'rd_scranton_pa_1099_barbers_v1',
} as const;
