/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo de Reportes Fiscales, Control de Renta de Sillas (Modelo 1099 — Scranton, PA)
 * y Generador Descargable de Contrato Booth Rental Agreement.
 *
 * ACCESO EXCLUSIVO: Portal Interno RBAC (Rol `admin` / `AdminBarberia`).
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileText,
  Download,
  CheckCircle2,
  AlertTriangle,
  Building2,
  DollarSign,
  Scale,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  FileSignature,
  CheckSquare,
  Square,
  Landmark,
  Receipt,
  Printer,
} from 'lucide-react';
import type {
  BoothRentalContractConfig,
  ContractLanguageMode,
  DeductibleExpenseCategory,
  FiscalPeriodId,
  Form1099Type,
  IndependentBarber1099Profile,
  LedgerEntryType,
  RentalPaymentFrequency,
  ScrantonComplianceChecklistItem,
  ScrantonLedgerEntry,
  ScrantonTaxCalculationSummary,
} from '../types/scrantonTax';
import {
  exportBoothRentalContractPdf,
  exportScrantonFiscalReportPdf,
} from '../utils/scrantonPdfExporter';

export interface ScrantonChairReference {
  id: string;
  number: number;
  barberName: string;
  nickname: string;
  specialty: string;
}

export interface ScrantonFiscalModuleProps {
  chairs: ScrantonChairReference[];
}

const CHECKLIST_STORAGE_KEY = 'rd_scranton_pa_1099_checklist_v1';
const LEDGER_STORAGE_KEY = 'rd_scranton_pa_1099_ledger_v1';
const BARBERS_1099_STORAGE_KEY = 'rd_scranton_pa_1099_barbers_v1';
const CONTRACT_CFG_STORAGE_KEY = 'rd_scranton_pa_booth_contract_v1';

const INITIAL_COMPLIANCE_CHECKLIST: ScrantonComplianceChecklistItem[] = [
  {
    id: 'chk-ein',
    code: 'IRS-EIN',
    agency: 'Internal Revenue Service (IRS)',
    title: 'Employer Identification Number (EIN) Federal Activo',
    description:
      'Requerido para emitir formularios 1099-MISC / 1099-NEC y declarar Schedule C / SE.',
    completed: true,
  },
  {
    id: 'chk-w9',
    code: 'IRS-W9',
    agency: 'IRS / Archivo Interno 1099',
    title: 'Formulario W-9 Firmado por Cada Barbero Independiente (1099)',
    description:
      'Recopilar SSN o EIN de cada barbero que alquila silla antes de su primer día en estación.',
    completed: true,
  },
  {
    id: 'chk-pa-entity',
    code: 'PA-DOS',
    agency: 'PA Department of State',
    title: 'Registro de LLC o Fictitious Name (DBA) en Pensilvania',
    description:
      'Inscripción comercial vigente en el Commonwealth of Pennsylvania (Bureau of Corporations).',
    completed: true,
  },
  {
    id: 'chk-pa-board',
    code: 'PA-PALS',
    agency: 'PA State Board of Barber Examiners',
    title: 'Licencia de Barber Shop & Licencias Individuales PA Barber',
    description:
      'Licencia de establecimiento comercial activa y verificación de licencia individual expuesta en cada silla (49 Pa. Code Ch. 3).',
    completed: true,
  },
  {
    id: 'chk-pa-100',
    code: 'PA-100 / myPATH',
    agency: 'PA Department of Revenue',
    title: 'Licencia de Sales, Use & Hotel Occupancy Tax (6.0% Lackawanna County)',
    description:
      'Habilitación en myPATH para recaudar y remitir el 6.0% de PA Sales Tax sobre productos físicos de grooming vendidos en tienda.',
    completed: true,
  },
  {
    id: 'chk-scranton-zoning',
    code: 'SCR-ZONING',
    agency: 'City of Scranton Licensing & Inspections',
    title: 'Certificado de Uso / Zonificación y Licencia Comercial de Scranton',
    description:
      'Permiso municipal de operación comercial e inspección de local en la Ciudad de Scranton, PA.',
    completed: true,
  },
  {
    id: 'chk-berkheimer',
    code: 'BERKHEIMER-PA',
    agency: 'H.A. Berkheimer, Inc. (Scranton Tax Collector)',
    title: 'Cuenta Activa Berkheimer (EIT 3.4%, LST $156/año y Payroll Prep Tax 1.034%)',
    description:
      'Registro municipal en Scranton (PSD Code 350301) para declarar ganancia neta del dueño.',
    completed: true,
  },
];

const INITIAL_BARBER_1099_PROFILES: IndependentBarber1099Profile[] = [
  {
    chairId: 'chair-1',
    chairNumber: 1,
    barberLegalName: 'Kelvin Rosario Valdez',
    displayName: 'Kelvin "El Cirujano" Rosario',
    paBarberLicenseNumber: 'BB064821',
    paLicenseActive: true,
    w9Received: true,
    tinLast4: '4829',
    rentalRateUsd: 260,
    rentalFrequency: 'weekly',
    securityDepositUsd: 500,
    form1099Type: '1099-MISC',
    contractStartDate: '2026-01-05',
    contractDurationMonths: 12,
  },
  {
    chairId: 'chair-2',
    chairNumber: 2,
    barberLegalName: 'Starlin Almonte Peña',
    displayName: 'Starlin "La Mano" Almonte',
    paBarberLicenseNumber: 'BB065109',
    paLicenseActive: true,
    w9Received: true,
    tinLast4: '9104',
    rentalRateUsd: 260,
    rentalFrequency: 'weekly',
    securityDepositUsd: 500,
    form1099Type: '1099-MISC',
    contractStartDate: '2026-01-05',
    contractDurationMonths: 12,
  },
  {
    chairId: 'chair-3',
    chairNumber: 3,
    barberLegalName: 'Wilkin Tavárez Rojas',
    displayName: 'Wilkin "El Patrón" Tavárez',
    paBarberLicenseNumber: 'BB063994',
    paLicenseActive: true,
    w9Received: true,
    tinLast4: '3317',
    rentalRateUsd: 250,
    rentalFrequency: 'weekly',
    securityDepositUsd: 500,
    form1099Type: '1099-MISC',
    contractStartDate: '2026-02-01',
    contractDurationMonths: 12,
  },
  {
    chairId: 'chair-4',
    chairNumber: 4,
    barberLegalName: 'Jordy Peralta Santos',
    displayName: 'Jordy "Flow" Peralta',
    paBarberLicenseNumber: 'BB067210',
    paLicenseActive: true,
    w9Received: true,
    tinLast4: '7742',
    rentalRateUsd: 250,
    rentalFrequency: 'weekly',
    securityDepositUsd: 500,
    form1099Type: '1099-MISC',
    contractStartDate: '2026-03-01',
    contractDurationMonths: 12,
  },
  {
    chairId: 'chair-5',
    chairNumber: 5,
    barberLegalName: 'Brailyn Guzmán Marte',
    displayName: 'Brailyn "Precisión" Guzmán',
    paBarberLicenseNumber: 'BB068415',
    paLicenseActive: false,
    w9Received: false,
    tinLast4: '1198',
    rentalRateUsd: 240,
    rentalFrequency: 'weekly',
    securityDepositUsd: 480,
    form1099Type: '1099-MISC',
    contractStartDate: '2026-04-01',
    contractDurationMonths: 12,
  },
];

