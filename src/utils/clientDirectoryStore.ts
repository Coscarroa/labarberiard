/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Utilidades y catálogo centralizado de Clientes (Base de Datos en localStorage)
 * compartidos entre Mi Ficha (OTP WhatsApp), Panel de Barberos y Clientes CRUD (Admin).
 */

import {
  BarberDirectTipConfig1099,
  ClientTechnicalHairSpec,
  ClientVipLevel,
  STORAGE_KEYS_1099,
  WalkInQueueEntry,
} from '../types/operations1099';

export const WALK_IN_QUEUE_SYNC_EVENT = 'rd-walkin-queue-updated';

export const FADE_OPTIONS = [
  'Mid Skin Fade (Degradado Medio a Piel)',
  'Low Taper Fade (Taper Bajo en Patillas y Nuca)',
  'High Razor Fade (Degradado Alto con Navaja)',
  'Burst Fade / Mullet Moderno',
  'Drop Fade Anatómico (Caída tras la oreja)',
  'Clásico a Tijera (Sin piel expuesta)',
];

export const GUARD_OPTIONS = [
  'Guía #0.5 abierta a #1.5 con cuchareo (C-Stroke)',
  'Shaver #000 en base subiendo a guía #2 lateral',
  'Guía #1 en laterales manteniendo volumen oscuro',
  'Guía #1.5 a #3 desvanecido ejecutivo',
  'Solo Tijera y Peine (Scissor Over Comb)',
];

export const TOP_WORK_OPTIONS = [
  'Tijera + Texturizado Crop (4 cm · Acabado Mate)',
  'Pompadour Moderno (6 cm arriba · Pomada Brillo Medio)',
  'Mullet Moderno con Textura a Navaja',
  'Buzz Cut Guía #2 uniforme contra el grano',
  'Rizos / Afro Esponja con Definición Natural',
];

export const LINEUP_BEARD_OPTIONS = [
  'Cerquillo Natural a Navaja + Barba Ducktail #2',
  'Cerquillo Marcado + Barba Desvanecida a Navaja',
  'Cerquillo Limpio + Candado Perfilado',
  'Afeitado Completo con Toalla Caliente & Vapor',
  'Solo Cerquillo Frontal (Sin Barba)',
];

export const COUNTRY_CODES = [
  { code: '1', label: '🇺🇸 +1 (EE.UU. / PA)' },
  { code: '1809', label: '🇩🇴 +1-809 (RD)' },
  { code: '1829', label: '🇩🇴 +1-829 (RD)' },
  { code: '1849', label: '🇩🇴 +1-849 (RD)' },
  { code: '52', label: '🇲🇽 +52 (MX)' },
  { code: '57', label: '🇨🇴 +57 (CO)' },
  { code: '34', label: '🇪🇸 +34 (ES)' },
];

export const REWARD_CATALOG = [
  {
    id: 'rew-300',
    pointsCost: 300,
    title: 'Perfilado de Cejas o Cerquillo Gratis',
    description: 'Terminación quirúrgica a navaja con loción fría sin alcohol.',
    badge: '300 PTS',
  },
  {
    id: 'rew-500',
    pointsCost: 500,
    title: 'Mascarilla Negra / Toalla Caliente VIP',
    description: 'Tratamiento facial purificante con vapor aromático de eucalipto.',
    badge: '500 PTS',
  },
  {
    id: 'rew-1000',
    pointsCost: 1000,
    title: 'Corte Clásico Gratis (Cortesía VIP)',
    description: 'Un corte completo de autor en la silla de tu barbero favorito.',
    badge: '1,000 PTS',
  },
] as const;

export function normalizePhoneDigits(rawPhone: string, countryCode = ''): string {
  const cleanDigits = rawPhone.replace(/[^\d]/g, '');
  const cleanPrefix = countryCode.replace(/[^\d]/g, '');
  if (!cleanDigits) return '';
  if (cleanPrefix && !cleanDigits.startsWith(cleanPrefix)) {
    return `${cleanPrefix}${cleanDigits}`;
  }
  return cleanDigits;
}

export function phonesMatch(storedNormalized: string, inputNormalized: string): boolean {
  if (!storedNormalized || !inputNormalized) return false;
  if (storedNormalized === inputNormalized) return true;
  // Permite coincidencia por últimos 10 dígitos cuando el prefijo +1 se omite o incluye
  const aLast10 = storedNormalized.slice(-10);
  const bLast10 = inputNormalized.slice(-10);
  return aLast10.length === 10 && aLast10 === bLast10;
}

