/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Entregable 2: ClientHairProfile.tsx
 * Integra de forma cohesiva:
 * - Módulo 2: Perfil Capilar del Cliente ("Mi Ficha Técnica de Corte") para Cliente y Barbero
 * - Módulo 3: Sistema de Puntos de Fidelidad (Bronce, Plata, Oro) + Tarjeta Digital QR + Escáner Staff
 * - Módulo 4: Propinas Digitales Directas al Barbero (100% Independiente 1099: CashApp, Venmo, Zelle)
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Scissors,
  Crown,
  QrCode,
  DollarSign,
  CheckCircle2,
  Sparkles,
  User,
  Edit3,
  Save,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Gift,
  Camera,
  ScanLine,
} from 'lucide-react';
import {
  BarberDirectTipConfig1099,
  ClientTechnicalHairSpec,
  STORAGE_KEYS_1099,
} from '../types/operations1099';

export interface HairProfileChairRef {
  id: string;
  number: number;
  barberName: string;
  nickname: string;
  specialty: string;
}

export interface ClientHairProfileProps {
  chairs: HairProfileChairRef[];
  loyaltyPoints: number;
  vipTierName: 'Bronce' | 'Plata' | 'Oro';
  vipDiscountLabel: string;
  lastTryOnBooking?: {
    imageUrl: string;
    styleName: string;
  } | null;
  selectedClientNameFromBarber?: string | null;
  isStaffAuthenticated: boolean;
  staffRole?: 'admin' | 'barber';
  assignedChairId?: string;
  onAdjustLoyaltyPoints: (
    pointsDelta: number,
    description: string,
    orderCode: string
  ) => void;
  initialSubSection?: 'ficha' | 'fidelidad' | 'propinas';
}

const INITIAL_CLIENT_HAIR_SPECS: ClientTechnicalHairSpec[] = [
  {
    id: 'spec-1',
    clientName: 'Mateo Ventura (Mi Perfil)',
    clientPhone: '+1 (570) 555-0164',
    vipCode: 'VIP-PATRON-7504',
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
  },
  {
    id: 'spec-2',
    clientName: 'Anthony "Tony" Peralta',
    clientPhone: '+1 (570) 555-0173',
    vipCode: 'VIP-PATRON-8821',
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
  },
  {
    id: 'spec-3',
    clientName: 'Jayson Méndez',
    clientPhone: '+1 (570) 555-0192',
    vipCode: 'VIP-PATRON-5190',
    fadeType: 'Low Taper Fade (Taper Bajo en Patillas y Nuca)',
    sideGuardNumber: 'Guía #1 en laterales manteniendo volumen oscuro',
    topWorkStyle: 'Mullet Moderno con Textura a Navaja y Tijera Entresacadora',
    lineupAndBeardStyle: 'Cerquillo Limpio + Candado Perfilado',
    specialNotes:
      'Conservar largo en la nuca (Mullet). Aplicar polvo texturizador Caballero Lab al finalizar.',
    referencePhotoUrl:
      'https://images.unsplash.com/photo-1517832606697-736bc78b37c3?auto=format&fit=crop&w=700&q=85',
    referenceStyleName: 'Low Taper + Mullet Moderno',
    preferredBarberChairId: 'chair-2',
    lastUpdatedDate: '2026-11-29',
    lastUpdatedBy: 'Starlin "La Mano" Almonte',
  },
  {
    id: 'spec-4',
    clientName: 'Carlos Rodríguez',
    clientPhone: '+1 (570) 555-0148',
    vipCode: 'VIP-PATRON-3412',
    fadeType: 'Buzz Cut Imperial + High Skin Taper',
    sideGuardNumber: 'Shaver #0 en patillas a #1.5 arriba uniforme',
    topWorkStyle: 'Máquina Guía #2 uniforme contra dirección del grano',
    lineupAndBeardStyle: 'Cerquillo Quirúrgico + Barba Completa Cuadrada',
    specialNotes:
      'Verifica simetría frontal con espejo doble. Prefiere aceite de argán en barba.',
    referencePhotoUrl:
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=700&q=85',
    referenceStyleName: 'Buzz Cut + Skin Fade',
    preferredBarberChairId: 'chair-4',
    lastUpdatedDate: '2026-11-25',
    lastUpdatedBy: 'Yandel "El Fino" Santana',
  },
];

