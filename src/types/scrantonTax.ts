/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type FiscalPeriodId = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL';

export type LedgerEntryType =
  | 'booth_rental'
  | 'owner_service'
  | 'product_sale'
  | 'deductible_expense';

export type DeductibleExpenseCategory =
  | 'Alquiler del Local (Scranton)'
  | 'Electricidad, Agua y Calefacción'
  | 'Seguros de Responsabilidad Comercial'
  | 'Insumos Generales y Desinfección (PA Board)'
  | 'Limpieza, Lavandería y Mantenimiento'
  | 'Internet, Software y Contabilidad';

export interface ScrantonLedgerEntry {
  id: string;
  date: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  type: LedgerEntryType;
  description: string;
  /** Monto base sin Sales Tax */
  amountUsd: number;
  /** 6.0% PA Sales Tax recaudado únicamente cuando type === 'product_sale' */
  salesTaxCollectedUsd: number;
  /** Silla asociada si es cobro de renta de silla (booth_rental) */
  chairId?: string;
  barberName?: string;
  expenseCategory?: DeductibleExpenseCategory;
}

export type Form1099Type = '1099-MISC' | '1099-NEC';

export type RentalPaymentFrequency = 'weekly' | 'monthly';

export interface IndependentBarber1099Profile {
  chairId: string;
  chairNumber: number;
  barberLegalName: string;
  displayName: string;
  paBarberLicenseNumber: string;
  paLicenseActive: boolean;
  w9Received: boolean;
  tinLast4: string;
  rentalRateUsd: number;
  rentalFrequency: RentalPaymentFrequency;
  securityDepositUsd: number;
  form1099Type: Form1099Type;
  contractStartDate: string;
  contractDurationMonths: number;
}

export interface ScrantonComplianceChecklistItem {
  id: string;
  code: string;
  agency: string;
  title: string;
  description: string;
  completed: boolean;
}

export type ContractLanguageMode = 'bilingual' | 'english_pa';

export interface BoothRentalContractConfig {
  shopLegalName: string;
  shopDbaName: string;
  shopAddressScranton: string;
  ownerLegalName: string;
  barberChairId: string;
  barberLegalName: string;
  paBarberLicenseNumber: string;
  chairNumber: number;
  rentAmountUsd: number;
  paymentFrequency: RentalPaymentFrequency;
  paymentDueDayLabel: string;
  securityDepositUsd: number;
  startDate: string;
  durationMonths: number;
  languageMode: ContractLanguageMode;
}

export interface ScrantonTaxCalculationSummary {
  periodId: FiscalPeriodId;
  periodLabel: string;
  weeksInPeriod: number;
  // 1. Fuentes de Ingreso Bruto del Dueño
  boothRentalIncomeUsd: number;
  ownerServicesIncomeUsd: number;
  productSalesPreTaxUsd: number;
  totalGrossIncomePreTaxUsd: number;
  // Gastos Deducibles
  deductibleExpensesUsd: number;
  // Ganancia Neta Imponible del Dueño
  netTaxableProfitUsd: number;
  annualizedNetProfitProjectionUsd: number;
  // 2. Obligaciones Fiscales Exclusivas del Dueño
  scrantonCityEitUsd: number; // 2.4%
  scrantonSchoolDistrictEitUsd: number; // 1.0%
  scrantonTotalEitUsd: number; // 3.4%
  scrantonLstApplicable: boolean; // true si ganancia neta anual > $15,600
  scrantonLstUsd: number; // $3/semana ($39/trimestre, $156/año) solo del dueño
  scrantonPayrollPrepTaxUsd: number; // 1.034% Berkheimer sobre distribución/ganancia neta del dueño
  paPersonalIncomeTaxUsd: number; // 3.07%
  paSalesTaxToRemitUsd: number; // 6.0% sobre Venta de Productos Físicos
  federalSelfEmploymentTaxableBaseUsd: number; // 92.35% de la Ganancia Neta
  federalSelfEmploymentTaxUsd: number; // 15.3% sobre el 92.35% de la Ganancia Neta
  // Totales
  totalIncomeAndMunicipalTaxesUsd: number;
  totalTaxReserveIncludingSalesTaxUsd: number;
  effectiveOwnerTaxRatePct: number;
}