export function getClientVipLevel(points: number): {
  name: ClientVipLevel;
  discountLabel: string;
  discountRate: number;
} {
  if (points >= 1000) {
    return { name: 'Oro', discountLabel: '15% desc. VIP', discountRate: 0.15 };
  }
  if (points >= 500) {
    return { name: 'Plata', discountLabel: '10% desc. VIP', discountRate: 0.1 };
  }
  return { name: 'Bronce', discountLabel: '5% desc. VIP', discountRate: 0.05 };
}

export function generateSecureSixDigitOtp(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('data:image/')
  );
}

export const INITIAL_CLIENTS_DIRECTORY: ClientTechnicalHairSpec[] = [
  {
    id: 'spec-1',
    clientName: 'Mateo Ventura',
    clientPhone: '+1 (570) 555-0164',
    normalizedPhone: '15705550164',
    vipCode: 'VIP-PATRON-7504',
    pointsBalance: 750,
    fadeType: 'Mid Skin Fade (Degradado Medio a Piel)',
    sideGuardNumber: 'Guía #0.5 abierta a #1.5 con cuchareo (C-Stroke)',
    topWorkStyle: 'Tijera + Texturizado Crop (4 cm · Acabado Mate)',
    lineupAndBeardStyle: 'Cerquillo Natural a Navaja + Barba Ducktail #2',
    specialNotes:
      'Remolino en coronilla derecha (no rebajar de más). Piel sensible en cuello: aplicar loción fría sin alcohol.',
    referencePhotoUrl:
      'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=700&q=85',
    referenceStyleName: 'Mid Skin Fade + Crop Texturizado',
    preferredBarberChairId: 'chair-1',
    lastUpdatedDate: '2026-11-28',
    lastUpdatedBy: 'Kelvin "El Cirujano" Rosario',
    haircutHistory: [
      {
        id: 'hc-101',
        date: '2026-11-22',
        serviceName: 'Corte + Barba Imperial (Toalla Caliente)',
        barberName: 'Kelvin "El Cirujano" Rosario',
        priceUsd: 40,
        tryOnPhotoUrl:
          'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=500&q=80',
        notes: 'Aplicado Try-On IA: Mid Skin Fade + Crop',
      },
      {
        id: 'hc-102',
        date: '2026-11-08',
        serviceName: 'Degradado Dominicano (Skin Fade)',
        barberName: 'Kelvin "El Cirujano" Rosario',
        priceUsd: 30,
        notes: 'Guía #0.5 lateral y texturizado a tijera',
      },
      {
        id: 'hc-103',
        date: '2026-10-25',
        serviceName: 'Corte + Barba Imperial (Toalla Caliente)',
        barberName: 'Starlin "La Mano" Almonte',
        priceUsd: 40,
        notes: 'Vapor de eucalipto + aceite de argán',
      },
    ],
    redeemedCoupons: [],
  },
  {
    id: 'spec-2',
    clientName: 'Anthony "Tony" Peralta',
    clientPhone: '+1 (570) 555-0173',
    normalizedPhone: '15705550173',
    vipCode: 'VIP-PATRON-8821',
    pointsBalance: 1120,
    fadeType: 'High Razor Fade (Degradado Alto con Navaja)',
    sideGuardNumber: 'Shaver #000 en base subiendo a guía #2 lateral',
    topWorkStyle: 'Pompadour Moderno (6 cm arriba · Pomada Brillo Medio)',
    lineupAndBeardStyle: 'Cerquillo Marcado + Barba Desvanecida a Navaja',
    specialNotes:
      'Cicatriz pequeña en ceja izquierda. Prefiere toalla caliente con eucalipto antes de pasar la navaja.',
    referencePhotoUrl:
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=700&q=85',
    referenceStyleName: 'High Razor Fade + Pompadour',
    preferredBarberChairId: 'chair-1',
    lastUpdatedDate: '2026-11-26',
    lastUpdatedBy: 'Kelvin "El Cirujano" Rosario',
    haircutHistory: [
      {
        id: 'hc-201',
        date: '2026-11-20',
        serviceName: 'Corte + Barba Imperial (Toalla Caliente)',
        barberName: 'Kelvin "El Cirujano" Rosario',
        priceUsd: 40,
        tryOnPhotoUrl:
          'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=500&q=80',
        notes: 'Pompadour clásico con volumen superior',
      },
    ],
    redeemedCoupons: [],
  },
  {
    id: 'spec-3',
    clientName: 'Jayson Méndez',
    clientPhone: '+1 (570) 555-0192',
    normalizedPhone: '15705550192',
    vipCode: 'VIP-PATRON-5190',
    pointsBalance: 420,
    fadeType: 'Low Taper Fade (Taper Bajo en Patillas y Nuca)',
    sideGuardNumber: 'Guía #1 en laterales manteniendo volumen oscuro',
    topWorkStyle: 'Mullet Moderno con Textura a Navaja',
    lineupAndBeardStyle: 'Cerquillo Limpio + Candado Perfilado',
    specialNotes:
      'Conservar largo en la nuca (Mullet). Aplicar polvo texturizador Caballero Lab al finalizar.',
    referencePhotoUrl:
      'https://images.unsplash.com/photo-1517832606697-736bc78b37c3?auto=format&fit=crop&w=700&q=85',
    referenceStyleName: 'Low Taper + Mullet Moderno',
    preferredBarberChairId: 'chair-2',
    lastUpdatedDate: '2026-11-29',
    lastUpdatedBy: 'Starlin "La Mano" Almonte',
    haircutHistory: [
      {
        id: 'hc-301',
        date: '2026-11-18',
        serviceName: 'Degradado Dominicano (Skin Fade)',
        barberName: 'Starlin "La Mano" Almonte',
        priceUsd: 30,
        tryOnPhotoUrl:
          'https://images.unsplash.com/photo-1517832606697-736bc78b37c3?auto=format&fit=crop&w=500&q=80',
        notes: 'Mullet moderno con textura',
      },
    ],
    redeemedCoupons: [],
  },
  {
    id: 'spec-4',
    clientName: 'Carlos Rodríguez',
    clientPhone: '+1 (570) 555-0148',
    normalizedPhone: '15705550148',
    vipCode: 'VIP-PATRON-3412',
    pointsBalance: 640,
    fadeType: 'Clásico a Tijera (Sin piel expuesta)',
    sideGuardNumber: 'Shaver #0 en patillas a #1.5 arriba uniforme',
    topWorkStyle: 'Buzz Cut Guía #2 uniforme contra el grano',
    lineupAndBeardStyle: 'Cerquillo Marcado + Barba Desvanecida a Navaja',
    specialNotes:
      'Verifica simetría frontal con espejo doble. Prefiere aceite de argán en barba.',
    referencePhotoUrl:
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=700&q=85',
    referenceStyleName: 'Buzz Cut + Skin Fade',
    preferredBarberChairId: 'chair-4',
    lastUpdatedDate: '2026-11-25',
    lastUpdatedBy: 'Yandel "El Fino" Santana',
    haircutHistory: [
      {
        id: 'hc-401',
        date: '2026-11-15',
        serviceName: 'Cerquillo + Perfilado de Barba Express',
        barberName: 'Yandel "El Fino" Santana',
        priceUsd: 22,
        notes: 'Barba cuadrada y cerquillo limpio',
      },
    ],
    redeemedCoupons: [],
  },
];