const INITIAL_LEDGER_ENTRIES: ScrantonLedgerEntry[] = [
  // Q1
  {
    id: 'ldg-q1-rent-1',
    date: '2026-03-27',
    quarter: 'Q1',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #01 (13 semanas Q1 · $260/sem)',
    amountUsd: 3380,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-1',
    barberName: 'Kelvin Rosario Valdez',
  },
  {
    id: 'ldg-q1-rent-2',
    date: '2026-03-27',
    quarter: 'Q1',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #02 (13 semanas Q1 · $260/sem)',
    amountUsd: 3380,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-2',
    barberName: 'Starlin Almonte Peña',
  },
  {
    id: 'ldg-q1-rent-3',
    date: '2026-03-27',
    quarter: 'Q1',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #03 (12 semanas Q1 · $250/sem)',
    amountUsd: 3000,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-3',
    barberName: 'Wilkin Tavárez Rojas',
  },
  {
    id: 'ldg-q1-owner-1',
    date: '2026-03-30',
    quarter: 'Q1',
    type: 'owner_service',
    description: 'Cortes y Servicios Directos del Dueño (Trimestre Q1)',
    amountUsd: 4850,
    salesTaxCollectedUsd: 0,
  },
  {
    id: 'ldg-q1-prod-1',
    date: '2026-03-31',
    quarter: 'Q1',
    type: 'product_sale',
    description: 'Ventas Vitrina Caballero Lab (Pomadas, Aceites y Kits Q1)',
    amountUsd: 1650,
    salesTaxCollectedUsd: 99,
  },
  {
    id: 'ldg-q1-exp-1',
    date: '2026-03-31',
    quarter: 'Q1',
    type: 'deductible_expense',
    description: 'Alquiler comercial local Scranton + Luz/Agua/Calefacción Q1',
    amountUsd: 4200,
    salesTaxCollectedUsd: 0,
    expenseCategory: 'Alquiler del Local (Scranton)',
  },
  // Q2
  {
    id: 'ldg-q2-rent-1',
    date: '2026-06-26',
    quarter: 'Q2',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #01 (13 semanas Q2 · $260/sem)',
    amountUsd: 3380,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-1',
    barberName: 'Kelvin Rosario Valdez',
  },
  {
    id: 'ldg-q2-rent-2',
    date: '2026-06-26',
    quarter: 'Q2',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #02 (13 semanas Q2 · $260/sem)',
    amountUsd: 3380,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-2',
    barberName: 'Starlin Almonte Peña',
  },
  {
    id: 'ldg-q2-rent-4',
    date: '2026-06-26',
    quarter: 'Q2',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #04 (13 semanas Q2 · $250/sem)',
    amountUsd: 3250,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-4',
    barberName: 'Jordy Peralta Santos',
  },
  {
    id: 'ldg-q2-owner-1',
    date: '2026-06-29',
    quarter: 'Q2',
    type: 'owner_service',
    description: 'Cortes y Servicios Directos del Dueño (Trimestre Q2)',
    amountUsd: 5200,
    salesTaxCollectedUsd: 0,
  },
  {
    id: 'ldg-q2-prod-1',
    date: '2026-06-30',
    quarter: 'Q2',
    type: 'product_sale',
    description: 'Ventas Vitrina Caballero Lab (Pomadas y Aftershave Q2)',
    amountUsd: 1900,
    salesTaxCollectedUsd: 114,
  },
  {
    id: 'ldg-q2-exp-1',
    date: '2026-06-30',
    quarter: 'Q2',
    type: 'deductible_expense',
    description: 'Alquiler local Scranton, Seguros e Insumos Barbicide Q2',
    amountUsd: 4450,
    salesTaxCollectedUsd: 0,
    expenseCategory: 'Insumos Generales y Desinfección (PA Board)',
  },
  // Q3
  {
    id: 'ldg-q3-rent-1',
    date: '2026-09-25',
    quarter: 'Q3',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #01 (13 semanas Q3 · $260/sem)',
    amountUsd: 3380,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-1',
    barberName: 'Kelvin Rosario Valdez',
  },
  {
    id: 'ldg-q3-rent-3',
    date: '2026-09-25',
    quarter: 'Q3',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #03 (13 semanas Q3 · $250/sem)',
    amountUsd: 3250,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-3',
    barberName: 'Wilkin Tavárez Rojas',
  },
  {
    id: 'ldg-q3-owner-1',
    date: '2026-09-29',
    quarter: 'Q3',
    type: 'owner_service',
    description: 'Cortes y Servicios Directos del Dueño (Trimestre Q3)',
    amountUsd: 5400,
    salesTaxCollectedUsd: 0,
  },
  {
    id: 'ldg-q3-prod-1',
    date: '2026-09-30',
    quarter: 'Q3',
    type: 'product_sale',
    description: 'Ventas Productos Grooming Caballero Lab (Trimestre Q3)',
    amountUsd: 2100,
    salesTaxCollectedUsd: 126,
  },
  {
    id: 'ldg-q3-exp-1',
    date: '2026-09-30',
    quarter: 'Q3',
    type: 'deductible_expense',
    description: 'Alquiler local Scranton + Servicios Eléctricos A/C Q3',
    amountUsd: 4350,
    salesTaxCollectedUsd: 0,
    expenseCategory: 'Electricidad, Agua y Calefacción',
  },
  // Q4 (Actual)
  {
    id: 'ldg-q4-rent-1',
    date: '2026-11-27',
    quarter: 'Q4',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #01 (13 semanas Q4 · $260/sem)',
    amountUsd: 3380,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-1',
    barberName: 'Kelvin Rosario Valdez',
  },
  {
    id: 'ldg-q4-rent-2',
    date: '2026-11-27',
    quarter: 'Q4',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #02 (13 semanas Q4 · $260/sem)',
    amountUsd: 3380,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-2',
    barberName: 'Starlin Almonte Peña',
  },
  {
    id: 'ldg-q4-rent-3',
    date: '2026-11-27',
    quarter: 'Q4',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #03 (13 semanas Q4 · $250/sem)',
    amountUsd: 3250,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-3',
    barberName: 'Wilkin Tavárez Rojas',
  },
  {
    id: 'ldg-q4-rent-4',
    date: '2026-11-27',
    quarter: 'Q4',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #04 (13 semanas Q4 · $250/sem)',
    amountUsd: 3250,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-4',
    barberName: 'Jordy Peralta Santos',
  },
  {
    id: 'ldg-q4-rent-5',
    date: '2026-11-27',
    quarter: 'Q4',
    type: 'booth_rental',
    description: 'Cobro Renta Silla #05 (8 semanas Q4 · $240/sem)',
    amountUsd: 1920,
    salesTaxCollectedUsd: 0,
    chairId: 'chair-5',
    barberName: 'Brailyn Guzmán Marte',
  },
  {
    id: 'ldg-q4-owner-1',
    date: '2026-11-29',
    quarter: 'Q4',
    type: 'owner_service',
    description: 'Cortes y Rituales Realizados por el Dueño (Q4 Scranton)',
    amountUsd: 5850,
    salesTaxCollectedUsd: 0,
  },
  {
    id: 'ldg-q4-prod-1',
    date: '2026-11-30',
    quarter: 'Q4',
    type: 'product_sale',
    description: 'Venta Productos Físicos Caballero Lab en Vitrina (Q4)',
    amountUsd: 2450,
    salesTaxCollectedUsd: 147,
  },
  {
    id: 'ldg-q4-exp-1',
    date: '2026-11-30',
    quarter: 'Q4',
    type: 'deductible_expense',
    description: 'Alquiler Local Scranton + Calefacción + Seguro + Insumos Q4',
    amountUsd: 4650,
    salesTaxCollectedUsd: 0,
    expenseCategory: 'Alquiler del Local (Scranton)',
  },
];

const EXPENSE_CATEGORIES: DeductibleExpenseCategory[] = [
  'Alquiler del Local (Scranton)',
  'Electricidad, Agua y Calefacción',
  'Seguros de Responsabilidad Comercial',
  'Insumos Generales y Desinfección (PA Board)',
  'Limpieza, Lavandería y Mantenimiento',
  'Internet, Software y Contabilidad',
];

const PERIOD_LABELS: Record<FiscalPeriodId, { label: string; weeks: number }> = {
  Q1: { label: 'Q1 (Ene – Mar 2026)', weeks: 13 },
  Q2: { label: 'Q2 (Abr – Jun 2026)', weeks: 13 },
  Q3: { label: 'Q3 (Jul – Sep 2026)', weeks: 13 },
  Q4: { label: 'Q4 (Oct – Dic 2026)', weeks: 13 },
  ANNUAL: { label: 'Anual 2026 (Cierre Fiscal 1099)', weeks: 52 },
};

/**
 * Motor de Cálculo Fiscal Scranton, PA (Modelo 1099 Booth Rental)
 */
