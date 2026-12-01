/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo 1: Fila Virtual en Tiempo Real ("Walk-In Queue" + Modo Pantalla TV)
 * Diseñado Mobile-First (< 640px) y con vista de alto contraste a pantalla completa
 * para televisores / iPads en la sala de espera de la barbería en Scranton, PA.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock,
  Tv,
  Users,
  UserPlus,
  MessageSquare,
  CheckCircle2,
  Scissors,
  QrCode,
  X,
  FileText,
  Sparkles,
  Volume2,
  Maximize2,
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  STORAGE_KEYS_1099,
  WalkInQueueEntry,
} from '../types/operations1099';
import {
  FloorZoneLabel,
  FuturisticFloorPlan,
  INITIAL_FLOOR_ZONES,
  INITIAL_L_PRESET_COORDS,
} from './FuturisticFloorPlan';

export interface QueueChairItem {
  id: string;
  number: number;
  barberName: string;
  nickname: string;
  specialty: string;
  status: 'libre' | 'ocupado' | 'fuera';
  x?: number;
  y?: number;
  currentClient?: string;
  etaMinutes?: number;
}

export interface QueueServiceItem {
  id: string;
  name: string;
  price: number;
  duration: number;
}

export interface WalkInQueueModuleProps {
  brandName: string;
  chairs: QueueChairItem[];
  floorZones?: FloorZoneLabel[];
  services: QueueServiceItem[];
  isStaffAuthenticated: boolean;
  staffRole?: 'admin' | 'barber';
  assignedChairId?: string;
  onAwardLoyaltyPoints?: (
    pointsDelta: number,
    description: string,
    clientName: string
  ) => void;
  onInspectClientHairSpec?: (clientName: string) => void;
  autoOpenTvMode?: boolean;
  onCloseTvMode?: () => void;
}

const INITIAL_WALK_IN_QUEUE: WalkInQueueEntry[] = [
  {
    id: 'wq-101',
    ticketCode: 'FILA-01',
    clientName: 'Jayson Méndez',
    clientPhone: '15705550192',
    preferredChairId: 'chair-2',
    assignedChairId: 'chair-2',
    barberName: 'Starlin "La Mano" Almonte',
    serviceId: 'srv-1',
    serviceName: 'Corte + Barba Imperial (Toalla Caliente)',
    serviceDurationMinutes: 45,
    servicePriceUsd: 40,
    joinedAtIso: '2026-11-30T14:40:00.000Z',
    joinedAtTimeLabel: '14:40 h',
    status: 'en_silla',
    technicalSpecNote: 'Mid Skin Fade · #0.5 a #1.5 · Cerquillo a navaja',
  },
  {
    id: 'wq-102',
    ticketCode: 'FILA-02',
    clientName: 'Carlos Rodríguez',
    clientPhone: '15705550148',
    preferredChairId: 'chair-4',
    assignedChairId: 'chair-4',
    barberName: 'Yandel "El Fino" Santana',
    serviceId: 'srv-2',
    serviceName: 'Degradado Dominicano (Skin Fade)',
    serviceDurationMinutes: 35,
    servicePriceUsd: 30,
    joinedAtIso: '2026-11-30T14:50:00.000Z',
    joinedAtTimeLabel: '14:50 h',
    status: 'en_silla',
    technicalSpecNote: 'Low Taper Fade · Tijera arriba 4 cm · Piel sensible',
  },
  {
    id: 'wq-103',
    ticketCode: 'FILA-03',
    clientName: 'Anthony "Tony" Peralta',
    clientPhone: '15705550173',
    preferredChairId: 'chair-1',
    assignedChairId: 'chair-1',
    barberName: 'Kelvin "El Cirujano" Rosario',
    serviceId: 'srv-1',
    serviceName: 'Corte + Barba Imperial (Toalla Caliente)',
    serviceDurationMinutes: 45,
    servicePriceUsd: 40,
    joinedAtIso: '2026-11-30T15:02:00.000Z',
    joinedAtTimeLabel: '15:02 h',
    status: 'en_fila',
    technicalSpecNote: 'High Razor Fade · Barba Ducktail #2 · Remolino derecho',
  },
  {
    id: 'wq-104',
    ticketCode: 'FILA-04',
    clientName: 'Mateo Ventura',
    clientPhone: '15705550164',
    preferredChairId: 'first_available',
    assignedChairId: 'chair-2',
    barberName: 'Starlin "La Mano" Almonte',
    serviceId: 'srv-2',
    serviceName: 'Degradado Dominicano (Skin Fade)',
    serviceDurationMinutes: 35,
    servicePriceUsd: 30,
    joinedAtIso: '2026-11-30T15:10:00.000Z',
    joinedAtTimeLabel: '15:10 h',
    status: 'en_fila',
    technicalSpecNote: 'Crop Texturizado · Guía #1 lateral · Cerquillo natural',
  },
  {
    id: 'wq-105',
    ticketCode: 'FILA-05',
    clientName: 'Luis Ángel Tavares',
    clientPhone: '15705550188',
    preferredChairId: 'chair-4',
    assignedChairId: 'chair-4',
    barberName: 'Yandel "El Fino" Santana',
    serviceId: 'srv-3',
    serviceName: 'Cerquillo + Perfilado de Barba Express',
    serviceDurationMinutes: 25,
    servicePriceUsd: 22,
    joinedAtIso: '2026-11-30T15:15:00.000Z',
    joinedAtTimeLabel: '15:15 h',
    status: 'en_fila',
    technicalSpecNote: 'Burst Fade / Mullet Moderno · Navaja con vapor',
  },
];