export const INITIAL_BARBER_TIPS_1099: BarberDirectTipConfig1099[] = [
  {
    chairId: 'chair-1',
    chairNumber: 1,
    barberName: 'Kelvin "El Cirujano" Rosario',
    nickname: 'El Cirujano',
    cashAppTag: '$KelvinCirujano1099',
    venmoHandle: '@Kelvin-Rosario-Barber',
    zelleContact: 'kelvin.cirujano.pa@gmail.com · (570) 555-0111',
  },
  {
    chairId: 'chair-2',
    chairNumber: 2,
    barberName: 'Starlin "La Mano" Almonte',
    nickname: 'La Mano',
    cashAppTag: '$StarlinLaManoPA',
    venmoHandle: '@Starlin-Almonte-Cuts',
    zelleContact: 'starlin.cuts.scranton@gmail.com · (570) 555-0122',
  },
  {
    chairId: 'chair-3',
    chairNumber: 3,
    barberName: 'Wander "Navaja de Oro" Díaz',
    nickname: 'Navaja de Oro',
    cashAppTag: '$WanderNavajaOro',
    venmoHandle: '@Wander-Diaz-Barber',
    zelleContact: 'wander.navaja1099@gmail.com · (570) 555-0133',
  },
  {
    chairId: 'chair-4',
    chairNumber: 4,
    barberName: 'Yandel "El Fino" Santana',
    nickname: 'El Fino',
    cashAppTag: '$YandelElFino570',
    venmoHandle: '@Yandel-Santana-PA',
    zelleContact: 'yandel.fino.barber@gmail.com · (570) 555-0144',
  },
  {
    chairId: 'chair-5',
    chairNumber: 5,
    barberName: 'Joan "El Patrón" Guzmán',
    nickname: 'El Patrón',
    cashAppTag: '$JoanElPatron570',
    venmoHandle: '@Joan-Guzman-Patron',
    zelleContact: 'joan.patron.scranton@gmail.com · (570) 555-0155',
  },
];