function calculateScrantonOwnerTaxes(
  periodId: FiscalPeriodId,
  allEntries: ScrantonLedgerEntry[]
): ScrantonTaxCalculationSummary {
  const periodMeta = PERIOD_LABELS[periodId];
  const filtered =
    periodId === 'ANNUAL'
      ? allEntries
      : allEntries.filter((e) => e.quarter === periodId);

  const boothRentalIncomeUsd = filtered
    .filter((e) => e.type === 'booth_rental')
    .reduce((acc, e) => acc + e.amountUsd, 0);

  const ownerServicesIncomeUsd = filtered
    .filter((e) => e.type === 'owner_service')
    .reduce((acc, e) => acc + e.amountUsd, 0);

  const productSalesPreTaxUsd = filtered
    .filter((e) => e.type === 'product_sale')
    .reduce((acc, e) => acc + e.amountUsd, 0);

  const totalGrossIncomePreTaxUsd =
    boothRentalIncomeUsd + ownerServicesIncomeUsd + productSalesPreTaxUsd;

  const deductibleExpensesUsd = filtered
    .filter((e) => e.type === 'deductible_expense')
    .reduce((acc, e) => acc + e.amountUsd, 0);

  const netTaxableProfitUsd = Math.max(
    0,
    Number((totalGrossIncomePreTaxUsd - deductibleExpensesUsd).toFixed(2))
  );

  // Proyección anualizada para verificar umbral de $15,600 de LST Scranton
  const annualizedNetProfitProjectionUsd =
    periodId === 'ANNUAL' ? netTaxableProfitUsd : netTaxableProfitUsd * 4;

  // 1. Municipal — EIT Scranton (3.4% = 2.4% Ciudad + 1.0% Distrito Escolar)
  const scrantonCityEitUsd = Number((netTaxableProfitUsd * 0.024).toFixed(2));
  const scrantonSchoolDistrictEitUsd = Number(
    (netTaxableProfitUsd * 0.01).toFixed(2)
  );
  const scrantonTotalEitUsd = Number(
    (scrantonCityEitUsd + scrantonSchoolDistrictEitUsd).toFixed(2)
  );

  // 2. Municipal — LST Scranton ($156/año = $3/semana o $39/trimestre únicamente del dueño si ganancia neta anual > $15,600)
  const scrantonLstApplicable = annualizedNetProfitProjectionUsd > 15600;
  const scrantonLstUsd = scrantonLstApplicable
    ? periodId === 'ANNUAL'
      ? 156
      : 39
    : 0;

  // 3. Municipal — Payroll Preparation Tax (1.034% Berkheimer sobre las distribuciones de ganancias del dueño)
  const scrantonPayrollPrepTaxUsd = Number(
    (netTaxableProfitUsd * 0.01034).toFixed(2)
  );

  // 4. Estatal — PA Personal Income Tax (3.07% sobre la Ganancia Neta del dueño)
  const paPersonalIncomeTaxUsd = Number(
    (netTaxableProfitUsd * 0.0307).toFixed(2)
  );

  // 5. Estatal — PA Sales Tax a Remitir (6.0% exactamente sobre las ventas de productos físicos)
  const paSalesTaxToRemitUsd = Number(
    (productSalesPreTaxUsd * 0.06).toFixed(2)
  );

  // 6. Federal — Self-Employment Tax (15.3% sobre el 92.35% de la Ganancia Neta del dueño)
  const federalSelfEmploymentTaxableBaseUsd = Number(
    (netTaxableProfitUsd * 0.9235).toFixed(2)
  );
  const federalSelfEmploymentTaxUsd = Number(
    (federalSelfEmploymentTaxableBaseUsd * 0.153).toFixed(2)
  );

  const totalIncomeAndMunicipalTaxesUsd = Number(
    (
      scrantonTotalEitUsd +
      scrantonLstUsd +
      scrantonPayrollPrepTaxUsd +
      paPersonalIncomeTaxUsd +
      federalSelfEmploymentTaxUsd
    ).toFixed(2)
  );

  const totalTaxReserveIncludingSalesTaxUsd = Number(
    (totalIncomeAndMunicipalTaxesUsd + paSalesTaxToRemitUsd).toFixed(2)
  );

  const effectiveOwnerTaxRatePct =
    netTaxableProfitUsd > 0
      ? Number(
          ((totalIncomeAndMunicipalTaxesUsd / netTaxableProfitUsd) * 100).toFixed(
            2
          )
        )
      : 0;

  return {
    periodId,
    periodLabel: periodMeta.label,
    weeksInPeriod: periodMeta.weeks,
    boothRentalIncomeUsd,
    ownerServicesIncomeUsd,
    productSalesPreTaxUsd,
    totalGrossIncomePreTaxUsd,
    deductibleExpensesUsd,
    netTaxableProfitUsd,
    annualizedNetProfitProjectionUsd,
    scrantonCityEitUsd,
    scrantonSchoolDistrictEitUsd,
    scrantonTotalEitUsd,
    scrantonLstApplicable,
    scrantonLstUsd,
    scrantonPayrollPrepTaxUsd,
    paPersonalIncomeTaxUsd,
    paSalesTaxToRemitUsd,
    federalSelfEmploymentTaxableBaseUsd,
    federalSelfEmploymentTaxUsd,
    totalIncomeAndMunicipalTaxesUsd,
    totalTaxReserveIncludingSalesTaxUsd,
    effectiveOwnerTaxRatePct,
  };
}