const INITIAL_BARBER_TIPS_1099: BarberDirectTipConfig1099[] = [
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

const FADE_OPTIONS = [
  'Mid Skin Fade (Degradado Medio a Piel)',
  'Low Taper Fade (Taper Bajo en Patillas y Nuca)',
  'High Razor Fade (Degradado Alto con Navaja)',
  'Burst Fade / Mullet Moderno',
  'Drop Fade Anatómico (Caída tras la oreja)',
  'Clásico a Tijera (Sin piel expuesta)',
];

const GUARD_OPTIONS = [
  'Guía #0.5 abierta a #1.5 con cuchareo (C-Stroke)',
  'Shaver #000 en base subiendo a guía #2 lateral',
  'Guía #1 en laterales manteniendo volumen oscuro',
  'Guía #1.5 a #3 desvanecido ejecutivo',
  'Solo Tijera y Peine (Scissor Over Comb)',
];

const TOP_WORK_OPTIONS = [
  'Tijera + Texturizado Crop (4 cm · Acabado Mate)',
  'Pompadour Moderno (6 cm arriba · Pomada Brillo Medio)',
  'Mullet Moderno con Textura a Navaja',
  'Buzz Cut Guía #2 uniforme contra el grano',
  'Rizos / Afro Esponja con Definición Natural',
];

const LINEUP_BEARD_OPTIONS = [
  'Cerquillo Natural a Navaja + Barba Ducktail #2',
  'Cerquillo Marcado + Barba Desvanecida a Navaja',
  'Cerquillo Limpio + Candado Perfilado',
  'Afeitado Completo con Toalla Caliente & Vapor',
  'Solo Cerquillo Frontal (Sin Barba)',
];

/**
 * Generador SVG de Código QR Personal para Tarjeta de Fidelidad y Cobro Directo 1099
 */
const PersonalQrSvg: React.FC<{ code: string; size?: number }> = ({
  code,
  size = 116,
}) => {
  const matrix = useMemo(() => {
    const n = 21;
    const grid: boolean[][] = Array.from({ length: n }, () =>
      Array(n).fill(false)
    );
    const addFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const edge = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = edge || center;
        }
      }
    };
    addFinder(0, 0);
    addFinder(0, n - 7);
    addFinder(n - 7, 0);

    let seed = 5381;
    for (let i = 0; i < code.length; i++) {
      seed = (seed * 33) ^ code.charCodeAt(i);
    }

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (
          (r < 8 && c < 8) ||
          (r < 8 && c >= n - 8) ||
          (r >= n - 8 && c < 8)
        ) {
          continue;
        }
        grid[r][c] = ((r * 19 + c * 29 + Math.abs(seed)) % 5) < 2;
      }
    }
    return grid;
  }, [code]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 21 21"
      className="rounded-2xl bg-white p-2.5 shadow-xl shrink-0"
      role="img"
      aria-label={`Código QR ${code}`}
    >
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={1}
              height={1}
              fill="#0B0B0D"
            />
          ) : null
        )
      )}
    </svg>
  );
};

