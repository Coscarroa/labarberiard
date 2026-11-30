/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Motor de Exportación PDF Profesional (jsPDF) para Scranton, PA (Modelo 1099):
 * 1. exportScrantonFiscalReportPdf(): Reporte Contable y Fiscal Municipal (Scranton/Berkheimer),
 *    Estatal (PA Dept. of Revenue) y Federal (IRS Schedule C / SE) + Anexo 1099.
 * 2. exportBoothRentalContractPdf(): Contrato Legal de Renta de Silla (Booth Rental Agreement)
 *    Bilingüe (Inglés/Español) o Inglés Legal de Pensilvania con marcos formales y bloque de firmas.
 */

import { jsPDF } from 'jspdf';
import type {
  BoothRentalContractConfig,
  IndependentBarber1099Profile,
  ScrantonLedgerEntry,
  ScrantonTaxCalculationSummary,
} from '../types/scrantonTax';

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;
}

/**
 * PDF 1 — Reporte Fiscal Scranton, PA (Modelo 1099)
 */
export function exportScrantonFiscalReportPdf(params: {
  shopLegalName: string;
  shopAddress: string;
  summary: ScrantonTaxCalculationSummary;
  barberProfiles: IndependentBarber1099Profile[];
  barberCollectedMap: Record<string, number>;
  entries: ScrantonLedgerEntry[];
}): void {
  const {
    shopLegalName,
    shopAddress,
    summary,
    barberProfiles,
    barberCollectedMap,
  } = params;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = 16;

  // Encabezado Institucional Oscuro y Dorado
  doc.setFillColor(18, 18, 22);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(217, 160, 91);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    'SCRANTON, PA (LACKAWANNA COUNTY) · MODELO 1099 BOOTH RENTAL TAX REPORT',
    margin,
    11
  );

  doc.setTextColor(244, 244, 246);
  doc.setFontSize(15);
  doc.text(shopLegalName.toUpperCase(), margin, 19);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(185, 185, 195);
  doc.text(
    `${shopAddress}  |  Periodo Fiscal: ${summary.periodLabel}  |  Emitido: ${new Date().toLocaleDateString('es-DO')}`,
    margin,
    26
  );

  y = 42;

  // SECCIÓN 1: FUENTES DE INGRESO BRUTO DEL DUEÑO
  doc.setTextColor(20, 20, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. FUENTES DE INGRESO DEL DUENO (INGRESOS BRUTOS)', margin, y);
  y += 2;
  doc.setDrawColor(217, 160, 91);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  const incomeRows: Array<[string, string, string]> = [
    [
      '1.1 Cobro por Renta de Sillas (Booth Rental Income - 1099)',
      'Exento PA Sales Tax (0.0%)',
      formatUsd(summary.boothRentalIncomeUsd),
    ],
    [
      '1.2 Servicios Propios del Dueno (Cortes y Barba en Silla Propia)',
      'Exento PA Sales Tax (0.0%)',
      formatUsd(summary.ownerServicesIncomeUsd),
    ],
    [
      '1.3 Venta de Productos Fisicos (Tienda / Grooming sin Tax)',
      'Gravado 6.0% Lackawanna County',
      formatUsd(summary.productSalesPreTaxUsd),
    ],
    [
      'TOTAL INGRESOS BRUTOS OPERATIVOS (SIN SALES TAX)',
      'Base Bruta Schedule C',
      formatUsd(summary.totalGrossIncomePreTaxUsd),
    ],
    [
      '(-) Gastos Deducibles del Local (Alquiler, Luz, Agua, Seguros, Insumos)',
      'Deduccion Operativa',
      `-${formatUsd(summary.deductibleExpensesUsd)}`,
    ],
    [
      '(=) GANANCIA NETA IMPONIBLE DEL DUENO (NET TAXABLE PROFIT)',
      `Proyeccion Anual: ${formatUsd(summary.annualizedNetProfitProjectionUsd)}`,
      formatUsd(summary.netTaxableProfitUsd),
    ],
  ];

  doc.setFontSize(9);
  for (let i = 0; i < incomeRows.length; i++) {
    const [concept, note, val] = incomeRows[i];
    const isHighlight = i === 3 || i === 5;
    if (isHighlight) {
      doc.setFillColor(245, 241, 234);
      doc.rect(margin, y - 4, pageWidth - margin * 2, 6.5, 'F');
      doc.setFont('helvetica', 'bold');
    } else {
      doc.setFont('helvetica', 'normal');
    }
    doc.setTextColor(25, 25, 30);
    doc.text(concept, margin + 2, y);
    doc.setTextColor(100, 100, 110);
    doc.text(note, pageWidth - margin - 68, y);
    doc.setTextColor(20, 20, 25);
    doc.text(val, pageWidth - margin - 2, y, { align: 'right' });
    y += 7;
  }

  y += 4;

  // SECCIÓN 2: DESGLOSE DE OBLIGACIONES FISCALES EXCLUSIVAS DEL DUEÑO
  doc.setTextColor(20, 20, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    '2. OBLIGACIONES FISCALES EXCLUSIVAS DEL DUENO (SCRANTON + PA + IRS)',
    margin,
    y
  );
  y += 2;
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  const taxRows: Array<[string, string, string]> = [
    [
      'Municipal - EIT Scranton Total (3.40% sobre Ganancia Neta)',
      `2.4% Ciudad (${formatUsd(summary.scrantonCityEitUsd)}) + 1.0% Distrito Escolar (${formatUsd(summary.scrantonSchoolDistrictEitUsd)})`,
      formatUsd(summary.scrantonTotalEitUsd),
    ],
    [
      'Municipal - LST Scranton ($3.00/sem - $39/trim - $156/ano)',
      summary.scrantonLstApplicable
        ? 'Aplica (> $15,600/ano · Solo Dueno, 0 barberos 1099)'
        : 'Exento (< $15,600 proyeccion anual)',
      formatUsd(summary.scrantonLstUsd),
    ],
    [
      'Municipal - Payroll Preparation Tax Scranton (1.034% Berkheimer)',
      'Sobre distribucion del dueno ($0 nomina W-2)',
      formatUsd(summary.scrantonPayrollPrepTaxUsd),
    ],
    [
      'Estatal - PA Personal Income Tax (3.07% sobre Ganancia Neta)',
      'PA-40 Schedule C (Dept. of Revenue)',
      formatUsd(summary.paPersonalIncomeTaxUsd),
    ],
    [
      'Federal - IRS Self-Employment Tax (15.3% sobre el 92.35% Neto)',
      `Base 92.35%: ${formatUsd(summary.federalSelfEmploymentTaxableBaseUsd)}`,
      formatUsd(summary.federalSelfEmploymentTaxUsd),
    ],
    [
      'Estatal - PA Sales Tax Recaudado a Remitir (6.0% Productos)',
      'Condado de Lackawanna (E-TIDES / myPATH)',
      formatUsd(summary.paSalesTaxToRemitUsd),
    ],
    [
      'RESERVA TOTAL DE IMPUESTOS A SEPARAR EN EL PERIODO',
      `Tasa Efectiva s/Neto: ${summary.effectiveOwnerTaxRatePct.toFixed(2)}%`,
      formatUsd(summary.totalTaxReserveIncludingSalesTaxUsd),
    ],
  ];

  doc.setFontSize(8.8);
  for (let i = 0; i < taxRows.length; i++) {
    const [taxName, detail, amount] = taxRows[i];
    const isTotal = i === taxRows.length - 1;
    if (isTotal) {
      doc.setFillColor(217, 160, 91);
      doc.rect(margin, y - 4.2, pageWidth - margin * 2, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 15, 18);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(25, 25, 30);
    }
    doc.text(taxName, margin + 2, y);
    if (!isTotal) doc.setTextColor(95, 95, 105);
    doc.text(detail, margin + 96, y);
    if (!isTotal) doc.setTextColor(20, 20, 25);
    doc.text(amount, pageWidth - margin - 2, y, { align: 'right' });
    y += 7;
  }

  y += 5;

  // SECCIÓN 3: CONTROL DE BARBEROS INDEPENDIENTES (RENTA DE SILLAS & ANEXO 1099)
  doc.setTextColor(20, 20, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    '3. ANEXO 1099 — CONTROL DE SILLAS RENTADAS (INDEPENDENT BARBERS)',
    margin,
    y
  );
  y += 2;
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Encabezado de tabla 1099
  doc.setFillColor(30, 30, 36);
  doc.rect(margin, y - 4, pageWidth - margin * 2, 6.5, 'F');
  doc.setTextColor(244, 244, 246);
  doc.setFontSize(8);
  doc.text('SILLA / BARBERO (1099)', margin + 2, y);
  doc.text('W-9', margin + 62, y);
  doc.text('LICENCIA PA', margin + 84, y);
  doc.text('TARIFA RENTA', margin + 116, y);
  doc.text('FORMULARIO', margin + 144, y);
  doc.text('RECAUDADO', pageWidth - margin - 2, y, { align: 'right' });
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  for (const bp of barberProfiles) {
    const collected = barberCollectedMap[bp.chairId] || 0;
    doc.setTextColor(25, 25, 30);
    doc.text(
      `#0${bp.chairNumber} - ${bp.barberLegalName.slice(0, 25)}`,
      margin + 2,
      y
    );
    doc.text(bp.w9Received ? 'Recibido' : 'Pendiente', margin + 62, y);
    doc.text(
      bp.paLicenseActive ? `Activa (${bp.paBarberLicenseNumber})` : 'Revisar',
      margin + 84,
      y
    );
    doc.text(
      `$${bp.rentalRateUsd}/${bp.rentalFrequency === 'weekly' ? 'sem' : 'mes'}`,
      margin + 116,
      y
    );
    doc.text(bp.form1099Type, margin + 144, y);
    doc.setFont('helvetica', 'bold');
    doc.text(formatUsd(collected), pageWidth - margin - 2, y, {
      align: 'right',
    });
    doc.setFont('helvetica', 'normal');
    y += 6;
  }

  y += 4;
  doc.setFillColor(246, 246, 248);
  doc.setDrawColor(190, 190, 200);
  doc.rect(margin, y, pageWidth - margin * 2, 14, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 30, 35);
  doc.text(
    'NOTA DE CUMPLIMIENTO FISCAL (MODELO 1099 - SCRANTON, PA):',
    margin + 3,
    y + 5
  );
  doc.setFont('helvetica', 'normal');
  doc.text(
    'Cada barbero 1099 es responsable de declarar y pagar su propio 15.3% Federal (Self-Employment Tax), 3.07% PA Estatal,',
    margin + 3,
    y + 9.2
  );
  doc.text(
    '3.4% EIT Scranton (Berkheimer) y $156/ano LST Scranton. El dueno no retiene impuestos de nomina W-2 sobre barberos 1099.',
    margin + 3,
    y + 12.6
  );

  const safePeriod = summary.periodId.toLowerCase();
  doc.save(`Reporte_Fiscal_Scranton_PA_1099_${safePeriod}.pdf`);
}