export const ScrantonFiscalModule: React.FC<ScrantonFiscalModuleProps> = ({
  chairs,
}) => {
  const contractGeneratorRef = useRef<HTMLDivElement | null>(null);

  // Periodo Fiscal Activo
  const [selectedPeriod, setSelectedPeriod] = useState<FiscalPeriodId>('Q4');

  // 1. Checklist de Apertura y Cumplimiento en Scranton, PA
  const [checklistOpen, setChecklistOpen] = useState<boolean>(false);
  const [checklist, setChecklist] = useState<ScrantonComplianceChecklistItem[]>(
    () => {
      try {
        const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
        if (saved) return JSON.parse(saved);
      } catch {}
      return INITIAL_COMPLIANCE_CHECKLIST;
    }
  );

  // 2. Libro Mayor Contable (Ingresos por Renta de Sillas, Servicios del Dueño, Productos y Gastos)
  const [ledgerEntries, setLedgerEntries] = useState<ScrantonLedgerEntry[]>(
    () => {
      try {
        const saved = localStorage.getItem(LEDGER_STORAGE_KEY);
        if (saved) return JSON.parse(saved);
      } catch {}
      return INITIAL_LEDGER_ENTRIES;
    }
  );

  // 3. Perfiles 1099 de Barberos Independientes
  const [barberProfiles, setBarberProfiles] = useState<
    IndependentBarber1099Profile[]
  >(() => {
    try {
      const saved = localStorage.getItem(BARBERS_1099_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_BARBER_1099_PROFILES;
  });

  // Formulario rápido para registrar movimientos contables
  const [entryForm, setEntryForm] = useState<{
    type: LedgerEntryType;
    quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
    chairId: string;
    amountUsd: string;
    description: string;
    expenseCategory: DeductibleExpenseCategory;
  }>({
    type: 'booth_rental',
    quarter: 'Q4',
    chairId: chairs[0]?.id || 'chair-1',
    amountUsd: '260',
    description: '',
    expenseCategory: 'Alquiler del Local (Scranton)',
  });

  // 4. Configuración del Generador de Contrato Booth Rental Agreement
  const [contractConfig, setContractConfig] =
    useState<BoothRentalContractConfig>(() => {
      try {
        const saved = localStorage.getItem(CONTRACT_CFG_STORAGE_KEY);
        if (saved) return JSON.parse(saved);
      } catch {}
      const firstBarber = INITIAL_BARBER_1099_PROFILES[0];
      return {
        shopLegalName: 'Caballero Lab Barbershop LLC',
        shopDbaName: 'LA BARBERÍA RD · CABALLERO LAB',
        shopAddressScranton: '412 Lackawanna Ave, Suite 102, Scranton, PA 18503',
        ownerLegalName: 'Cesil Roa (Managing Member)',
        barberChairId: firstBarber.chairId,
        barberLegalName: firstBarber.barberLegalName,
        paBarberLicenseNumber: firstBarber.paBarberLicenseNumber,
        chairNumber: firstBarber.chairNumber,
        rentAmountUsd: firstBarber.rentalRateUsd,
        paymentFrequency: firstBarber.rentalFrequency,
        paymentDueDayLabel: 'Semanal cada viernes / Weekly on Fridays',
        securityDepositUsd: firstBarber.securityDepositUsd,
        startDate: firstBarber.contractStartDate,
        durationMonths: firstBarber.contractDurationMonths,
        languageMode: 'bilingual',
      };
    });

  // Sincronización con localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checklist));
    } catch {}
  }, [checklist]);

  useEffect(() => {
    try {
      localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(ledgerEntries));
    } catch {}
  }, [ledgerEntries]);

  // Escuchar pagos de renta de silla reportados desde el Portal del Barbero (BoothRentTracker)
  useEffect(() => {
    const syncFromBarberBoothTracker = () => {
      try {
        const saved = localStorage.getItem(LEDGER_STORAGE_KEY);
        if (saved) {
          setLedgerEntries(JSON.parse(saved));
        }
      } catch {}
    };
    window.addEventListener(
      'scranton-booth-rent-updated',
      syncFromBarberBoothTracker
    );
    window.addEventListener('storage', syncFromBarberBoothTracker);
    return () => {
      window.removeEventListener(
        'scranton-booth-rent-updated',
        syncFromBarberBoothTracker
      );
      window.removeEventListener('storage', syncFromBarberBoothTracker);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        BARBERS_1099_STORAGE_KEY,
        JSON.stringify(barberProfiles)
      );
    } catch {}
  }, [barberProfiles]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CONTRACT_CFG_STORAGE_KEY,
        JSON.stringify(contractConfig)
      );
    } catch {}
  }, [contractConfig]);

  // Asegurar que nuevas sillas añadidas en el mapa tengan perfil 1099
  useEffect(() => {
    setBarberProfiles((prev) => {
      const existingIds = new Set(prev.map((p) => p.chairId));
      const additions: IndependentBarber1099Profile[] = [];
      for (const ch of chairs) {
        if (!existingIds.has(ch.id)) {
          additions.push({
            chairId: ch.id,
            chairNumber: ch.number,
            barberLegalName: ch.barberName,
            displayName: ch.barberName,
            paBarberLicenseNumber: `BB069${ch.number}00`,
            paLicenseActive: true,
            w9Received: false,
            tinLast4: '0000',
            rentalRateUsd: 250,
            rentalFrequency: 'weekly',
            securityDepositUsd: 500,
            form1099Type: '1099-MISC',
            contractStartDate: new Date().toISOString().split('T')[0],
            contractDurationMonths: 12,
          });
        }
      }
      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
  }, [chairs]);

  // Cálculos Fiscales en Vivo para el Periodo Seleccionado
  const taxSummary = useMemo(
    () => calculateScrantonOwnerTaxes(selectedPeriod, ledgerEntries),
    [selectedPeriod, ledgerEntries]
  );

  // Mapa de Renta Recaudada por Silla en el Periodo Activo
  const barberCollectedMap = useMemo(() => {
    const map: Record<string, number> = {};
    const filtered =
      selectedPeriod === 'ANNUAL'
        ? ledgerEntries
        : ledgerEntries.filter((e) => e.quarter === selectedPeriod);

    for (const entry of filtered) {
      if (entry.type === 'booth_rental' && entry.chairId) {
        map[entry.chairId] = (map[entry.chairId] || 0) + entry.amountUsd;
      }
    }
    return map;
  }, [selectedPeriod, ledgerEntries]);

  const filteredPeriodEntries = useMemo(() => {
    return (
      selectedPeriod === 'ANNUAL'
        ? ledgerEntries
        : ledgerEntries.filter((e) => e.quarter === selectedPeriod)
    ).slice(0, 12);
  }, [selectedPeriod, ledgerEntries]);

  const completedChecklistCount = checklist.filter((i) => i.completed).length;

  const handleToggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleAddLedgerEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(1, Number(entryForm.amountUsd) || 0);
    if (!numericAmount) return;

    const targetBarber = barberProfiles.find(
      (b) => b.chairId === entryForm.chairId
    );
    const salesTax =
      entryForm.type === 'product_sale'
        ? Number((numericAmount * 0.06).toFixed(2))
        : 0;

    const defaultDesc =
      entryForm.type === 'booth_rental'
        ? `Cobro Renta Silla #0${targetBarber?.chairNumber || 1} — ${
            targetBarber?.barberLegalName || 'Barbero 1099'
          }`
        : entryForm.type === 'owner_service'
        ? 'Servicios Propios del Dueño en Silla Principal'
        : entryForm.type === 'product_sale'
        ? 'Venta de Productos Físicos en Vitrina (+6% PA Sales Tax)'
        : `Gasto Deducible: ${entryForm.expenseCategory}`;

    const newEntry: ScrantonLedgerEntry = {
      id: `ldg-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      quarter: entryForm.quarter,
      type: entryForm.type,
      description: entryForm.description.trim() || defaultDesc,
      amountUsd: numericAmount,
      salesTaxCollectedUsd: salesTax,
      chairId:
        entryForm.type === 'booth_rental' ? entryForm.chairId : undefined,
      barberName:
        entryForm.type === 'booth_rental'
          ? targetBarber?.barberLegalName
          : undefined,
      expenseCategory:
        entryForm.type === 'deductible_expense'
          ? entryForm.expenseCategory
          : undefined,
    };

    setLedgerEntries((prev) => [newEntry, ...prev]);
    setEntryForm((prev) => ({ ...prev, description: '' }));
  };

  const handleDeleteLedgerEntry = (id: string) => {
    setLedgerEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateBarberProfile = (
    chairId: string,
    patch: Partial<IndependentBarber1099Profile>
  ) => {
    setBarberProfiles((prev) =>
      prev.map((bp) => (bp.chairId === chairId ? { ...bp, ...patch } : bp))
    );
  };

  const handleSelectBarberForContract = (
    profile: IndependentBarber1099Profile,
    autoDownloadPdf: boolean = false
  ) => {
    const updatedConfig: BoothRentalContractConfig = {
      ...contractConfig,
      barberChairId: profile.chairId,
      barberLegalName: profile.barberLegalName,
      paBarberLicenseNumber: profile.paBarberLicenseNumber,
      chairNumber: profile.chairNumber,
      rentAmountUsd: profile.rentalRateUsd,
      paymentFrequency: profile.rentalFrequency,
      paymentDueDayLabel:
        profile.rentalFrequency === 'weekly'
          ? 'Semanal cada viernes / Weekly on Fridays'
          : 'Mensual el día 1 / Monthly on the 1st',
      securityDepositUsd: profile.securityDepositUsd,
      startDate: profile.contractStartDate,
      durationMonths: profile.contractDurationMonths,
    };

    setContractConfig(updatedConfig);

    if (autoDownloadPdf) {
      exportBoothRentalContractPdf(updatedConfig);
    } else if (contractGeneratorRef.current) {
      contractGeneratorRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  const handleExportFiscalReportPdf = () => {
    exportScrantonFiscalReportPdf({
      shopLegalName: contractConfig.shopLegalName,
      shopAddress: contractConfig.shopAddressScranton,
      summary: taxSummary,
      barberProfiles,
      barberCollectedMap,
      entries: ledgerEntries,
    });
  };

  const handleExportContractPdf = () => {
    exportBoothRentalContractPdf(contractConfig);
  };

  return (
    <div className="space-y-8">
      {/* =====================================================================
          CABECERA EJECUTIVA DEL MÓDULO FISCAL SCRANTON, PA (MODELO 1099)
         ===================================================================== */}
      <section className="bg-[#16161A] border-2 border-[#D9A05B]/70 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-[#26262E]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
              <Landmark className="w-4 h-4" />
              <span>
                PORTAL INTERNO RBAC · SCRANTON, PA (LACKAWANNA COUNTY) · MODELO 1099
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F4F6]">
              Reportes Fiscales, Renta de Sillas 1099 &amp; Contratos Booth Rental
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-3xl">
              Motor contable configurado para propietario de barbería en Scranton que renta estaciones a barberos independientes (1099): calcula impuestos municipales (<strong className="text-[#F4F4F6]">Berkheimer EIT 3.4%, LST $156/año, Payroll Prep 1.034%</strong>), estatales de Pensilvania (<strong className="text-[#F4F4F6]">PA Income 3.07% + Sales Tax 6.0%</strong>) y federales (<strong className="text-[#F4F4F6]">IRS Self-Employment 15.3% sobre 92.35%</strong>).
            </p>
          </div>

          {/* Botones Directos de Exportación PDF */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExportFiscalReportPdf}
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold flex items-center gap-2 shadow-xl cursor-pointer transition-all"
            >
              <Download className="w-4 h-4" />
              <span>PDF 1 · Exportar Reporte Fiscal ({selectedPeriod})</span>
            </button>

            <button
              type="button"
              onClick={handleExportContractPdf}
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#0B0B0D] hover:border-[#D9A05B] text-[#F4F4F6] border border-[#26262E] text-xs font-bold flex items-center gap-2 cursor-pointer transition-all"
            >
              <FileSignature className="w-4 h-4 text-[#D9A05B]" />
              <span>PDF 2 · Descargar Contrato Booth Rental</span>
            </button>
          </div>
        </div>

        {/* Selector de Periodo Fiscal (Q1, Q2, Q3, Q4 y Anual Cierre 1099) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['Q1', 'Q2', 'Q3', 'Q4', 'ANNUAL'] as FiscalPeriodId[]).map(
              (pid) => {
                const isActive = selectedPeriod === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      setSelectedPeriod(pid);
                      if (pid !== 'ANNUAL') {
                        setEntryForm((prev) => ({ ...prev, quarter: pid }));
                      }
                    }}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-mono-tabular font-bold border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] shadow-md'
                        : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                    }`}
                  >
                    {PERIOD_LABELS[pid].label}
                  </button>
                );
              }
            )}
          </div>

          <div className="text-xs font-mono-tabular text-[#A1A1AA]">
            Jurisdicción Activa:{' '}
            <strong className="text-[#22c55e]">
              Scranton PSD #350301 · Lackawanna County
            </strong>
          </div>
        </div>

        {/* 4 TARJETAS KPI PRINCIPALES */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#A1A1AA]">
              <span>1. INGRESOS RENTA DE SILLAS</span>
              <Building2 className="w-4 h-4 text-[#D9A05B]" />
            </div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
              ${taxSummary.boothRentalIncomeUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#22c55e]">
              Exento de PA Sales Tax (0.0%) · {barberProfiles.length} Sillas 1099
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#A1A1AA]">
              <span>2. GANANCIA NETA DEL DUEÑO</span>
              <DollarSign className="w-4 h-4 text-[#22c55e]" />
            </div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#22c55e]">
              ${taxSummary.netTaxableProfitUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#A1A1AA]">
              Bruto ${taxSummary.totalGrossIncomePreTaxUsd.toLocaleString()} − Gastos $
              {taxSummary.deductibleExpensesUsd.toLocaleString()}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B0B0D] border-2 border-[#D9A05B]/70 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#D9A05B]">
              <span>3. RESERVA TOTAL IMPUESTOS</span>
              <Scale className="w-4 h-4 text-[#D9A05B]" />
            </div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#D9A05B]">
              ${taxSummary.totalTaxReserveIncludingSalesTaxUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#A1A1AA]">
              Scranton + PA + IRS ({taxSummary.effectiveOwnerTaxRatePct}% s/neto) + Sales Tax
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#A1A1AA]">
              <span>4. PA SALES TAX A REMITIR (6%)</span>
              <Receipt className="w-4 h-4 text-[#f59e0b]" />
            </div>
            <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#f59e0b]">
              ${taxSummary.paSalesTaxToRemitUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#A1A1AA]">
              6.0% sobre ${taxSummary.productSalesPreTaxUsd.toLocaleString()} en productos físicos
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BLOQUE COLAPSABLE: CHECKLIST INTERACTIVO DE APERTURA EN SCRANTON, PA
         ===================================================================== */}
      <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={() => setChecklistOpen((prev) => !prev)}
          className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#22c55e]/15 border border-[#22c55e]/40 flex items-center justify-center text-[#22c55e] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
                CUMPLIMIENTO LEGAL &amp; APERTURA EN SCRANTON, PA
              </div>
              <h3 className="font-display text-2xl font-bold text-[#F4F4F6]">
                Checklist Obligatorio del Local (IRS · Pensilvania · Berkheimer Scranton)
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <span className="px-3.5 py-1.5 rounded-xl bg-[#0B0B0D] border border-[#22c55e]/50 text-xs font-mono-tabular font-bold text-[#22c55e]">
              {completedChecklistCount} / {checklist.length} Completados
            </span>
            {checklistOpen ? (
              <ChevronUp className="w-5 h-5 text-[#D9A05B]" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[#D9A05B]" />
            )}
          </div>
        </button>

        {checklistOpen && (
          <div className="mt-6 pt-6 border-t border-[#26262E] grid grid-cols-1 md:grid-cols-2 gap-4">
            {checklist.map((item) => (
              <div
                key={item.id}
                onClick={() => handleToggleChecklistItem(item.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                  item.completed
                    ? 'bg-[#0B0B0D] border-[#22c55e]/40'
                    : 'bg-[#0B0B0D]/60 border-[#26262E] hover:border-[#D9A05B]'
                }`}
              >
                <button
                  type="button"
                  aria-label={`Marcar ${item.title}`}
                  className="mt-0.5 text-[#D9A05B] shrink-0 cursor-pointer"
                >
                  {item.completed ? (
                    <CheckSquare className="w-5 h-5 text-[#22c55e]" />
                  ) : (
                    <Square className="w-5 h-5 text-[#A1A1AA]" />
                  )}
                </button>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#16161A] border border-[#26262E] font-mono-tabular text-[10px] font-bold text-[#D9A05B]">
                      {item.code}
                    </span>
                    <span className="text-[11px] text-[#A1A1AA]">
                      {item.agency}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#F4F4F6]">
                    {item.title}
                  </div>
                  <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          DESGLOSE CONTABLE Y CALCULADORA FISCAL + REGISTRO DE MOVIMIENTOS
         ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Columna Izquierda (7 Cols): Tabla Oficial de Impuestos Scranton, PA + IRS */}
        <div className="lg:col-span-7 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26262E]">
            <div>
              <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
                MOTOR FISCAL SCRANTON · {taxSummary.periodLabel}
              </span>
              <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-1">
                1. Fuentes de Ingreso &amp; 2. Obligaciones del Dueño
              </h3>
            </div>
            <button
              type="button"
              onClick={handleExportFiscalReportPdf}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0B0B0D] border border-[#D9A05B]/60 text-[#D9A05B] hover:bg-[#D9A05B] hover:text-[#0B0B0D] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Descargar PDF Fiscal</span>
            </button>
          </div>

          {/* Bloque A: Fuentes de Ingreso y Ganancia Neta */}
          <div className="space-y-2.5 text-xs">
            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between">
              <div>
                <div className="font-bold text-[#F4F4F6]">
                  1.1 Cobro por Renta de Sillas (Booth Rental Income)
                </div>
                <div className="text-[11px] text-[#22c55e]">
                  Exento de PA Sales Tax (0.0%) · Pagos de barberos 1099
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#F4F4F6]">
                ${taxSummary.boothRentalIncomeUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between">
              <div>
                <div className="font-bold text-[#F4F4F6]">
                  1.2 Servicios Propios del Dueño (Cortes y Barba Directos)
                </div>
                <div className="text-[11px] text-[#22c55e]">
                  Exento de PA Sales Tax (0.0%) · Servicios personales de barbería
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#F4F4F6]">
                ${taxSummary.ownerServicesIncomeUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between">
              <div>
                <div className="font-bold text-[#F4F4F6]">
                  1.3 Venta de Productos Físicos (Tienda / Vitrina sin Tax)
                </div>
                <div className="text-[11px] text-[#f59e0b]">
                  Gravado con 6.0% PA Sales Tax (Condado de Lackawanna)
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#F4F4F6]">
                ${taxSummary.productSalesPreTaxUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D]/60 border border-[#ef4444]/40 flex items-center justify-between">
              <div>
                <div className="font-bold text-[#fca5a5]">
                  (−) Gastos Operativos Deducibles del Local
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  Alquiler, electricidad, agua, seguros, desinfección e insumos generales
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#ef4444]">
                −${taxSummary.deductibleExpensesUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#22c55e]/10 border-2 border-[#22c55e]/50 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#F4F4F6]">
                  (=) GANANCIA NETA IMPONIBLE DEL DUEÑO
                </div>
                <div className="text-[11px] text-[#22c55e] font-mono-tabular">
                  Proyección anualizada: $
                  {taxSummary.annualizedNetProfitProjectionUsd.toLocaleString(
                    'en-US',
                    { minimumFractionDigits: 2 }
                  )}{' '}
                  USD
                </div>
              </div>
              <span className="font-mono-tabular text-lg font-bold text-[#22c55e]">
                ${taxSummary.netTaxableProfitUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Bloque B: Obligaciones Fiscales Exclusivas del Dueño */}
          <div className="pt-4 border-t border-[#26262E] space-y-2.5 text-xs">
            <h4 className="font-mono-tabular uppercase tracking-wider text-[#D9A05B] font-bold">
              Desglose de Impuestos sobre Ganancia Neta + Sales Tax
            </h4>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#F4F4F6]">
                  Municipal — EIT Scranton (3.40% Total)
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  2.4% Ciudad de Scranton (${taxSummary.scrantonCityEitUsd.toFixed(2)}) + 1.0% Distrito Escolar (${taxSummary.scrantonSchoolDistrictEitUsd.toFixed(2)})
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#D9A05B]">
                ${taxSummary.scrantonTotalEitUsd.toFixed(2)}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#F4F4F6]">
                  Municipal — LST Scranton ($156/año · $3/semana)
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  {taxSummary.scrantonLstApplicable
                    ? 'Aplica (> $15,600/año) · Únicamente por el dueño (No se retiene por barberos 1099)'
                    : 'Exento (ganancia neta anual proyectada menor a $15,600)'}
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#D9A05B]">
                ${taxSummary.scrantonLstUsd.toFixed(2)}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#F4F4F6]">
                  Municipal — Payroll Preparation Tax (1.034% Berkheimer)
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  1.034% únicamente sobre distribuciones de ganancia del dueño ($0 nómina W-2)
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#D9A05B]">
                ${taxSummary.scrantonPayrollPrepTaxUsd.toFixed(2)}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#F4F4F6]">
                  Estatal — PA Personal Income Tax (3.07%)
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  Tasa fija de Pensilvania (PA-40 Schedule C) sobre Ganancia Neta
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#D9A05B]">
                ${taxSummary.paPersonalIncomeTaxUsd.toFixed(2)}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#F4F4F6]">
                  Federal — Self-Employment Tax (15.3% sobre el 92.35%)
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  Seguro Social (12.4%) + Medicare (2.9%) sobre base gravable de $
                  {taxSummary.federalSelfEmploymentTaxableBaseUsd.toFixed(2)}
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#D9A05B]">
                ${taxSummary.federalSelfEmploymentTaxUsd.toFixed(2)}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#f59e0b]/40 flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#f59e0b]">
                  Estatal — PA Sales Tax Recaudado a Remitir (6.0%)
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  Exclusivamente sobre los ${taxSummary.productSalesPreTaxUsd.toFixed(2)} de productos vendidos
                </div>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#f59e0b]">
                ${taxSummary.paSalesTaxToRemitUsd.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Columna Derecha (5 Cols): Formulario Rápido de Registro Contable + Últimos Movimientos */}
        <div className="lg:col-span-5 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="pb-4 border-b border-[#26262E]">
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
              LIBRO CONTABLE EN VIVO
            </span>
            <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-1">
              Registrar Ingreso o Gasto Deducible
            </h3>
          </div>

          <form onSubmit={handleAddLedgerEntry} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Tipo de Movimiento
                </label>
                <select
                  value={entryForm.type}
                  onChange={(e) =>
                    setEntryForm({
                      ...entryForm,
                      type: e.target.value as LedgerEntryType,
                    })
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 text-xs font-semibold bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                >
                  <option value="booth_rental">
                    1. Cobro Renta de Silla (0% Tax)
                  </option>
                  <option value="owner_service">
                    2. Servicio Propio Dueño (0% Tax)
                  </option>
                  <option value="product_sale">
                    3. Venta Producto Físico (+6% PA Tax)
                  </option>
                  <option value="deductible_expense">
                    4. Gasto Deducible del Local (−)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Trimestre Fiscal
                </label>
                <select
                  value={entryForm.quarter}
                  onChange={(e) =>
                    setEntryForm({
                      ...entryForm,
                      quarter: e.target.value as 'Q1' | 'Q2' | 'Q3' | 'Q4',
                    })
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 text-xs font-mono-tabular font-bold bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                >
                  <option value="Q1">Q1 (Ene - Mar)</option>
                  <option value="Q2">Q2 (Abr - Jun)</option>
                  <option value="Q3">Q3 (Jul - Sep)</option>
                  <option value="Q4">Q4 (Oct - Dic)</option>
                </select>
              </div>
            </div>

            {entryForm.type === 'booth_rental' && (
              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Silla / Barbero Independiente (1099)
                </label>
                <select
                  value={entryForm.chairId}
                  onChange={(e) => {
                    const prof = barberProfiles.find(
                      (b) => b.chairId === e.target.value
                    );
                    setEntryForm({
                      ...entryForm,
                      chairId: e.target.value,
                      amountUsd: prof
                        ? String(prof.rentalRateUsd)
                        : entryForm.amountUsd,
                    });
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2 text-xs bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                >
                  {barberProfiles.map((bp) => (
                    <option key={bp.chairId} value={bp.chairId}>
                      Silla #0{bp.chairNumber} — {bp.barberLegalName} ($
                      {bp.rentalRateUsd}/
                      {bp.rentalFrequency === 'weekly' ? 'sem' : 'mes'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {entryForm.type === 'deductible_expense' && (
              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Categoría de Gasto Deducible (Schedule C)
                </label>
                <select
                  value={entryForm.expenseCategory}
                  onChange={(e) =>
                    setEntryForm({
                      ...entryForm,
                      expenseCategory: e.target
                        .value as DeductibleExpenseCategory,
                    })
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 text-xs bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Monto Base ($ USD sin Tax)
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={entryForm.amountUsd}
                  onChange={(e) =>
                    setEntryForm({ ...entryForm, amountUsd: e.target.value })
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Concepto / Nota (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej. Pago viernes Silla #01"
                  value={entryForm.description}
                  onChange={(e) =>
                    setEntryForm({ ...entryForm, description: e.target.value })
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 text-xs bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Movimiento en {entryForm.quarter}</span>
            </button>
          </form>

          {/* Historial de Asientos del Periodo */}
          <div className="pt-4 border-t border-[#26262E] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#F4F4F6]">
                Movimientos Registrados ({selectedPeriod})
              </span>
              <span className="text-[11px] text-[#A1A1AA]">
                Recálculo automático
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {filteredPeriodEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3 rounded-xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#F4F4F6] truncate">
                      {entry.description}
                    </div>
                    <div className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                      {entry.quarter} · {entry.date}
                      {entry.salesTaxCollectedUsd > 0 &&
                        ` · +$${entry.salesTaxCollectedUsd.toFixed(2)} PA Tax (6%)`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono-tabular font-bold ${
                        entry.type === 'deductible_expense'
                          ? 'text-[#ef4444]'
                          : 'text-[#22c55e]'
                      }`}
                    >
                      {entry.type === 'deductible_expense' ? '−' : '+'}$
                      {entry.amountUsd.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteLedgerEntry(entry.id)}
                      className="p-1.5 text-[#A1A1AA] hover:text-[#ef4444] cursor-pointer"
                      title="Eliminar asiento"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 3: CONTROL DE SILLAS RENTADAS & FORMULARIOS 1099
         ===================================================================== */}
      <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div>
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
              ANEXO 1099 · CONTRATISTAS INDEPENDIENTES EN SCRANTON
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6] mt-1">
              Control de Sillas Rentadas &amp; Formularios 1099
            </h3>
          </div>

          {/* Nota Oficial de Cumplimiento 1099 */}
          <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#D9A05B]/50 max-w-xl text-xs text-[#E4E4E7]">
            <strong className="text-[#D9A05B]">Nota de Cumplimiento:</strong>{' '}
            &ldquo;Cada barbero 1099 es responsable de declarar y pagar su propio{' '}
            <strong>15.3% Federal</strong>, <strong>3.07% PA Estatal</strong>,{' '}
            <strong>3.4% EIT Scranton</strong> y <strong>$156/año LST</strong>.&rdquo;
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#26262E] text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
                <th className="py-3.5 px-3">Silla / Barbero (1099)</th>
                <th className="py-3.5 px-3">Formulario W-9</th>
                <th className="py-3.5 px-3">Licencia Estatal PA Barber</th>
                <th className="py-3.5 px-3">Tarifa Renta</th>
                <th className="py-3.5 px-3">Recaudado ({selectedPeriod})</th>
                <th className="py-3.5 px-3">Formulario Fin de Año</th>
                <th className="py-3.5 px-3 text-right">Contrato PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26262E] text-xs">
              {barberProfiles.map((bp) => {
                const collected = barberCollectedMap[bp.chairId] || 0;
                return (
                  <tr
                    key={bp.chairId}
                    className="hover:bg-[#0B0B0D]/60 transition-colors"
                  >
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-1 rounded-lg bg-[#D9A05B]/15 border border-[#D9A05B]/40 font-mono-tabular font-bold text-[#D9A05B]">
                          #0{bp.chairNumber}
                        </span>
                        <div>
                          <div className="font-bold text-[#F4F4F6]">
                            {bp.barberLegalName}
                          </div>
                          <div className="text-[11px] text-[#A1A1AA]">
                            TIN/SSN: •••-••-{bp.tinLast4}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateBarberProfile(bp.chairId, {
                            w9Received: !bp.w9Received,
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          bp.w9Received
                            ? 'bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/40'
                            : 'bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/40'
                        }`}
                      >
                        {bp.w9Received ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>✅ Recibido</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>⚠️ Pendiente</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-4 px-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateBarberProfile(bp.chairId, {
                              paLicenseActive: !bp.paLicenseActive,
                            })
                          }
                          className={`px-3 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            bp.paLicenseActive
                              ? 'bg-[#22c55e]/15 text-[#22c55e] border border-[#22c55e]/40'
                              : 'bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/40'
                          }`}
                        >
                          <span>
                            {bp.paLicenseActive ? '✅ Activa' : '⚠️ Revisar'}
                          </span>
                        </button>
                        <span className="font-mono-tabular text-[11px] text-[#A1A1AA]">
                          {bp.paBarberLicenseNumber}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-3 font-mono-tabular">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#F4F4F6] font-bold">
                          ${bp.rentalRateUsd} USD
                        </span>
                        <span className="text-[#A1A1AA]">
                          /{bp.rentalFrequency === 'weekly' ? 'sem' : 'mes'}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      <div className="font-mono-tabular font-bold text-[#22c55e]">
                        ${collected.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD
                      </div>
                      <div className="mt-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#22c55e]/15 border border-[#22c55e]/40 text-[10px] font-semibold text-[#22c55e]">
                          ✅ Al día
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      <select
                        value={bp.form1099Type}
                        onChange={(e) =>
                          handleUpdateBarberProfile(bp.chairId, {
                            form1099Type: e.target.value as Form1099Type,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#26262E] font-mono-tabular text-xs text-[#D9A05B] font-bold"
                      >
                        <option value="1099-MISC">1099-MISC (Renta Silla)</option>
                        <option value="1099-NEC">1099-NEC (Servicios)</option>
                      </select>
                    </td>

                    <td className="py-4 px-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectBarberForContract(bp, false)
                          }
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-[#F4F4F6] text-xs font-semibold cursor-pointer"
                        >
                          Editar Vista Previa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectBarberForContract(bp, true)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>📝 Generar Contrato PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* =====================================================================
          SECCIÓN 4: GENERADOR INTERACTIVO DE CONTRATO BOOTH RENTAL AGREEMENT
         ===================================================================== */}
      <section
        ref={contractGeneratorRef}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Columna Izquierda (5 Cols): Configurador de Campos del Contrato */}
        <div className="lg:col-span-5 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="pb-4 border-b border-[#26262E]">
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
              PLANTILLA LEGAL PERSONALIZABLE · PENNSYLVANIA
            </span>
            <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-1">
              Generador de Contrato Booth Rental (1099)
            </h3>
          </div>

          {/* Selector de Idioma del Contrato */}
          <div>
            <label className="block text-xs font-semibold text-[#F4F4F6] mb-2">
              Modalidad de Idioma del Documento PDF
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setContractConfig({
                    ...contractConfig,
                    languageMode: 'bilingual' as ContractLanguageMode,
                  })
                }
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                  contractConfig.languageMode === 'bilingual'
                    ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B]'
                    : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                }`}
              >
                Bilingüe (Inglés / Español)
              </button>
              <button
                type="button"
                onClick={() =>
                  setContractConfig({
                    ...contractConfig,
                    languageMode: 'english_pa' as ContractLanguageMode,
                  })
                }
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                  contractConfig.languageMode === 'english_pa'
                    ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B]'
                    : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                }`}
              >
                Inglés Legal PA
              </button>
            </div>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-[#F4F4F6] mb-1">
                Nombre Legal de la Barbería (Arrendador / Landlord)
              </label>
              <input
                type="text"
                value={contractConfig.shopLegalName}
                onChange={(e) =>
                  setContractConfig({
                    ...contractConfig,
                    shopLegalName: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#F4F4F6] mb-1">
                Dirección del Local en Scranton, PA
              </label>
              <input
                type="text"
                value={contractConfig.shopAddressScranton}
                onChange={(e) =>
                  setContractConfig({
                    ...contractConfig,
                    shopAddressScranton: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#F4F4F6] mb-1">
                Seleccionar Barbero Independiente (Autocompletar)
              </label>
              <select
                value={contractConfig.barberChairId}
                onChange={(e) => {
                  const found = barberProfiles.find(
                    (b) => b.chairId === e.target.value
                  );
                  if (found) handleSelectBarberForContract(found, false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#0B0B0D] border border-[#D9A05B] rounded-xl text-[#F4F4F6] font-semibold"
              >
                {barberProfiles.map((bp) => (
                  <option key={bp.chairId} value={bp.chairId}>
                    Silla #0{bp.chairNumber} — {bp.barberLegalName} (Lic.{' '}
                    {bp.paBarberLicenseNumber})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#F4F4F6] mb-1">
                  Nombre Legal del Barbero (1099)
                </label>
                <input
                  type="text"
                  value={contractConfig.barberLegalName}
                  onChange={(e) =>
                    setContractConfig({
                      ...contractConfig,
                      barberLegalName: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#F4F4F6] mb-1">
                  Licencia PA State Board #
                </label>
                <input
                  type="text"
                  value={contractConfig.paBarberLicenseNumber}
                  onChange={(e) =>
                    setContractConfig({
                      ...contractConfig,
                      paBarberLicenseNumber: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-[#F4F4F6] mb-1">
                  Silla #
                </label>
                <input
                  type="number"
                  min="1"
                  value={contractConfig.chairNumber}
                  onChange={(e) =>
                    setContractConfig({
                      ...contractConfig,
                      chairNumber: Number(e.target.value) || 1,
                    })
                  }
                  className="w-full min-h-[44px] px-3 py-2 font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#F4F4F6] mb-1">
                  Renta ($ USD)
                </label>
                <input
                  type="number"
                  min="1"
                  value={contractConfig.rentAmountUsd}
                  onChange={(e) =>
                    setContractConfig({
                      ...contractConfig,
                      rentAmountUsd: Number(e.target.value) || 250,
                    })
                  }
                  className="w-full min-h-[44px] px-3 py-2 font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#F4F4F6] mb-1">
                  Frecuencia
                </label>
                <select
                  value={contractConfig.paymentFrequency}
                  onChange={(e) =>
                    setContractConfig({
                      ...contractConfig,
                      paymentFrequency: e.target
                        .value as RentalPaymentFrequency,
                    })
                  }
                  className="w-full min-h-[44px] px-2.5 py-2 bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                >
                  <option value="weekly">Semanal (Viernes)</option>
                  <option value="monthly">Mensual</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-[#F4F4F6] mb-1">
                  Depósito ($ USD)
                </label>
                <input
                  type="number"
                  min="0"
                  value={contractConfig.securityDepositUsd}
                  onChange={(e) =>
                    setContractConfig({
                      ...contractConfig,
                      securityDepositUsd: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full min-h-[44px] px-3 py-2 font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#F4F4F6] mb-1">
                  Fecha Inicio
                </label>
                <input
                  type="date"
                  value={contractConfig.startDate}
                  onChange={(e) =>
                    setContractConfig({
                      ...contractConfig,
                      startDate: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-2.5 py-2 font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#F4F4F6] mb-1">
                  Duración (Meses)
                </label>
                <input
                  type="number"
                  min="1"
                  value={contractConfig.durationMonths}
                  onChange={(e) =>
                    setContractConfig({
                      ...contractConfig,
                      durationMonths: Number(e.target.value) || 12,
                    })
                  }
                  className="w-full min-h-[44px] px-3 py-2 font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportContractPdf}
            className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold flex items-center justify-center gap-2 shadow-xl cursor-pointer transition-all"
          >
            <Download className="w-4 h-4" />
            <span>
              Descargar Contrato PDF Listo para Firmar (Silla #0
              {contractConfig.chairNumber})
            </span>
          </button>
        </div>

        {/* Columna Derecha (7 Cols): Vista Previa en Vivo del Documento Legal Booth Rental Agreement */}
        <div className="lg:col-span-7 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26262E]">
            <div>
              <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
                VISTA PREVIA DEL DOCUMENTO LEGAL · SCRANTON, PA
              </span>
              <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
                Booth Rental Agreement — Silla #0{contractConfig.chairNumber}
              </h3>
            </div>
            <span className="px-3 py-1 rounded-lg bg-[#0B0B0D] border border-[#D9A05B]/50 text-[11px] font-mono-tabular text-[#D9A05B]">
              {contractConfig.languageMode === 'bilingual'
                ? 'Bilingüe EN/ES'
                : 'Pennsylvania Legal English'}
            </span>
          </div>

          {/* Hoja de Papel Formal para Vista Previa */}
          <div className="bg-[#FAF8F5] text-[#18181B] rounded-2xl p-6 sm:p-8 border-2 border-[#D9A05B] shadow-inner space-y-5 text-xs leading-relaxed">
            <div className="text-center border-b-2 border-[#D9A05B] pb-4 space-y-1">
              <div className="font-mono-tabular text-[10px] uppercase tracking-widest text-[#71717A]">
                COMMONWEALTH OF PENNSYLVANIA · CITY OF SCRANTON · LACKAWANNA COUNTY
              </div>
              <h4 className="font-display text-xl sm:text-2xl font-bold text-[#18181B]">
                {contractConfig.languageMode === 'bilingual'
                  ? 'INDEPENDENT BARBER BOOTH RENTAL AGREEMENT / CONTRATO DE RENTA DE SILLA (1099)'
                  : 'PENNSYLVANIA INDEPENDENT BARBER BOOTH RENTAL AGREEMENT (1099)'}
              </h4>
            </div>

            {/* Cuadro Resumen de Partes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F0ECE1] border border-[#D6CFC2] text-[11px]">
              <div>
                <strong>Landlord / Arrendador:</strong>{' '}
                {contractConfig.shopLegalName}
              </div>
              <div>
                <strong>Dirección Scranton:</strong>{' '}
                {contractConfig.shopAddressScranton}
              </div>
              <div>
                <strong>Tenant / Barbero (1099):</strong>{' '}
                {contractConfig.barberLegalName}
              </div>
              <div>
                <strong>Licencia PA State Board:</strong> #
                {contractConfig.paBarberLicenseNumber}
              </div>
              <div>
                <strong>Estación Asignada:</strong> Silla / Chair #0
                {contractConfig.chairNumber}
              </div>
              <div>
                <strong>Renta Acordada:</strong> ${contractConfig.rentAmountUsd}{' '}
                USD (
                {contractConfig.paymentFrequency === 'weekly'
                  ? 'Semanal cada viernes / Weekly on Fridays'
                  : 'Mensual / Monthly'}
                )
              </div>
              <div>
                <strong>Depósito de Seguridad:</strong> $
                {contractConfig.securityDepositUsd} USD
              </div>
              <div>
                <strong>Vigencia:</strong> Desde {contractConfig.startDate} (
                {contractConfig.durationMonths} meses)
              </div>
            </div>

            {/* 5 Cláusulas Esenciales */}
            <div className="space-y-3 text-[11.5px] text-[#27272A]">
              <div>
                <strong className="text-[#09090B]">
                  1. Relación de Contratista Independiente (1099 / Non-Employee):
                </strong>{' '}
                Ambas partes acuerdan expresamente que{' '}
                <strong>{contractConfig.barberLegalName}</strong> opera como un
                Contratista Independiente (1099) que arrienda la{' '}
                <strong>Silla #0{contractConfig.chairNumber}</strong> y NO es
                empleado (W-2) de <strong>{contractConfig.shopLegalName}</strong>
                . El barbero fija sus propios horarios, define sus tarifas al
                público y conserva el 100% de sus ingresos por cortes y
                servicios.
              </div>

              <div>
                <strong className="text-[#09090B]">
                  2. Obligaciones Fiscales Exclusivas y Formulario W-9 (Scranton, PA &amp; IRS):
                </strong>{' '}
                El Arrendatario entrega su Formulario W-9 firmado y reconoce ser
                el único responsable de declarar y pagar su propio{' '}
                <strong>Federal Self-Employment Tax (15.3%)</strong>,{' '}
                <strong>PA Personal Income Tax (3.07%)</strong>,{' '}
                <strong>EIT de Scranton (3.4% vía Berkheimer)</strong> y{' '}
                <strong>LST de Scranton ($156/año)</strong>.
              </div>

              <div>
                <strong className="text-[#09090B]">
                  3. Licencia Estatal e Higiene (PA State Board of Barber Examiners):
                </strong>{' '}
                El Arrendatario certifica mantener vigente y exhibida en la
                Silla #0{contractConfig.chairNumber} su licencia estatal{' '}
                <strong>#{contractConfig.paBarberLicenseNumber}</strong> y
                cumplir las normas sanitarias y de desinfección (Barbicide / EPA)
                del Código de Pensilvania (49 Pa. Code Chapter 3).
              </div>

              <div>
                <strong className="text-[#09090B]">
                  4. Herramientas, Suministros y Seguro:
                </strong>{' '}
                El barbero aporta sus propias máquinas (clippers/trimmers),
                tijeras, navajas y capa; la barbería provee el sillón de
                barbero, espejo iluminado, acceso a lavacabezas común y
                servicios básicos (electricidad, agua, calefacción/AC).
              </div>
            </div>

            {/* Bloque Formal de Firmas */}
            <div className="pt-6 mt-4 border-t border-[#D6CFC2] grid grid-cols-1 sm:grid-cols-2 gap-6 text-[11px]">
              <div className="space-y-2">
                <div className="h-8 border-b border-[#18181B]" />
                <div className="font-bold text-[#09090B]">
                  FIRMA ARRENDADOR / LANDLORD (OWNER)
                </div>
                <div className="text-[#52525B]">
                  {contractConfig.ownerLegalName} ·{' '}
                  {contractConfig.shopLegalName}
                </div>
                <div className="text-[#71717A]">Fecha / Date: ____/____/2026</div>
              </div>

              <div className="space-y-2">
                <div className="h-8 border-b border-[#18181B]" />
                <div className="font-bold text-[#09090B]">
                  FIRMA ARRENDATARIO / INDEPENDENT BARBER (1099)
                </div>
                <div className="text-[#52525B]">
                  {contractConfig.barberLegalName} · PA Lic. #
                  {contractConfig.paBarberLicenseNumber}
                </div>
                <div className="text-[#71717A]">Fecha / Date: ____/____/2026</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
