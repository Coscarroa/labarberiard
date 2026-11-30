/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tipos compartidos para los 5 Módulos Operativos y de Fidelización 1099 (Scranton, PA):
 * 1. Fila Virtual en Tiempo Real (Walk-In Queue + Modo Pantalla TV)
 * 2. Perfil Capilar del Cliente ("Mi Ficha Técnica de Corte")
 * 3. Tarjeta Digital de Fidelidad QR & Escáner de Puntos
 * 4. Propinas Digitales Directas al Barbero (100% Independiente 1099)
 * 5. Portal de Pagos de Renta de Silla sincronizado con Reporte Fiscal Scranton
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

export interface ClientTechnicalHairSpec {
  id: string;
  clientName: string;
  clientPhone: string;
  vipCode: string;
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
  HAIR_SPECS_DIRECTORY: 'rd_scranton_client_hair_specs_v1',
  ACTIVE_CLIENT_SPEC_ID: 'rd_scranton_active_client_spec_id_v1',
  BARBER_TIPS_1099: 'rd_scranton_barber_tips_1099_v1',
  BOOTH_RENT_PAYMENTS: 'rd_scranton_booth_rent_payments_v1',
  SCRANTON_LEDGER: 'rd_scranton_pa_1099_ledger_v1',
  SCRANTON_BARBERS_1099: 'rd_scranton_pa_1099_barbers_v1',
} as const;