/**
 * PDF 2 — Contrato Legal de Renta de Silla (Booth Rental Agreement - Scranton, PA)
 */
export function exportBoothRentalContractPdf(
  config: BoothRentalContractConfig
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  // Borde formal doble de documento legal
  doc.setDrawColor(40, 40, 48);
  doc.setLineWidth(0.6);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
  doc.setDrawColor(217, 160, 91);
  doc.setLineWidth(0.25);
  doc.rect(11.5, 11.5, pageWidth - 23, pageHeight - 23);

  let y = 21;

  const isBilingual = config.languageMode === 'bilingual';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(20, 20, 25);
  doc.text(
    isBilingual
      ? 'INDEPENDENT BARBER BOOTH RENTAL AGREEMENT / CONTRATO DE RENTA DE SILLA (1099)'
      : 'PENNSYLVANIA INDEPENDENT BARBER BOOTH RENTAL AGREEMENT (1099)',
    pageWidth / 2,
    y,
    { align: 'center' }
  );

  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(90, 90, 100);
  doc.text(
    'COMMONWEALTH OF PENNSYLVANIA · CITY OF SCRANTON · LACKAWANNA COUNTY',
    pageWidth / 2,
    y,
    { align: 'center' }
  );

  y += 4;
  doc.setDrawColor(217, 160, 91);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Caja de Partes y Condiciones Principales
  doc.setFillColor(247, 246, 242);
  doc.setDrawColor(210, 205, 195);
  doc.rect(margin, y, contentWidth, 34, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(25, 25, 30);

  const freqText =
    config.paymentFrequency === 'weekly'
      ? isBilingual
        ? `Weekly ($${config.rentAmountUsd} USD every Friday) / Semanal ($${config.rentAmountUsd} USD cada viernes)`
        : `Weekly ($${config.rentAmountUsd} USD due every Friday)`
      : isBilingual
      ? `Monthly ($${config.rentAmountUsd} USD per month) / Mensual ($${config.rentAmountUsd} USD al mes)`
      : `Monthly ($${config.rentAmountUsd} USD due on the 1st of each month)`;

  doc.text(
    `LANDLORD / ARRENDADOR (BARBERSHOP): ${config.shopLegalName} (Owner: ${config.ownerLegalName})`,
    margin + 3,
    y + 6
  );
  doc.text(
    `PREMISES ADDRESS / DIRECCION EN SCRANTON: ${config.shopAddressScranton}`,
    margin + 3,
    y + 11.5
  );
  doc.text(
    `TENANT / BARBERO INDEPENDIENTE (1099): ${config.barberLegalName}   |   PA Barber License #: ${config.paBarberLicenseNumber}`,
    margin + 3,
    y + 17
  );
  doc.text(
    `ASSIGNED STATION / SILLA ASIGNADA: Station / Silla #0${config.chairNumber}   |   RENT / RENTA: ${freqText}`,
    margin + 3,
    y + 22.5
  );
  doc.text(
    `EFFECTIVE DATE / INICIO: ${config.startDate}   |   TERM / DURACION: ${config.durationMonths} Months   |   SECURITY DEPOSIT: $${config.securityDepositUsd} USD`,
    margin + 3,
    y + 28
  );

  y += 40;

  const clauses: Array<{ title: string; body: string }> = isBilingual
    ? [
        {
          title:
            '1. INDEPENDENT CONTRACTOR RELATIONSHIP (1099) / RELACION DE CONTRATISTA INDEPENDIENTE:',
          body: `Both parties expressly agree that Tenant (${config.barberLegalName}) is an Independent Contractor (1099) renting Chair #0${config.chairNumber} and is NOT an employee (W-2) of ${config.shopLegalName}. The Barber sets their own work schedule, establishes their own service prices with clients, and retains 100% of all service revenue and tips collected from their clients. / Ambas partes acuerdan que el Barbero opera como contratista independiente (1099), fija sus propios horarios y precios, y conserva el 100% de los ingresos de sus cortes.`,
        },
        {
          title:
            '2. BOOTH RENTAL FEE & PAYMENT TERMS / TARIFA DE RENTA DE SILLA Y PAGOS:',
          body: `Tenant agrees to pay Landlord a booth rental fee of $${config.rentAmountUsd.toFixed(2)} USD (${config.paymentFrequency === 'weekly' ? 'Weekly on Fridays / Semanal cada viernes' : 'Monthly / Mensual'}), plus a refundable security deposit of $${config.securityDepositUsd.toFixed(2)} USD. Under Pennsylvania tax law, booth rental of real property space is exempt from PA 6% Sales Tax. / El Arrendatario pagara puntualmente la tarifa acordada por el uso de la estacion #0${config.chairNumber}.`,
        },
        {
          title:
            '3. TAX OBLIGATIONS & FORM W-9 (SCRANTON, PA & IRS) / OBLIGACIONES FISCALES Y W-9:',
          body: `Prior to occupying Chair #0${config.chairNumber}, Tenant must provide a signed IRS Form W-9. Tenant acknowledges sole and exclusive responsibility for reporting and paying their own Federal Self-Employment Tax (15.3%), Pennsylvania Personal Income Tax (3.07%), City of Scranton & Scranton School District Earned Income Tax (EIT 3.4% via Berkheimer), and Scranton Local Services Tax (LST $156/year). / El Barbero entrega su Formulario W-9 firmado y asume total responsabilidad por sus propios impuestos Federales, de Pensilvania y Municipales de Scranton.`,
        },
        {
          title:
            '4. PA STATE BARBER LICENSE & SANITATION / LICENCIA ESTATAL PA E HIGIENE:',
          body: `Tenant certifies holding active license #${config.paBarberLicenseNumber} issued by the Pennsylvania State Board of Barber Examiners (49 Pa. Code Chapter 3). Tenant must display their license at Chair #0${config.chairNumber}, use EPA-registered hospital-grade disinfectant (Barbicide), and keep their station clean at all times. / El Barbero mantendra visible y vigente su licencia estatal de Pensilvania y cumplira las normas sanitarias y de esterilizacion del PA State Board.`,
        },
        {
          title:
            '5. TOOLS, EQUIPMENT & LIABILITY INSURANCE / HERRAMIENTAS, EQUIPO Y SEGURO:',
          body: `Landlord provides Chair #0${config.chairNumber}, mirror, lighting, utilities (electricity, water, HVAC), and shared shampoo bowl access. Tenant supplies their own clippers, trimmers, shears, straight razors, and personal tools, and agrees to maintain professional liability coverage and indemnify Landlord against claims arising from Tenant's services. / El Barbero aporta sus propias maquinas, tijeras y navajas; la barberia provee la silla, espejo y servicios basicos.`,
        },
      ]
    : [
        {
          title: '1. INDEPENDENT CONTRACTOR STATUS (NON-EMPLOYEE 1099):',
          body: `Landlord (${config.shopLegalName}) hereby leases Barber Station #0${config.chairNumber} located at ${config.shopAddressScranton} to Tenant (${config.barberLegalName}). The parties intend that an Independent Contractor relationship is created. Tenant is not an employee (W-2), sets their own hours and prices, and retains 100% of client service proceeds.`,
        },
        {
          title: '2. RENTAL CONSIDERATION & SECURITY DEPOSIT:',
          body: `Tenant shall pay Landlord $${config.rentAmountUsd.toFixed(2)} USD on a ${config.paymentFrequency} basis (${config.paymentDueDayLabel}), together with a security deposit of $${config.securityDepositUsd.toFixed(2)} USD. The term of this Lease starts on ${config.startDate} for ${config.durationMonths} months.`,
        },
        {
          title:
            '3. TAX COMPLIANCE & FORM W-9 (IRS, PA DEPT. OF REVENUE & BERKHEIMER SCRANTON):',
          body: `Tenant shall furnish a completed IRS Form W-9 upon execution. Tenant is solely responsible for all Federal Self-Employment Taxes (15.3%), Pennsylvania Personal Income Taxes (3.07%), Scranton Earned Income Tax (3.4% combined City & School District via Berkheimer), and Scranton Local Services Tax ($156/year). Landlord will not withhold taxes from Tenant.`,
        },
        {
          title:
            '4. PENNSYLVANIA STATE BOARD OF BARBER EXAMINERS COMPLIANCE:',
          body: `Tenant warrants that PA Barber License #${config.paBarberLicenseNumber} is active and in good standing under 49 Pa. Code Chapter 3. Tenant shall display said license at Station #0${config.chairNumber} and strictly adhere to all Commonwealth of Pennsylvania sterilization and sanitation regulations.`,
        },
        {
          title: '5. EQUIPMENT, TOOLS & INDEMNIFICATION:',
          body: `Landlord furnishes Station #0${config.chairNumber}, mirror, electricity, water, heating/AC, and common wash areas. Tenant furnishes all hand tools, clippers, shears, and razors, maintains independent professional liability insurance, and holds Landlord harmless from any liability arising out of Tenant's barbering services.`,
        },
      ];

  for (const clause of clauses) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(20, 20, 25);
    doc.text(clause.title, margin, y);
    y += 4.2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.1);
    doc.setTextColor(45, 45, 55);
    const wrapped = doc.splitTextToSize(clause.body, contentWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 3.8 + 3.2;
  }

  // Bloque Formal de Firmas
  y = Math.max(y + 4, pageHeight - 42);

  doc.setDrawColor(180, 180, 190);
  doc.setLineWidth(0.3);
  doc.line(margin, y, margin + 78, y);
  doc.line(pageWidth - margin - 78, y, pageWidth - margin, y);

  y += 4.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(20, 20, 25);
  doc.text('LANDLORD / ARRENDADOR (OWNER)', margin, y);
  doc.text(
    'TENANT / BARBERO INDEPENDIENTE (1099)',
    pageWidth - margin - 78,
    y
  );

  y += 4.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 70);
  doc.text(`${config.ownerLegalName} — ${config.shopLegalName}`, margin, y);
  doc.text(
    `${config.barberLegalName} — PA Lic. #${config.paBarberLicenseNumber}`,
    pageWidth - margin - 78,
    y
  );

  y += 5;
  doc.text('Fecha / Date: ________________________', margin, y);
  doc.text(
    'Fecha / Date: ________________________',
    pageWidth - margin - 78,
    y
  );

  const safeBarberSlug = config.barberLegalName
    .replace(/[^a-zA-Z0-9]/g, '_')
    .slice(0, 24);
  doc.save(
    `Booth_Rental_Agreement_Scranton_Chair0${config.chairNumber}_${safeBarberSlug}.pdf`
  );
}