export function loadClientsDirectory(): ClientTechnicalHairSpec[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS_1099.HAIR_SPECS_DIRECTORY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((c: Partial<ClientTechnicalHairSpec>, idx: number) => ({
          id: c.id || `spec-${idx + 1}`,
          clientName: c.clientName || 'Cliente Registrado',
          clientPhone: c.clientPhone || '',
          normalizedPhone:
            c.normalizedPhone || normalizePhoneDigits(c.clientPhone || ''),
          vipCode: c.vipCode || `VIP-PATRON-${1000 + idx}`,
          pointsBalance:
            typeof c.pointsBalance === 'number' ? c.pointsBalance : 100,
          fadeType: c.fadeType || FADE_OPTIONS[0],
          sideGuardNumber: c.sideGuardNumber || GUARD_OPTIONS[0],
          topWorkStyle: c.topWorkStyle || TOP_WORK_OPTIONS[0],
          lineupAndBeardStyle: c.lineupAndBeardStyle || LINEUP_BEARD_OPTIONS[0],
          specialNotes: c.specialNotes || '',
          referencePhotoUrl:
            c.referencePhotoUrl ||
            'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=700&q=85',
          referenceStyleName: c.referenceStyleName || 'Corte de Autor',
          preferredBarberChairId: c.preferredBarberChairId || 'chair-1',
          lastUpdatedDate:
            c.lastUpdatedDate || new Date().toISOString().slice(0, 10),
          lastUpdatedBy: c.lastUpdatedBy || 'Sistema',
          haircutHistory: Array.isArray(c.haircutHistory)
            ? c.haircutHistory
            : [],
          redeemedCoupons: Array.isArray(c.redeemedCoupons)
            ? c.redeemedCoupons
            : [],
        }));
      }
    }
  } catch {}
  return INITIAL_CLIENTS_DIRECTORY;
}

export function saveClientsDirectory(clients: ClientTechnicalHairSpec[]): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS_1099.HAIR_SPECS_DIRECTORY,
      JSON.stringify(clients)
    );
    window.dispatchEvent(new Event('barber-clients-directory-updated'));
  } catch {}
}

/**
 * Genera un payload estándar compacto para el Código QR de Lealtad VIP
 * que escanea de forma instantánea con la cámara de móviles, tablets y laptops.
 */
export function buildClientLoyaltyQrPayload(vipCode: string): string {
  const clean = vipCode.trim().toUpperCase();
  return `LBRD-VIP:${clean}`;
}

/**
 * Resuelve un cliente registrado a partir de cualquier lectura de QR de lealtad:
 * - Formato estándar `LBRD-VIP:VIP-PATRON-8824` o `BARBERIA:VIP:...`
 * - Código VIP directo (`VIP-PATRON-8824`, `PATRON-8824`, etc.)
 * - ID de cliente (`spec-1`)
 * - JSON serializado `{ vipCode, id, phone }`
 * - Teléfono o enlace `tel:` / `wa.me/`
 */