export const ClientHairProfile: React.FC<ClientHairProfileProps> = ({
  chairs,
  loyaltyPoints,
  vipTierName,
  vipDiscountLabel,
  lastTryOnBooking,
  selectedClientNameFromBarber,
  isStaffAuthenticated,
  staffRole,
  assignedChairId,
  onAdjustLoyaltyPoints,
  initialSubSection,
}) => {
  const [specsDirectory, setSpecsDirectory] = useState<
    ClientTechnicalHairSpec[]
  >(() => {
    try {
      const saved = localStorage.getItem(
        STORAGE_KEYS_1099.HAIR_SPECS_DIRECTORY
      );
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_CLIENT_HAIR_SPECS;
  });

  const [activeSpecId, setActiveSpecId] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(STORAGE_KEYS_1099.ACTIVE_CLIENT_SPEC_ID) || 'spec-1'
      );
    } catch {
      return 'spec-1';
    }
  });

  const [barberTipConfigs, setBarberTipConfigs] = useState<
    BarberDirectTipConfig1099[]
  >(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS_1099.BARBER_TIPS_1099);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_BARBER_TIPS_1099;
  });

  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [staffScannerOpen, setStaffScannerOpen] = useState(false);
  const [scannerSearchQuery, setScannerSearchQuery] = useState('');
  const [scannerFeedback, setScannerFeedback] = useState<string | null>(null);

  // Estado Módulo 4: Propinas Digitales Directas 1099
  const [selectedTipChairId, setSelectedTipChairId] = useState<string>(
    assignedChairId || chairs[0]?.id || 'chair-1'
  );
  const [selectedTipAmount, setSelectedTipAmount] = useState<number>(10);
  const [customTipAmount, setCustomTipAmount] = useState<string>('');
  const [selectedPaymentPlatform, setSelectedPaymentPlatform] = useState<
    'cashapp' | 'venmo' | 'zelle'
  >('cashapp');
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [editingBarberTipMethods, setEditingBarberTipMethods] = useState(false);

  // Si un barbero seleccionó un cliente desde su fila o agenda, enfocar su ficha técnica
  useEffect(() => {
    if (!selectedClientNameFromBarber) return;
    const query = selectedClientNameFromBarber.toLowerCase();
    const match = specsDirectory.find((s) =>
      s.clientName.toLowerCase().includes(query)
    );
    if (match) {
      setActiveSpecId(match.id);
    }
  }, [selectedClientNameFromBarber, specsDirectory]);

  // Si el cliente acaba de generar un Try-On IA, sincronizarlo con su Ficha Técnica Capilar
  useEffect(() => {
    if (!lastTryOnBooking) return;
    setSpecsDirectory((prev) =>
      prev.map((spec, idx) =>
        idx === 0
          ? {
              ...spec,
              referencePhotoUrl: lastTryOnBooking.imageUrl,
              referenceStyleName: `Try-On IA: ${lastTryOnBooking.styleName}`,
              lastUpdatedDate: new Date().toISOString().slice(0, 10),
            }
          : spec
      )
    );
  }, [lastTryOnBooking]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS_1099.HAIR_SPECS_DIRECTORY,
        JSON.stringify(specsDirectory)
      );
    } catch {}
  }, [specsDirectory]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS_1099.ACTIVE_CLIENT_SPEC_ID,
        activeSpecId
      );
    } catch {}
  }, [activeSpecId]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS_1099.BARBER_TIPS_1099,
        JSON.stringify(barberTipConfigs)
      );
    } catch {}
  }, [barberTipConfigs]);

  const activeSpec = useMemo(
    () =>
      specsDirectory.find((s) => s.id === activeSpecId) || specsDirectory[0],
    [specsDirectory, activeSpecId]
  );

  const handleUpdateActiveSpecField = (
    field: keyof ClientTechnicalHairSpec,
    value: string
  ) => {
    const editorLabel = isStaffAuthenticated
      ? staffRole === 'admin'
        ? 'AdminBarberia'
        : chairs.find((c) => c.id === assignedChairId)?.barberName ||
          'Barbero en Turno'
      : 'Cliente (Móvil)';

    setSpecsDirectory((prev) =>
      prev.map((item) =>
        item.id === activeSpec.id
          ? {
              ...item,
              [field]: value,
              lastUpdatedDate: new Date().toISOString().slice(0, 10),
              lastUpdatedBy: editorLabel,
            }
          : item
      )
    );
  };

  const handleSaveTechnicalSpec = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveFeedback(
      `✅ Ficha Técnica Capilar de ${activeSpec.clientName} guardada y sincronizada con los barberos.`
    );
    setTimeout(() => setSaveFeedback(null), 4000);
  };

  // Progreso hacia recompensas (500 pts y 1,000 pts)
  const reward500ProgressPct = Math.min(
    100,
    Math.round((loyaltyPoints / 500) * 100)
  );
  const reward1000ProgressPct = Math.min(
    100,
    Math.round((loyaltyPoints / 1000) * 100)
  );

  const handleStaffPointAction = (
    pointsDelta: number,
    actionTitle: string,
    codePrefix: string
  ) => {
    if (pointsDelta < 0 && loyaltyPoints < Math.abs(pointsDelta)) {
      setScannerFeedback(
        `⚠️ El cliente tiene ${loyaltyPoints} pts y necesita ${Math.abs(
          pointsDelta
        )} pts para este canje.`
      );
      return;
    }

    onAdjustLoyaltyPoints(
      pointsDelta,
      `${actionTitle} · Cliente: ${activeSpec.clientName}`,
      `${codePrefix}-${Math.floor(1000 + Math.random() * 9000)}`
    );

    setScannerFeedback(
      pointsDelta > 0
        ? `✅ +${pointsDelta} pts acreditados a ${activeSpec.clientName} (${activeSpec.vipCode}).`
        : `🎁 Premio canjeado (${pointsDelta} pts) aplicado a ${activeSpec.clientName}.`
    );
    setTimeout(() => setScannerFeedback(null), 4500);
  };

  // Configuración del barbero seleccionado para Propinas Directas 1099
  const activeBarberTipConfig = useMemo(() => {
    return (
      barberTipConfigs.find((b) => b.chairId === selectedTipChairId) ||
      barberTipConfigs[0]
    );
  }, [barberTipConfigs, selectedTipChairId]);

  const effectiveTipUsd = useMemo(() => {
    const parsedCustom = parseFloat(customTipAmount);
    if (!Number.isNaN(parsedCustom) && parsedCustom > 0) {
      return Number(parsedCustom.toFixed(2));
    }
    return selectedTipAmount;
  }, [customTipAmount, selectedTipAmount]);

  const directTipPaymentUrl = useMemo(() => {
    const cleanCashtag = activeBarberTipConfig.cashAppTag.replace(/^\$/, '');
    const cleanVenmo = activeBarberTipConfig.venmoHandle.replace(/^@/, '');
    if (selectedPaymentPlatform === 'cashapp') {
      return `https://cash.app/$${cleanCashtag}/${effectiveTipUsd}`;
    }
    if (selectedPaymentPlatform === 'venmo') {
      return `https://venmo.com/${cleanVenmo}?txn=pay&amount=${effectiveTipUsd}&note=${encodeURIComponent(
        `Propina 100% Directa 1099 - Corte de Cabello ($${effectiveTipUsd})`
      )}`;
    }
    return `https://www.zellepay.com/`;
  }, [activeBarberTipConfig, selectedPaymentPlatform, effectiveTipUsd]);

  const activePlatformHandle =
    selectedPaymentPlatform === 'cashapp'
      ? activeBarberTipConfig.cashAppTag
      : selectedPaymentPlatform === 'venmo'
      ? activeBarberTipConfig.venmoHandle
      : activeBarberTipConfig.zelleContact;

  const handleCopyTipHandle = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(activePlatformHandle).catch(() => {});
    }
    setCopiedHandle(true);
    setTimeout(() => setCopiedHandle(false), 2500);
  };

  const handleUpdateBarberTipConfig = (
    field: 'cashAppTag' | 'venmoHandle' | 'zelleContact',
    value: string
  ) => {
    setBarberTipConfigs((prev) =>
      prev.map((cfg) =>
        cfg.chairId === activeBarberTipConfig.chairId
          ? { ...cfg, [field]: value }
          : cfg
      )
    );
  };

  return (
    <div className="space-y-8">
      {/* =====================================================================
          MÓDULO 2: PERFIL CAPILAR DEL CLIENTE ("MI FICHA TÉCNICA DE CORTE")
         ===================================================================== */}
      <section
        id="modulo-ficha-capilar"
        className="bg-[#16161A] border border-[#26262E] rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#D9A05B]/15 border border-[#D9A05B]/40 text-[#D9A05B] text-xs font-mono-tabular">
              <Scissors className="w-3.5 h-3.5" />
              <span>MEMORIA TÉCNICA DE CORTE · CLIENTE &amp; BARBERO</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
              Mi Perfil Capilar &amp; Ficha Técnica de Corte
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">
              Tus especificaciones exactas de degradado, número de guía, textura superior, cerquillo y notas de piel para que tu barbero ejecute tu corte con precisión quirúrgica sin preguntar desde cero.
            </p>
          </div>

          {/* Selector de Cliente (Permite al Barbero o Cliente alternar fichas en 1 toque) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <label className="text-xs font-mono-tabular text-[#A1A1AA]">
              Ficha Activa:
            </label>
            <select
              value={activeSpec.id}
              onChange={(e) => setActiveSpecId(e.target.value)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#D9A05B] text-xs sm:text-sm font-bold text-[#F4F4F6] focus:outline-none"
            >
              {specsDirectory.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.clientName} ({spec.vipCode})
                </option>
              ))}
            </select>
          </div>
        </div>

        {saveFeedback && (
          <div className="p-3.5 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/50 text-xs sm:text-sm text-[#22C55E] font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveFeedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna Izquierda (4 cols): Foto Guardada de su Último Try-On IA o Corte Real */}
          <div className="lg:col-span-4 bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular uppercase text-[#D9A05B] font-bold flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5" />
                <span>REFERENCIA VISUAL GUARDADA</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-[#16161A] border border-[#26262E] text-[10px] font-mono-tabular text-[#22C55E]">
                Activa
              </span>
            </div>

            <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-[#26262E] bg-[#16161A]">
              <img
                src={activeSpec.referencePhotoUrl}
                alt={activeSpec.referenceStyleName}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/90 via-black/65 to-transparent">
                <div className="text-[10px] font-mono-tabular uppercase text-[#D9A05B]">
                  ÚLTIMO ESTILO VINCULADO
                </div>
                <div className="text-sm font-bold text-[#F4F4F6]">
                  {activeSpec.referenceStyleName}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#16161A] border border-[#26262E] text-[11px] text-[#A1A1AA] space-y-1">
              <div className="flex justify-between">
                <span>Última actualización:</span>
                <strong className="text-[#F4F4F6] font-mono-tabular">
                  {activeSpec.lastUpdatedDate}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Validado por:</span>
                <strong className="text-[#D9A05B]">
                  {activeSpec.lastUpdatedBy}
                </strong>
              </div>
            </div>
          </div>

          {/* Columna Derecha (8 cols): Especificaciones Técnicas Exactas del Corte */}
          <form
            onSubmit={handleSaveTechnicalSpec}
            className="lg:col-span-8 bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                  1. Tipo de Degradado (Fade / Taper)
                </label>
                <select
                  value={activeSpec.fadeType}
                  onChange={(e) =>
                    handleUpdateActiveSpecField('fadeType', e.target.value)
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                >
                  {FADE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                  2. Número de Guía / Peine Lateral
                </label>
                <select
                  value={activeSpec.sideGuardNumber}
                  onChange={(e) =>
                    handleUpdateActiveSpecField(
                      'sideGuardNumber',
                      e.target.value
                    )
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                >
                  {GUARD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                  3. Trabajo Superior (Tijera / Textura)
                </label>
                <select
                  value={activeSpec.topWorkStyle}
                  onChange={(e) =>
                    handleUpdateActiveSpecField('topWorkStyle', e.target.value)
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                >
                  {TOP_WORK_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                  4. Estilo de Cerquillo &amp; Barba
                </label>
                <select
                  value={activeSpec.lineupAndBeardStyle}
                  onChange={(e) =>
                    handleUpdateActiveSpecField(
                      'lineupAndBeardStyle',
                      e.target.value
                    )
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                >
                  {LINEUP_BEARD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                5. Notas Especiales (Remolinos, Cicatrices, Piel Sensible o Producto Preferido)
              </label>
              <textarea
                rows={3}
                value={activeSpec.specialNotes}
                onChange={(e) =>
                  handleUpdateActiveSpecField('specialNotes', e.target.value)
                }
                placeholder="Ej. Remolino en coronilla derecha, piel sensible en el cuello, usar aftershave sin alcohol..."
                className="w-full p-3.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#26262E]">
              <div className="text-xs text-[#A1A1AA]">
                Barbero habitual:{' '}
                <strong className="text-[#F4F4F6]">
                  {chairs.find((c) => c.id === activeSpec.preferredBarberChairId)
                    ?.barberName || chairs[0]?.barberName}
                </strong>
              </div>

              <button
                type="submit"
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Guardar Ficha Técnica Capilar</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* =====================================================================
          MÓDULO 3: TARJETA DIGITAL DE FIDELIDAD QR & ESCÁNER DE PUNTOS
          + MÓDULO 4: PROPINAS DIGITALES DIRECTAS AL BARBERO (100% 1099)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* MÓDULO 3 (6 cols): Tarjeta Digital de Fidelidad con QR Personal */}
        <section className="lg:col-span-6 bg-[#16161A] border border-[#26262E] rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26262E]">
            <div>
              <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
                CLUB EL PATRÓN VIP · NIVEL {vipTierName.toUpperCase()}
              </span>
              <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
                Tarjeta Digital de Fidelidad &amp; QR
              </h3>
            </div>

            <button
              type="button"
              onClick={() => setStaffScannerOpen((prev) => !prev)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#D9A05B] text-[#D9A05B] hover:bg-[#D9A05B] hover:text-[#0B0B0D] text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ScanLine className="w-4 h-4" />
              <span>⭐ Sumar / Canjear Puntos</span>
            </button>
          </div>

          {/* Tarjeta VIP estilo Apple Wallet / Passbook */}
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0B0B0D] via-[#18181F] to-[#D9A05B]/25 border-2 border-[#D9A05B] shadow-[0_0_30px_rgba(217,160,91,0.18)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#D9A05B] text-[#0B0B0D] font-mono-tabular text-xs font-bold">
                  <Crown className="w-3.5 h-3.5" />
                  <span>MIEMBRO {vipTierName.toUpperCase()} · {vipDiscountLabel}</span>
                </div>
                <div className="font-display text-2xl font-bold text-[#F4F4F6]">
                  {activeSpec.clientName}
                </div>
                <div className="font-mono-tabular text-xs text-[#D9A05B]">
                  ID QR: {activeSpec.vipCode}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-[10px] font-mono-tabular uppercase text-[#A1A1AA]">
                    BALANCE ACTUAL
                  </div>
                  <div className="font-mono-tabular text-3xl font-bold text-[#D9A05B]">
                    {loyaltyPoints} <span className="text-sm">PTS</span>
                  </div>
                </div>
                <PersonalQrSvg code={activeSpec.vipCode} size={100} />
              </div>
            </div>

            {/* Barras de Progreso hacia Premios */}
            <div className="space-y-3 pt-3 border-t border-[#26262E]">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#F4F4F6]">
                    🎁 Premio 1: Cerquillo o Mascarilla Negra Gratis (500 pts)
                  </span>
                  <span className="font-mono-tabular font-bold text-[#22C55E]">
                    {loyaltyPoints >= 500
                      ? '¡LISTO PARA CANJEAR!'
                      : `${loyaltyPoints}/500 pts`}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#0B0B0D] overflow-hidden border border-[#26262E]">
                  <div
                    className="h-full bg-[#22C55E] transition-all duration-500"
                    style={{ width: `${reward500ProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#F4F4F6]">
                    👑 Premio Mayor: Corte Clásico Gratis (1,000 pts)
                  </span>
                  <span className="font-mono-tabular font-bold text-[#D9A05B]">
                    {loyaltyPoints >= 1000
                      ? '¡CORTE GRATIS DISPONIBLE!'
                      : `${loyaltyPoints}/1,000 pts`}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#0B0B0D] overflow-hidden border border-[#26262E]">
                  <div
                    className="h-full bg-[#D9A05B] transition-all duration-500"
                    style={{ width: `${reward1000ProgressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Reglas de Acumulación Automática */}
            <div className="grid grid-cols-3 gap-2 pt-2 text-center">
              <div className="p-2.5 rounded-xl bg-[#0B0B0D]/80 border border-[#26262E]">
                <div className="font-mono-tabular text-sm font-bold text-[#22C55E]">
                  +100 pts
                </div>
                <div className="text-[10px] text-[#A1A1AA]">Por Corte</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0B0B0D]/80 border border-[#26262E]">
                <div className="font-mono-tabular text-sm font-bold text-[#D9A05B]">
                  +150 pts
                </div>
                <div className="text-[10px] text-[#A1A1AA]">Por Combo VIP</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#0B0B0D]/80 border border-[#26262E]">
                <div className="font-mono-tabular text-sm font-bold text-[#F4F4F6]">
                  +50 pts
                </div>
                <div className="text-[10px] text-[#A1A1AA]">Por Referido</div>
              </div>
            </div>
          </div>

          {/* Panel de Escaneo / Validación Rápida de Puntos (Barbero / Admin) */}
          {staffScannerOpen && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#0B0B0D] border-2 border-[#D9A05B] space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-mono-tabular uppercase text-[#D9A05B] font-bold flex items-center gap-1.5">
                  <QrCode className="w-4 h-4" />
                  <span>TERMINAL RÁPIDA DE ESCANEO QR · BARBERO / ADMIN</span>
                </div>
                <span className="text-[11px] font-mono-tabular text-[#22C55E]">
                  QR Detectado: {activeSpec.vipCode}
                </span>
              </div>

              {scannerFeedback && (
                <div className="p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-xs text-[#22C55E] font-semibold">
                  {scannerFeedback}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    handleStaffPointAction(
                      100,
                      'Corte Clásico Completado (+100 pts)',
                      'QR-CORTE'
                    )
                  }
                  className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 hover:bg-[#22C55E] hover:text-[#0B0B0D] text-[#22C55E] text-xs font-bold cursor-pointer transition-colors"
                >
                  +100 pts · Corte
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleStaffPointAction(
                      150,
                      'Combo Corte + Barba Imperial (+150 pts)',
                      'QR-COMBO'
                    )
                  }
                  className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#D9A05B]/15 border border-[#D9A05B]/40 hover:bg-[#D9A05B] hover:text-[#0B0B0D] text-[#D9A05B] text-xs font-bold cursor-pointer transition-colors"
                >
                  +150 pts · Combo
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleStaffPointAction(
                      50,
                      'Bono por Cliente Referido (+50 pts)',
                      'QR-REF'
                    )
                  }
                  className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-[#F4F4F6] text-xs font-bold cursor-pointer transition-colors"
                >
                  +50 pts · Referido
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#26262E]">
                <button
                  type="button"
                  onClick={() =>
                    handleStaffPointAction(
                      -500,
                      'Canje Premio: Cerquillo o Mascarilla Negra Gratis',
                      'CANJE-500'
                    )
                  }
                  className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#16161A] border border-[#D9A05B]/50 hover:bg-[#D9A05B] hover:text-[#0B0B0D] text-[#D9A05B] text-xs font-bold cursor-pointer transition-colors"
                >
                  🎁 Canjear 500 pts (Cerquillo/Mascarilla)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleStaffPointAction(
                      -1000,
                      'Canje Premio Mayor: Corte Clásico Gratis',
                      'CANJE-1000'
                    )
                  }
                  className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#D9A05B] text-[#0B0B0D] hover:bg-[#E5B26F] text-xs font-bold cursor-pointer transition-colors"
                >
                  👑 Canjear 1,000 pts (Corte Gratis)
                </button>
              </div>
            </div>
          )}
        </section>

        {/* MÓDULO 4 (6 cols): Propinas Digitales Directas al Barbero (100% Independiente 1099) */}
        <section
          id="modulo-propinas-1099"
          className="lg:col-span-6 bg-[#16161A] border border-[#26262E] rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26262E]">
            <div>
              <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#22C55E] font-bold">
                SEPARACIÓN FISCAL 1099 · SCRANTON, PA
              </span>
              <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
                💸 Dejar Propina Directa a mi Barbero
              </h3>
            </div>

            {isStaffAuthenticated && (
              <button
                type="button"
                onClick={() => setEditingBarberTipMethods((prev) => !prev)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#D9A05B] flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>
                  {editingBarberTipMethods
                    ? 'Cerrar Config 1099'
                    : 'Configurar Mis Cuentas'}
                </span>
              </button>
            )}
          </div>

          <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#22C55E]/40 text-xs text-[#E4E4E7] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
            <span>
              <strong>100% Directo al Barbero (Modelo 1099):</strong> Las propinas van directamente al CashApp, Venmo o Zelle personal del barbero independiente sin pasar por la cuenta bancaria de la barbería.
            </span>
          </div>

          {/* Selector de Barbero + Monto Sugerido ($5, $10, $15, $20 o Libre) */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                1. Selecciona tu Barbero Independiente (1099)
              </label>
              <select
                value={selectedTipChairId}
                onChange={(e) => setSelectedTipChairId(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-sm font-bold text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              >
                {barberTipConfigs.map((b) => (
                  <option key={b.chairId} value={b.chairId}>
                    Silla #0{b.chairNumber} · {b.barberName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                2. Elige el Monto de Propina ($ USD)
              </label>
              <div className="grid grid-cols-4 gap-2 mb-2.5">
                {[5, 10, 15, 20].map((amt) => {
                  const isSelected =
                    customTipAmount === '' && selectedTipAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedTipAmount(amt);
                        setCustomTipAmount('');
                      }}
                      className={`min-h-[48px] rounded-xl font-mono-tabular text-sm font-bold border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] shadow-md'
                          : 'bg-[#0B0B0D] text-[#F4F4F6] border-[#26262E] hover:border-[#D9A05B]'
                      }`}
                    >
                      ${amt}
                    </button>
                  );
                })}
              </div>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="O escribe otro monto libre en $ USD (ej. 25)"
                value={customTipAmount}
                onChange={(e) => setCustomTipAmount(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 text-xs sm:text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>

            {/* Selector de Plataforma Directa (CashApp, Venmo, Zelle) */}
            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                3. Método Directo del Barbero
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPaymentPlatform('cashapp')}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                    selectedPaymentPlatform === 'cashapp'
                      ? 'bg-[#22C55E] text-[#0B0B0D] border-[#22C55E]'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                  }`}
                >
                  CashApp ($Tag)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPaymentPlatform('venmo')}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                    selectedPaymentPlatform === 'venmo'
                      ? 'bg-[#38bdf8] text-[#0B0B0D] border-[#38bdf8]'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                  }`}
                >
                  Venmo (@User)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPaymentPlatform('zelle')}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                    selectedPaymentPlatform === 'zelle'
                      ? 'bg-[#a855f7] text-[#F4F4F6] border-[#a855f7]'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                  }`}
                >
                  Zelle Directo
                </button>
              </div>
            </div>

            {/* Tarjeta de Enlace / QR Directo al Barbero */}
            <div className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1.5 text-center sm:text-left">
                <div className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
                  CUENTA PERSONAL 1099 DE {activeBarberTipConfig.nickname.toUpperCase()}
                </div>
                <div className="font-mono-tabular text-base sm:text-lg font-bold text-[#D9A05B] break-all">
                  {activePlatformHandle}
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyTipHandle}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedHandle ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span className="text-[#22C55E]">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#D9A05B]" />
                        <span>Copiar Usuario</span>
                      </>
                    )}
                  </button>

                  <a
                    href={directTipPaymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0B0D] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <span>
                      Enviar ${effectiveTipUsd} USD a{' '}
                      {activeBarberTipConfig.nickname}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <PersonalQrSvg
                code={`${activePlatformHandle}-${effectiveTipUsd}`}
                size={96}
              />
            </div>

            {/* Editor de Cuentas Personales 1099 (Para el Barbero / Admin) */}
            {editingBarberTipMethods && (
              <div className="p-4 rounded-2xl bg-[#0B0B0D] border-2 border-[#D9A05B] space-y-3">
                <div className="text-xs font-mono-tabular uppercase text-[#D9A05B] font-bold">
                  EDITAR MÉTODOS DIRECTOS 1099 ({activeBarberTipConfig.barberName})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#A1A1AA] mb-1">
                      CashApp ($cashtag)
                    </label>
                    <input
                      type="text"
                      value={activeBarberTipConfig.cashAppTag}
                      onChange={(e) =>
                        handleUpdateBarberTipConfig(
                          'cashAppTag',
                          e.target.value
                        )
                      }
                      className="w-full min-h-[42px] px-3 py-1.5 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A1A1AA] mb-1">
                      Venmo (@usuario)
                    </label>
                    <input
                      type="text"
                      value={activeBarberTipConfig.venmoHandle}
                      onChange={(e) =>
                        handleUpdateBarberTipConfig(
                          'venmoHandle',
                          e.target.value
                        )
                      }
                      className="w-full min-h-[42px] px-3 py-1.5 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A1A1AA] mb-1">
                      Zelle (Email / Teléfono)
                    </label>
                    <input
                      type="text"
                      value={activeBarberTipConfig.zelleContact}
                      onChange={(e) =>
                        handleUpdateBarberTipConfig(
                          'zelleContact',
                          e.target.value
                        )
                      }
                      className="w-full min-h-[42px] px-3 py-1.5 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