const MY_TICKET_STORAGE_KEY = 'rd_scranton_my_walkin_ticket_id_v1';

/**
 * Generador real ISO/IEC 18004 de Código QR SVG de alto contraste para TV y móvil
 */
const DynamicSvgQrCode: React.FC<{ value: string; size?: number }> = ({
  value,
  size = 118,
}) => {
  const qrData = useMemo(() => {
    const qr = QRCode.create(value || 'https://labarberiard.scranton.local', {
      errorCorrectionLevel: 'M',
    });
    const count = qr.modules.size;
    const cells: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          cells.push({ x: c, y: r });
        }
      }
    }
    return { count, cells };
  }, [value]);

  const margin = 2;
  const viewSize = qrData.count + margin * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      shapeRendering="crispEdges"
      className="rounded-xl bg-white shadow-lg shrink-0"
      role="img"
      aria-label="Código QR escaneable para unirse a la fila virtual"
    >
      <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
      {qrData.cells.map((cell) => (
        <rect
          key={`${cell.y}-${cell.x}`}
          x={cell.x + margin}
          y={cell.y + margin}
          width={1}
          height={1}
          fill="#090A0F"
        />
      ))}
    </svg>
  );
};

export const WalkInQueueModule: React.FC<WalkInQueueModuleProps> = ({
  brandName,
  chairs,
  floorZones = INITIAL_FLOOR_ZONES,
  services,
  isStaffAuthenticated,
  staffRole,
  assignedChairId,
  onAwardLoyaltyPoints,
  onInspectClientHairSpec,
  autoOpenTvMode = false,
  onCloseTvMode,
}) => {
  const [queue, setQueue] = useState<WalkInQueueEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS_1099.WALK_IN_QUEUE);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_WALK_IN_QUEUE;
  });

  const [myTicketId, setMyTicketId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(MY_TICKET_STORAGE_KEY) || 'wq-104';
    } catch {
      return 'wq-104';
    }
  });

  const [joinFormOpen, setJoinFormOpen] = useState(false);
  const [tvDisplayOpen, setTvDisplayOpen] = useState(autoOpenTvMode);
  const [clockLabel, setClockLabel] = useState('15:20');

  const [joinForm, setJoinForm] = useState({
    clientName: '',
    clientPhone: '',
    preferredChairId: 'first_available',
    serviceId: services[0]?.id || 'srv-1',
    technicalSpecNote: '',
  });
  const [formFeedback, setFormFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (autoOpenTvMode) setTvDisplayOpen(true);
  }, [autoOpenTvMode]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS_1099.WALK_IN_QUEUE,
        JSON.stringify(queue)
      );
    } catch {}
  }, [queue]);

  // Sincronización en vivo cuando Quick Scan QR u otra vista hace Check-In
  useEffect(() => {
    const syncQueueFromStorage = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEYS_1099.WALK_IN_QUEUE);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setQueue(parsed);
          }
        }
      } catch {}
    };

    window.addEventListener('rd-walkin-queue-updated', syncQueueFromStorage);
    window.addEventListener('storage', syncQueueFromStorage);
    return () => {
      window.removeEventListener('rd-walkin-queue-updated', syncQueueFromStorage);
      window.removeEventListener('storage', syncQueueFromStorage);
    };
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockLabel(
        now.toLocaleTimeString('es-DO', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  // Clientes esperando en fila ordenados por llegada
  const waitingEntries = useMemo(
    () => queue.filter((q) => q.status === 'en_fila'),
    [queue]
  );

  // Clientes actualmente en silla
  const inChairEntries = useMemo(
    () => queue.filter((q) => q.status === 'en_silla'),
    [queue]
  );

  // Estadísticas por silla/barbero en tiempo real
  const barberQueueStats = useMemo(() => {
    return chairs.map((chair) => {
      const waitingForChair = waitingEntries.filter(
        (e) => e.assignedChairId === chair.id
      );
      const activeInChair = inChairEntries.find(
        (e) => e.assignedChairId === chair.id
      );
      const baseChairWait =
        chair.status === 'ocupado' ? chair.etaMinutes || 20 : 0;
      const queuedMinutes = waitingForChair.reduce(
        (acc, item) => acc + Math.round(item.serviceDurationMinutes * 0.65),
        0
      );
      const estimatedWaitMinutes =
        chair.status === 'fuera' ? 999 : baseChairWait + queuedMinutes;

      return {
        chair,
        waitingCount: waitingForChair.length,
        activeClientName:
          activeInChair?.clientName || chair.currentClient || null,
        activeServiceName:
          activeInChair?.serviceName || 'Corte & Degradado de Precisión',
        estimatedWaitMinutes,
      };
    });
  }, [chairs, waitingEntries, inChairEntries]);

  // Posición y tiempo estimado de un ticket en la fila
  const getWaitDetailsForTicket = (entry: WalkInQueueEntry, indexInWait: number) => {
    const stat = barberQueueStats.find(
      (s) => s.chair.id === entry.assignedChairId
    );
    const aheadForSameChair = waitingEntries
      .slice(0, indexInWait)
      .filter((e) => e.assignedChairId === entry.assignedChairId).length;
    const baseWait =
      stat?.chair.status === 'ocupado' ? stat.chair.etaMinutes || 15 : 5;
    const approxMinutes = baseWait + aheadForSameChair * 20;
    return {
      globalPosition: indexInWait + 1,
      aheadForSameChair,
      approxMinutes,
    };
  };

  // Mi ticket activo en fila (si el cliente se anotó desde su móvil)
  const myActiveTicket = useMemo(() => {
    if (!myTicketId) return null;
    const idx = waitingEntries.findIndex((e) => e.id === myTicketId);
    if (idx === -1) return null;
    const entry = waitingEntries[idx];
    const details = getWaitDetailsForTicket(entry, idx);
    return { entry, ...details };
  }, [myTicketId, waitingEntries, barberQueueStats]);

  // Asignar automáticamente al barbero con menor espera cuando elige "Primero disponible"
  const pickFastestAvailableChair = () => {
    const activeChairs = barberQueueStats.filter(
      (s) => s.chair.status !== 'fuera'
    );
    if (activeChairs.length === 0) return chairs[0];
    const sorted = [...activeChairs].sort(
      (a, b) => a.estimatedWaitMinutes - b.estimatedWaitMinutes
    );
    return sorted[0].chair;
  };

  const handleJoinWalkInQueue = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = joinForm.clientName.trim();
    const cleanPhone = joinForm.clientPhone.replace(/[^\d]/g, '');

    if (cleanName.length < 2) {
      setFormFeedback('Ingresa tu nombre para anotarte en la fila virtual.');
      return;
    }
    if (cleanPhone.length < 8) {
      setFormFeedback('Ingresa un número de WhatsApp válido (mín. 8 dígitos).');
      return;
    }

    const chosenChair =
      joinForm.preferredChairId === 'first_available'
        ? pickFastestAvailableChair()
        : chairs.find((c) => c.id === joinForm.preferredChairId) ||
          pickFastestAvailableChair();

    const chosenService =
      services.find((s) => s.id === joinForm.serviceId) || services[0];

    const nextNum = queue.length + 1;
    const now = new Date();
    const newEntry: WalkInQueueEntry = {
      id: `wq-${Date.now()}`,
      ticketCode: `FILA-0${nextNum}`,
      clientName: cleanName,
      clientPhone: cleanPhone,
      preferredChairId: joinForm.preferredChairId,
      assignedChairId: chosenChair.id,
      barberName: chosenChair.barberName,
      serviceId: chosenService?.id || 'srv-1',
      serviceName: chosenService?.name || 'Degradado Dominicano (Skin Fade)',
      serviceDurationMinutes: chosenService?.duration || 35,
      servicePriceUsd: chosenService?.price || 30,
      joinedAtIso: now.toISOString(),
      joinedAtTimeLabel: now.toLocaleTimeString('es-DO', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'en_fila',
      technicalSpecNote:
        joinForm.technicalSpecNote.trim() ||
        'Consultar Mi Ficha Técnica Capilar al pasar a silla',
    };

    setQueue((prev) => [...prev, newEntry]);
    setMyTicketId(newEntry.id);
    try {
      localStorage.setItem(MY_TICKET_STORAGE_KEY, newEntry.id);
    } catch {}

    setJoinForm({
      clientName: '',
      clientPhone: '',
      preferredChairId: 'first_available',
      serviceId: services[0]?.id || 'srv-1',
      technicalSpecNote: '',
    });
    setFormFeedback(null);
    setJoinFormOpen(false);
  };

  const buildWhatsAppTurnAlertUrl = (
    entry: WalkInQueueEntry,
    positionNumber: number,
    approxMinutes: number
  ) => {
    const cleanPhone = entry.clientPhone.replace(/[^\d]/g, '');
    const normalizedPhone =
      cleanPhone.length === 10 ? `1${cleanPhone}` : cleanPhone;
    const msg =
      positionNumber === 1
        ? `¡Qué lo qué ${entry.clientName}! Te escribimos de ${brandName} (Scranton, PA). Eres el #1 en la fila virtual con ${entry.barberName} para tu ${entry.serviceName}. ¡Acércate a la silla, tu turno está listo!`
        : `Hola ${entry.clientName}, confirmación de Fila Virtual en ${brandName}: eres el #${positionNumber} en espera con ${entry.barberName} (${entry.serviceName}). Tiempo estimado: aprox. ${approxMinutes} min.`;
    return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(msg)}`;
  };

  const handleMoveToChair = (entryId: string) => {
    setQueue((prev) =>
      prev.map((item) =>
        item.id === entryId ? { ...item, status: 'en_silla' } : item
      )
    );
  };

  const handleCompleteWalkInService = (entry: WalkInQueueEntry) => {
    const isCombo =
      entry.serviceName.toLowerCase().includes('barba') ||
      entry.serviceName.toLowerCase().includes('combo') ||
      entry.servicePriceUsd >= 40;
    const pointsToCredit = isCombo ? 150 : 100;

    setQueue((prev) =>
      prev.map((item) =>
        item.id === entry.id ? { ...item, status: 'atendido' } : item
      )
    );

    if (onAwardLoyaltyPoints) {
      onAwardLoyaltyPoints(
        pointsToCredit,
        `Corte Walk-In Completado (${entry.serviceName})`,
        entry.clientName
      );
    }
  };

  const handleCloseTv = () => {
    setTvDisplayOpen(false);
    if (onCloseTvMode) onCloseTvMode();
  };

  const qrJoinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?walkin=join`
      : 'https://elpatronbarbershop-scranton.com/?walkin=join';

  return (
    <>
      <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-6">
        {/* Cabecera de Fila Virtual + Botón Modo Pantalla TV y Unirme a la Fila */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/30 text-[#22C55E] text-xs font-mono-tabular">
              <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-ping" />
              <span>WALK-IN QUEUE EN VIVO · SCRANTON, PA</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
              Fila Virtual en Tiempo Real &amp; Turnos sin Espera
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">
              Consulta cuántas personas hay en espera por cada barbero y anótate desde tu celular antes de llegar al local.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setJoinFormOpen((prev) => !prev)}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_25px_rgba(217,160,91,0.3)] transition-all"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>🚶‍♂️ Unirme a la Fila Ahora</span>
            </button>

            <button
              type="button"
              onClick={() => setTvDisplayOpen(true)}
              className="min-h-[48px] px-4 py-3 rounded-xl bg-[#0B0B0D] border border-[#D9A05B]/50 hover:border-[#D9A05B] text-[#D9A05B] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Tv className="w-4 h-4 shrink-0" />
              <span>📺 Modo Pantalla TV</span>
            </button>
          </div>
        </div>

        {/* Banner de Posición Actual del Cliente en la Fila (Mobile-First) */}
        {myActiveTicket && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#D9A05B]/20 via-[#16161A] to-[#22C55E]/15 border-2 border-[#D9A05B] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#D9A05B] text-[#0B0B0D] font-mono-tabular text-xs font-bold">
                  TU TURNO ACTIVO · {myActiveTicket.entry.ticketCode}
                </span>
                <span className="text-xs font-mono-tabular text-[#22C55E] font-semibold">
                  • Actualizado en tiempo real
                </span>
              </div>
              <div className="font-display text-xl sm:text-2xl font-bold text-[#F4F4F6]">
                Eres el #{myActiveTicket.globalPosition} en espera • Aprox.{' '}
                {myActiveTicket.approxMinutes} min
              </div>
              <p className="text-xs text-[#A1A1AA]">
                Cliente: <strong className="text-[#F4F4F6]">{myActiveTicket.entry.clientName}</strong> · Barbero asignado:{' '}
                <strong className="text-[#D9A05B]">{myActiveTicket.entry.barberName}</strong> · Servicio:{' '}
                {myActiveTicket.entry.serviceName}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={buildWhatsAppTurnAlertUrl(
                  myActiveTicket.entry,
                  myActiveTicket.globalPosition,
                  myActiveTicket.approxMinutes
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0B0D] text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Recibir Alerta WhatsApp</span>
              </a>

              {onInspectClientHairSpec && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectClientHairSpec(myActiveTicket.entry.clientName)
                  }
                  className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#D9A05B]" />
                  <span>Mi Ficha Capilar</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Formulario Táctil Desplegable: "Unirme a la Fila Ahora" */}
        {joinFormOpen && (
          <form
            onSubmit={handleJoinWalkInQueue}
            className="p-5 sm:p-6 rounded-2xl bg-[#0B0B0D] border-2 border-[#D9A05B] space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#26262E]">
              <div>
                <span className="text-[11px] font-mono-tabular uppercase text-[#D9A05B] font-bold">
                  REGISTRO MÓVIL WALK-IN · SIN ESPERAR EN EL LOCAL
                </span>
                <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                  Anotarme en la Fila Virtual Ahora
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setJoinFormOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#16161A] border border-[#26262E] text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formFeedback && (
              <div className="p-3 rounded-xl bg-[#ef4444]/15 border border-[#ef4444]/40 text-xs text-[#fca5a5]">
                {formFeedback}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Tu Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Miguel Ángel Reyes"
                  value={joinForm.clientName}
                  onChange={(e) =>
                    setJoinForm({ ...joinForm, clientName: e.target.value })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Teléfono WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ej. +1 (570) 555-0199"
                  value={joinForm.clientPhone}
                  onChange={(e) =>
                    setJoinForm({ ...joinForm, clientPhone: e.target.value })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-sm font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Barbero Preferido
                </label>
                <select
                  value={joinForm.preferredChairId}
                  onChange={(e) =>
                    setJoinForm({
                      ...joinForm,
                      preferredChairId: e.target.value,
                    })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                >
                  <option value="first_available">
                    ⚡ Primero disponible (Menor espera)
                  </option>
                  {barberQueueStats
                    .filter((s) => s.chair.status !== 'fuera')
                    .map((s) => (
                      <option key={s.chair.id} value={s.chair.id}>
                        Silla #0{s.chair.number} · {s.chair.barberName} (~
                        {s.estimatedWaitMinutes} min)
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Servicio a Realizar
                </label>
                <select
                  value={joinForm.serviceId}
                  onChange={(e) =>
                    setJoinForm({ ...joinForm, serviceId: e.target.value })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                >
                  {services.map((srv) => (
                    <option key={srv.id} value={srv.id}>
                      {srv.name} (${srv.price} · {srv.duration} min)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <input
                type="text"
                placeholder="Nota rápida opcional de tu corte (ej. Mid Skin Fade #0.5 + Cerquillo a navaja)"
                value={joinForm.technicalSpecNote}
                onChange={(e) =>
                  setJoinForm({
                    ...joinForm,
                    technicalSpecNote: e.target.value,
                  })
                }
                className="flex-1 min-h-[48px] px-3.5 py-2.5 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />

              <button
                type="submit"
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] font-bold text-xs sm:text-sm cursor-pointer shrink-0 shadow-lg"
              >
                Confirmar Mi Lugar en la Fila
              </button>
            </div>
          </form>
        )}

        {/* Cuadrícula de Espera en Vivo por Barbero (Mobile-First) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {barberQueueStats.map((stat) => {
            const isOff = stat.chair.status === 'fuera';
            const isFree = stat.chair.status === 'libre' && stat.waitingCount === 0;
            return (
              <div
                key={stat.chair.id}
                className={`p-4 rounded-2xl bg-[#0B0B0D] border transition-all flex flex-col justify-between gap-3 ${
                  isOff
                    ? 'border-[#ef4444]/30 opacity-65'
                    : isFree
                    ? 'border-[#22C55E]/60'
                    : 'border-[#26262E]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                    <span className="font-bold text-[#D9A05B]">
                      SILLA #0{stat.chair.number}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-bold ${
                        isOff
                          ? 'bg-[#ef4444]/15 text-[#ef4444]'
                          : isFree
                          ? 'bg-[#22C55E]/15 text-[#22C55E]'
                          : 'bg-[#f59e0b]/15 text-[#f59e0b]'
                      }`}
                    >
                      {isOff
                        ? 'Descanso'
                        : isFree
                        ? '0 min · Libre'
                        : `~${stat.estimatedWaitMinutes} min`}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#F4F4F6] truncate">
                    {stat.chair.barberName}
                  </div>
                  <div className="text-[11px] text-[#A1A1AA] truncate">
                    {stat.activeClientName
                      ? `En silla: ${stat.activeClientName}`
                      : 'Disponible para pasar ahora'}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#26262E] flex items-center justify-between text-xs">
                  <span className="text-[#A1A1AA] flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#D9A05B]" />
                    <span>En espera:</span>
                  </span>
                  <span className="font-mono-tabular font-bold text-[#F4F4F6]">
                    {stat.waitingCount}{' '}
                    {stat.waitingCount === 1 ? 'cliente' : 'clientes'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lista Ordenada de Próximos en Fila + Controles Operativos para Barbero/Admin */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold text-[#F4F4F6] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#D9A05B]" />
              <span>
                Orden Actual de la Fila ({waitingEntries.length} en espera)
              </span>
            </h3>
            <span className="text-xs font-mono-tabular text-[#A1A1AA]">
              +100 pts por corte · +150 pts por combo al completar
            </span>
          </div>

          {waitingEntries.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#0B0B0D] border border-[#26262E] text-center space-y-2">
              <div className="text-sm font-bold text-[#22C55E]">
                ¡Cero espera en este momento!
              </div>
              <p className="text-xs text-[#A1A1AA]">
                Puedes pasar directamente a silla o anotarte para asegurar el próximo turno inmediato.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {waitingEntries.map((entry, idx) => {
                const details = getWaitDetailsForTicket(entry, idx);
                const isMine = entry.id === myTicketId;
                const canManageThisChair =
                  isStaffAuthenticated &&
                  (staffRole === 'admin' ||
                    !assignedChairId ||
                    assignedChairId === entry.assignedChairId);

                return (
                  <div
                    key={entry.id}
                    className={`p-4 rounded-2xl bg-[#0B0B0D] border transition-all flex flex-col justify-between gap-3 ${
                      isMine
                        ? 'border-2 border-[#D9A05B] shadow-[0_0_20px_rgba(217,160,91,0.18)]'
                        : 'border-[#26262E]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-[#D9A05B] text-[#0B0B0D] font-mono-tabular font-bold text-xs flex items-center justify-center">
                            #{details.globalPosition}
                          </span>
                          <span className="font-mono-tabular text-xs font-bold text-[#D9A05B]">
                            {entry.ticketCode}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-[#16161A] border border-[#26262E] font-mono-tabular text-xs font-semibold text-[#22C55E]">
                          Aprox. {details.approxMinutes} min
                        </span>
                      </div>

                      <div>
                        <div className="text-base font-bold text-[#F4F4F6] flex items-center gap-2">
                          <span>{entry.clientName}</span>
                          {isMine && (
                            <span className="px-2 py-0.5 rounded bg-[#D9A05B]/20 text-[#D9A05B] text-[10px] font-mono-tabular">
                              TÚ
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#D9A05B] font-medium">
                          {entry.barberName}
                        </div>
                        <div className="text-xs text-[#A1A1AA] truncate">
                          {entry.serviceName} (${entry.servicePriceUsd})
                        </div>
                      </div>

                      {entry.technicalSpecNote && (
                        <div className="p-2.5 rounded-xl bg-[#16161A] border border-[#26262E] text-[11px] text-[#E4E4E7] flex items-start gap-2">
                          <Scissors className="w-3.5 h-3.5 text-[#D9A05B] shrink-0 mt-0.5" />
                          <span className="line-clamp-2">
                            {entry.technicalSpecNote}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#26262E] flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={buildWhatsAppTurnAlertUrl(
                          entry,
                          details.globalPosition,
                          details.approxMinutes
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 hover:bg-[#22C55E] hover:text-[#0B0B0D] text-[#22C55E] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Avisar WhatsApp</span>
                      </a>

                      {onInspectClientHairSpec && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectClientHairSpec(entry.clientName)
                          }
                          className="min-h-[42px] px-3 py-2 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#D9A05B]" />
                          <span>Ficha Corte</span>
                        </button>
                      )}

                      {canManageThisChair && (
                        <div className="w-full flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleMoveToChair(entry.id)}
                            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#D9A05B] text-[#0B0B0D] text-xs font-bold cursor-pointer hover:bg-[#E5B26F]"
                          >
                            ✂️ Pasar a Silla
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCompleteWalkInService(entry)}
                            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#22C55E] text-[#0B0B0D] text-xs font-bold cursor-pointer hover:bg-[#16A34A]"
                          >
                            ✅ Completar (+Pts)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          MODO PANTALLA TV / SALA DE ESPERA (FULL-SCREEN HIGH CONTRAST DISPLAY)
         ===================================================================== */}
      {tvDisplayOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Modo Pantalla TV de Sala de Espera"
          className="fixed inset-0 z-50 bg-[#0B0B0D] text-[#F4F4F6] flex flex-col justify-between p-4 sm:p-8 lg:p-10 overflow-y-auto"
        >
          {/* Barra Superior TV */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b-2 border-[#26262E]">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#D9A05B] text-[#0B0B0D] flex items-center justify-center font-bold shadow-lg">
                <Tv className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
                  PANTALLA EN VIVO SALA DE ESPERA · SCRANTON, PA
                </div>
                <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold text-[#F4F4F6] tracking-wide">
                  {brandName}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="px-5 py-2.5 rounded-2xl bg-[#16161A] border border-[#26262E] text-right">
                <div className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
                  HORA LOCAL EST
                </div>
                <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#22C55E]">
                  {clockLabel}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseTv}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs sm:text-sm font-bold text-[#F4F4F6] flex items-center gap-2 cursor-pointer"
              >
                <X className="w-5 h-5 text-[#D9A05B]" />
                <span>Salir de Modo TV</span>
              </button>
            </div>
          </div>

          {/* Cuerpo Central TV: Mapa 2D Futurista en Vivo + En Silla Ahora + Próximos en Fila */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 my-6 flex-1">
            {/* Columna Izquierda (6 cols): MAPA 2D FUTURISTA EN VIVO + EN SILLA AHORA */}
            <div className="lg:col-span-6 bg-[#14151D] border-2 border-[#26262E] rounded-3xl p-5 sm:p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#26262E]">
                  <div className="flex items-center gap-3">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6] uppercase tracking-wider">
                      PLANO EN VIVO &amp; EN SILLA AHORA
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-xs font-mono-tabular font-bold text-[#22C55E]">
                    {chairs.filter((c) => c.status !== 'fuera').length} ESTACIONES ACTIVAS
                  </span>
                </div>

                {/* Mapa Arquitectónico 2D Futurista en Tiempo Real */}
                <FuturisticFloorPlan
                  mode="tv"
                  compact={true}
                  chairs={chairs.map((c) => {
                    const fallback = INITIAL_L_PRESET_COORDS[c.id] || {
                      x: 50,
                      y: 50,
                    };
                    return {
                      id: c.id,
                      number: c.number,
                      barberName: c.barberName,
                      nickname: c.nickname,
                      specialty: c.specialty,
                      status: c.status,
                      x: typeof c.x === 'number' ? c.x : fallback.x,
                      y: typeof c.y === 'number' ? c.y : fallback.y,
                    };
                  })}
                  zones={floorZones}
                />

                <div className="space-y-2.5">
                  {barberQueueStats.map((stat) => {
                    const isFree =
                      stat.chair.status === 'libre' && !stat.activeClientName;
                    const isOff = stat.chair.status === 'fuera';
                    return (
                      <div
                        key={stat.chair.id}
                        className={`p-4 sm:p-5 rounded-2xl bg-[#0B0B0D] border-2 flex items-center justify-between gap-4 ${
                          isFree
                            ? 'border-[#22C55E]'
                            : isOff
                            ? 'border-[#26262E] opacity-55'
                            : 'border-[#D9A05B]/70'
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-14 h-14 rounded-2xl bg-[#16161A] border border-[#D9A05B]/40 flex flex-col items-center justify-center shrink-0">
                            <span className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                              SILLA
                            </span>
                            <span className="font-mono-tabular text-lg font-bold text-[#D9A05B]">
                              #0{stat.chair.number}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="text-lg sm:text-xl font-bold text-[#F4F4F6] truncate">
                              {stat.chair.barberName}
                            </div>
                            <div className="text-xs sm:text-sm text-[#A1A1AA] truncate">
                              {stat.chair.specialty}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {isOff ? (
                            <span className="px-3.5 py-1.5 rounded-xl bg-[#ef4444]/15 text-[#ef4444] font-mono-tabular text-xs font-bold">
                              FUERA DE TURNO
                            </span>
                          ) : isFree ? (
                            <span className="px-4 py-2 rounded-xl bg-[#22C55E] text-[#0B0B0D] font-mono-tabular text-sm font-bold">
                              ¡SILLA LIBRE AHORA!
                            </span>
                          ) : (
                            <div>
                              <div className="text-xs font-mono-tabular text-[#D9A05B] uppercase">
                                ATENDIENDO A:
                              </div>
                              <div className="text-base sm:text-lg font-bold text-[#F4F4F6]">
                                {stat.activeClientName}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Columna Derecha (6 cols): PRÓXIMOS EN FILA + QR DINÁMICO EN LA ESQUINA */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="bg-[#16161A] border-2 border-[#26262E] rounded-3xl p-6 sm:p-8 flex-1 space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-[#26262E]">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#D9A05B] uppercase tracking-wider">
                    PRÓXIMOS EN FILA ({waitingEntries.length})
                  </h2>
                  <span className="text-xs font-mono-tabular text-[#A1A1AA]">
                    LLAMADO AUTOMÁTICO POR PANTALLA Y WHATSAPP
                  </span>
                </div>

                {waitingEntries.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <div className="font-display text-2xl font-bold text-[#22C55E]">
                      Sin clientes en espera
                    </div>
                    <p className="text-sm text-[#A1A1AA]">
                      Escanea el código QR inferior para tomar turno inmediato.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {waitingEntries.slice(0, 5).map((entry, idx) => {
                      const details = getWaitDetailsForTicket(entry, idx);
                      return (
                        <div
                          key={entry.id}
                          className={`p-4 sm:p-5 rounded-2xl bg-[#0B0B0D] border-2 flex items-center justify-between gap-4 ${
                            idx === 0
                              ? 'border-[#22C55E] shadow-[0_0_25px_rgba(34,197,94,0.2)]'
                              : 'border-[#26262E]'
                          }`}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div
                              className={`w-12 h-12 rounded-2xl font-mono-tabular text-lg font-bold flex items-center justify-center shrink-0 ${
                                idx === 0
                                  ? 'bg-[#22C55E] text-[#0B0B0D]'
                                  : 'bg-[#D9A05B] text-[#0B0B0D]'
                              }`}
                            >
                              #{details.globalPosition}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-lg sm:text-xl font-bold text-[#F4F4F6] truncate">
                                  {entry.clientName}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-[#16161A] border border-[#26262E] font-mono-tabular text-xs text-[#D9A05B]">
                                  {entry.ticketCode}
                                </span>
                              </div>
                              <div className="text-xs sm:text-sm text-[#A1A1AA] truncate">
                                Barbero: <strong className="text-[#D9A05B]">{entry.barberName}</strong> ·{' '}
                                {entry.serviceName}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="font-mono-tabular text-lg sm:text-xl font-bold text-[#22C55E]">
                              ~{details.approxMinutes} min
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#A1A1AA]">
                              {idx === 0 ? 'PRÓXIMO EN PASAR' : 'TIEMPO ESTIMADO'}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Esquina Inferior Derecha: Tarjeta de Código QR Dinámico para Escaneo en Sala */}
              <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#16161A] via-[#1C1C22] to-[#D9A05B]/20 border-2 border-[#D9A05B] flex flex-col sm:flex-row items-center justify-between gap-5">
                <div className="space-y-1.5 text-center sm:text-left">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#D9A05B] text-[#0B0B0D] font-mono-tabular text-xs font-bold">
                    <QrCode className="w-3.5 h-3.5" />
                    <span>ESCANEA Y ÚNETE A LA FILA DESDE TU CELULAR</span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F4F4F6]">
                    ¿Acabas de llegar a la barbería?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A1A1AA]">
                    Apunta la cámara de tu teléfono al código QR para elegir barbero, guardar tu Ficha Capilar y recibir alerta por WhatsApp.
                  </p>
                </div>

                <DynamicSvgQrCode value={qrJoinUrl} size={118} />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