export function parseClientFromQrPayload(
  rawPayload: string,
  clients: ClientTechnicalHairSpec[]
): ClientTechnicalHairSpec | null {
  const trimmed = rawPayload.trim();
  if (!trimmed || trimmed.length > 512) return null;

  const candidates: string[] = [trimmed];

  // Soportar JSON embebido
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      for (const key of ['vipCode', 'code', 'id', 'clientId', 'phone']) {
        if (typeof parsed[key] === 'string' && parsed[key].trim()) {
          candidates.push(parsed[key].trim());
        }
      }
    } catch {
      // Ignorar JSON inválido y continuar con texto plano
    }
  }

  // Soportar prefijos LBRD-VIP:, BARBERIA:VIP:, VIP:
  const prefixMatch = trimmed.match(/^(?:LBRD-VIP:|BARBERIA:VIP:|VIP:)(.+)$/i);
  if (prefixMatch?.[1]) {
    const body = prefixMatch[1].trim();
    candidates.push(body);
    if (body.includes('|')) {
      body.split('|').forEach((part) => {
        if (part.trim()) candidates.push(part.trim());
      });
    }
  }

  // Soportar URLs con parámetro ?vip= o ?code=
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      for (const param of ['vip', 'vipCode', 'code', 'clientId', 'phone']) {
        const val = url.searchParams.get(param);
        if (val?.trim()) candidates.push(val.trim());
      }
    }
  } catch {
    // No es URL válida
  }

  for (const candidate of candidates) {
    const upper = candidate.toUpperCase();
    // 1. Coincidencia exacta por vipCode o sufijo único
    const byVip = clients.find(
      (c) =>
        c.vipCode.toUpperCase() === upper ||
        c.vipCode.toUpperCase().endsWith(upper)
    );
    if (byVip) return byVip;

    // 2. Coincidencia exacta por ID de cliente
    const byId = clients.find((c) => c.id.toUpperCase() === upper);
    if (byId) return byId;

    // 3. Coincidencia por teléfono normalizado (mínimo 7 dígitos)
    const digits = candidate.replace(/[^\d]/g, '');
    if (digits.length >= 7) {
      const byPhone = clients.find(
        (c) =>
          phonesMatch(c.normalizedPhone, digits) ||
          phonesMatch(c.clientPhone, digits)
      );
      if (byPhone) return byPhone;
    }
  }

  return null;
}

export interface QuickCheckInResult {
  status: 'checked_in' | 'already_in_queue';
  entry: WalkInQueueEntry;
}

/**
 * Registra (Check-In) a un cliente escaneado por QR directamente en la Fila Walk-In
 * en localStorage y notifica en vivo al módulo de Fila Virtual y Pantalla TV.
 */
export function checkInClientToWalkInQueue(params: {
  client: ClientTechnicalHairSpec;
  chairId: string;
  barberName: string;
  serviceId: string;
  serviceName: string;
  serviceDurationMinutes: number;
  servicePriceUsd: number;
}): QuickCheckInResult {
  let queue: WalkInQueueEntry[] = [];
  try {
    const saved = localStorage.getItem(STORAGE_KEYS_1099.WALK_IN_QUEUE);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) queue = parsed;
    }
  } catch {}

  const existingActive = queue.find(
    (entry) =>
      entry.status !== 'atendido' &&
      (entry.clientName.trim().toLowerCase() ===
        params.client.clientName.trim().toLowerCase() ||
        phonesMatch(entry.clientPhone, params.client.normalizedPhone))
  );

  if (existingActive) {
    return { status: 'already_in_queue', entry: existingActive };
  }

  const now = new Date();
  const nextNumber =
    queue.reduce((maxNum, item) => {
      const match = item.ticketCode.match(/(\d+)$/);
      const num = match ? Number(match[1]) : 0;
      return num > maxNum ? num : maxNum;
    }, 10) + 1;

  const ticketCode = `QR-${String(nextNumber).padStart(2, '0')}`;
  const technicalNote = [
    params.client.fadeType,
    params.client.sideGuardNumber,
    params.client.specialNotes,
  ]
    .filter(Boolean)
    .join(' · ')
    .slice(0, 140);

  const newEntry: WalkInQueueEntry = {
    id: `wq-qr-${Date.now()}`,
    ticketCode,
    clientName: params.client.clientName,
    clientPhone: params.client.clientPhone,
    preferredChairId: params.chairId,
    assignedChairId: params.chairId,
    barberName: params.barberName,
    serviceId: params.serviceId,
    serviceName: params.serviceName,
    serviceDurationMinutes: params.serviceDurationMinutes,
    servicePriceUsd: params.servicePriceUsd,
    joinedAtIso: now.toISOString(),
    joinedAtTimeLabel: now.toLocaleTimeString('es-DO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    status: 'en_fila',
    technicalSpecNote: technicalNote || undefined,
  };

  const updatedQueue = [...queue, newEntry];
  try {
    localStorage.setItem(
      STORAGE_KEYS_1099.WALK_IN_QUEUE,
      JSON.stringify(updatedQueue)
    );
    window.dispatchEvent(new Event(WALK_IN_QUEUE_SYNC_EVENT));
  } catch {}

  return { status: 'checked_in', entry: newEntry };
}
