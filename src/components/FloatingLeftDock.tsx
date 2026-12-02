/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FloatingLeftDock: Menú Flotante Lateral Izquierdo (Glassmorphism) + Slide-Over Drawers
 * para LA BARBERÍA RD (Scranton, PA).
 *
 * Extrae los módulos secundarios del flujo vertical principal de "Inicio / Reservar":
 * 1. Fila Virtual & Turnos sin Espera (con badge en tiempo real: "Tu turno: #N" o "N en fila")
 * 2. Mi Ficha Capilar (Acceso Rápido con OTP WhatsApp, historial, puntos QR y propinas 1099)
 * 3. Beneficios & Espacios Patrocinados (Etiqueta "VIP / Ofertas" con tracking de impresiones/clics)
 *
 * Adaptación Móvil (< 768px):
 * - Barra horizontal rápida de 3 accesos táctiles debajo del Hero (exportada o integrada)
 * - Píldora flotante compacta desplegable en `bottom-20 left-3` encima del Bottom Tab Bar.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Sparkles,
  Gift,
  X,
  Lock,
  CheckCircle2,
  Clock,
  ChevronRight,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  WalkInQueueModule,
  QueueChairItem,
  QueueServiceItem,
} from './WalkInQueueModule';
import {
  ClientHairProfile,
  ClientAppointmentMatch,
} from './ClientHairProfile';
import { SponsoredShowcaseStrip } from './SponsoredMonetizationModule';
import { WALKIN_QUEUE_SYNC_EVENT } from './TvDisplayScreen';
import {
  ClientTechnicalHairSpec,
  STORAGE_KEYS_1099,
  WalkInQueueEntry,
} from '../types/operations1099';
import type { FloorZoneLabel } from './FuturisticFloorPlan';

export type FloatingDrawerTab = 'fila' | 'ficha' | 'beneficios' | null;

export interface FloatingLeftDockProps {
  brandName: string;
  chairs: QueueChairItem[];
  floorZones: FloorZoneLabel[];
  services: QueueServiceItem[];
  isStaffAuthenticated: boolean;
  staffRole?: 'admin' | 'barber' | 'tv_display';
  assignedChairId?: string;
  onAwardLoyaltyPoints?: (
    pointsDelta: number,
    description: string,
    clientName: string
  ) => void;
  clients: ClientTechnicalHairSpec[];
  authenticatedClientId: string | null;
  onAuthenticateClient: (clientId: string) => void;
  onLogoutClient: () => void;
  onRegisterNewClient: (newClient: ClientTechnicalHairSpec) => void;
  onUpdateClient: (updatedClient: ClientTechnicalHairSpec) => void;
  appointments?: ClientAppointmentMatch[];
  lastTryOnBooking?: {
    imageUrl: string;
    styleName: string;
  } | null;
  focusTriggerNonce?: number;
  onNavigateToStore?: () => void;
  activeDrawer?: FloatingDrawerTab;
  onActiveDrawerChange?: (drawer: FloatingDrawerTab) => void;
}

const MY_TICKET_STORAGE_KEY = 'rd_scranton_my_walkin_ticket_id_v1';

const DEFAULT_QUEUE_SNAPSHOT: WalkInQueueEntry[] = [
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
  },
];

/**
 * Icono SVG de Tarjeta de Perfil Capilar + Navaja con Destello Dorado
 */
const HairProfileCardSvg: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="2.5" y="4" width="19" height="16" rx="3" />
    <circle cx="8.5" cy="10.5" r="2.2" />
    <path d="M5.5 16.5c.8-1.8 2-2.6 3-2.6s2.2.8 3 2.6" />
    <path d="M14 9.5h4.5" />
    <path d="M14 13h3.5" />
    <path d="M18.5 5.5l.8 1.5 1.5.8-1.5.8-.8 1.5-.8-1.5-1.5-.8 1.5-.8.8-1.5z" />
  </svg>
);

export const FloatingLeftDock: React.FC<FloatingLeftDockProps> = ({
  brandName,
  chairs,
  floorZones,
  services,
  isStaffAuthenticated,
  staffRole,
  assignedChairId,
  onAwardLoyaltyPoints,
  clients,
  authenticatedClientId,
  onAuthenticateClient,
  onLogoutClient,
  onRegisterNewClient,
  onUpdateClient,
  appointments,
  lastTryOnBooking,
  focusTriggerNonce,
  onNavigateToStore,
  activeDrawer: controlledDrawer,
  onActiveDrawerChange,
}) => {
  const [internalDrawer, setInternalDrawer] =
    useState<FloatingDrawerTab>(null);
  const [mobileMenuExpanded, setMobileMenuExpanded] = useState(false);

  const activeDrawer =
    controlledDrawer !== undefined ? controlledDrawer : internalDrawer;

  const setActiveDrawer = (next: FloatingDrawerTab) => {
    if (onActiveDrawerChange) {
      onActiveDrawerChange(next);
    } else {
      setInternalDrawer(next);
    }
  };

  // Estado sincronizado en tiempo real de la Fila Virtual para el Badge en Vivo
  const [queueEntries, setQueueEntries] = useState<WalkInQueueEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS_1099.WALK_IN_QUEUE);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_QUEUE_SNAPSHOT;
  });

  const [myTicketId, setMyTicketId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(MY_TICKET_STORAGE_KEY) || 'wq-104';
    } catch {
      return 'wq-104';
    }
  });

  useEffect(() => {
    const syncQueueBadge = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEYS_1099.WALK_IN_QUEUE);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setQueueEntries(parsed);
          }
        }
        const ticket = localStorage.getItem(MY_TICKET_STORAGE_KEY);
        setMyTicketId(ticket || 'wq-104');
      } catch {}
    };

    window.addEventListener(WALKIN_QUEUE_SYNC_EVENT, syncQueueBadge);
    window.addEventListener('storage', syncQueueBadge);
    return () => {
      window.removeEventListener(WALKIN_QUEUE_SYNC_EVENT, syncQueueBadge);
      window.removeEventListener('storage', syncQueueBadge);
    };
  }, [activeDrawer]);

  // Cierre con tecla ESC y bloqueo de scroll de fondo cuando un Drawer está abierto
  useEffect(() => {
    if (!activeDrawer) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveDrawer(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeDrawer]);

  // Cálculo del estado en vivo de la fila y posición del usuario
  const queueBadgeInfo = useMemo(() => {
    const waitingList = queueEntries.filter((q) => q.status === 'en_fila');
    const waitingCount = waitingList.length;

    if (myTicketId) {
      const myWaitingIndex = waitingList.findIndex((q) => q.id === myTicketId);
      if (myWaitingIndex !== -1) {
        return {
          shortBadge: `#${myWaitingIndex + 1}`,
          fullBadge: `Tu turno: #${myWaitingIndex + 1}`,
          waitingCount,
          isMyTurnActive: true,
        };
      }
      const inChair = queueEntries.find(
        (q) => q.id === myTicketId && q.status === 'en_silla'
      );
      if (inChair) {
        return {
          shortBadge: 'SILLA',
          fullBadge: 'En Silla Ahora',
          waitingCount,
          isMyTurnActive: true,
        };
      }
    }

    return {
      shortBadge: `${waitingCount}`,
      fullBadge: `${waitingCount} en fila`,
      waitingCount,
      isMyTurnActive: false,
    };
  }, [queueEntries, myTicketId]);

  const authenticatedClient = useMemo(
    () => clients.find((c) => c.id === authenticatedClientId) || null,
    [clients, authenticatedClientId]
  );

  const handleOpenDrawer = (tab: FloatingDrawerTab) => {
    setActiveDrawer(activeDrawer === tab ? null : tab);
    setMobileMenuExpanded(false);
  };

  return (
    <>
      {/* =====================================================================
          1. BARRA HORIZONTAL RÁPIDA EN MÓVIL (< 768px) — DEBAJO DEL HERO
             Cómoda para el pulgar, cero obstrucción del mapa o formulario
         ===================================================================== */}
      <div
        aria-label="Accesos Rápidos de Fila, Mi Ficha y Beneficios"
        className="md:hidden grid grid-cols-3 gap-2.5"
      >
        <button
          type="button"
          onClick={() => handleOpenDrawer('fila')}
          className={`min-h-[60px] p-3 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
            activeDrawer === 'fila'
              ? 'bg-[#D9A05B] text-[#090A0F] border-[#D9A05B] font-bold shadow-lg'
              : 'bg-[#12131A]/95 text-[#F4F4F6] border-amber-500/25 hover:border-[#D9A05B]'
          }`}
        >
          <div className="flex items-center justify-between gap-1 w-full">
            <Users
              className={`w-4 h-4 shrink-0 ${
                activeDrawer === 'fila' ? 'text-[#090A0F]' : 'text-[#22C55E]'
              }`}
            />
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold leading-none ${
                activeDrawer === 'fila'
                  ? 'bg-[#090A0F] text-[#D9A05B]'
                  : queueBadgeInfo.isMyTurnActive
                  ? 'bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/40'
                  : 'bg-[#D9A05B]/20 text-[#D9A05B]'
              }`}
            >
              {queueBadgeInfo.fullBadge}
            </span>
          </div>
          <div className="text-xs font-bold leading-tight mt-2">
            Fila Virtual
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleOpenDrawer('ficha')}
          className={`min-h-[60px] p-3 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
            activeDrawer === 'ficha'
              ? 'bg-[#D9A05B] text-[#090A0F] border-[#D9A05B] font-bold shadow-lg'
              : 'bg-[#12131A]/95 text-[#F4F4F6] border-amber-500/25 hover:border-[#D9A05B]'
          }`}
        >
          <div className="flex items-center justify-between gap-1 w-full">
            <HairProfileCardSvg
              className={`w-4 h-4 shrink-0 ${
                activeDrawer === 'ficha' ? 'text-[#090A0F]' : 'text-[#D9A05B]'
              }`}
            />
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold leading-none ${
                activeDrawer === 'ficha'
                  ? 'bg-[#090A0F] text-[#D9A05B]'
                  : authenticatedClient
                  ? 'bg-[#22C55E]/20 text-[#22C55E]'
                  : 'bg-[#D9A05B]/15 text-[#D9A05B]'
              }`}
            >
              {authenticatedClient ? 'Activa' : 'OTP'}
            </span>
          </div>
          <div className="text-xs font-bold leading-tight mt-2">
            Mi Ficha Capilar
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleOpenDrawer('beneficios')}
          className={`min-h-[60px] p-3 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
            activeDrawer === 'beneficios'
              ? 'bg-[#D9A05B] text-[#090A0F] border-[#D9A05B] font-bold shadow-lg'
              : 'bg-[#12131A]/95 text-[#F4F4F6] border-amber-500/25 hover:border-[#D9A05B]'
          }`}
        >
          <div className="flex items-center justify-between gap-1 w-full">
            <Gift
              className={`w-4 h-4 shrink-0 ${
                activeDrawer === 'beneficios'
                  ? 'text-[#090A0F]'
                  : 'text-[#D9A05B]'
              }`}
            />
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold leading-none ${
                activeDrawer === 'beneficios'
                  ? 'bg-[#090A0F] text-[#D9A05B]'
                  : 'bg-[#D9A05B]/20 text-[#D9A05B]'
              }`}
            >
              VIP / Ofertas
            </span>
          </div>
          <div className="text-xs font-bold leading-tight mt-2">
            Beneficios VIP
          </div>
        </button>
      </div>

      {/* =====================================================================
          2. MENÚ FLOTANTE LATERAL IZQUIERDO (TABLET & ESCRITORIO >= 768px)
             Anclado en fixed left-4 top-1/2 -translate-y-1/2 z-40
             Glassmorphism oscuro con expansión suave en hover
         ===================================================================== */}
      <aside
        aria-label="Menú Flotante Lateral Izquierdo"
        className="hidden md:flex fixed left-4 top-1/2 -translate-y-1/2 z-40 flex-col gap-2.5 p-2 bg-[#12131A]/90 backdrop-blur-xl border border-amber-500/25 shadow-2xl rounded-2xl"
      >
        {/* BOTÓN 1: FILA VIRTUAL & TURNOS SIN ESPERA */}
        <button
          type="button"
          onClick={() => handleOpenDrawer('fila')}
          aria-expanded={activeDrawer === 'fila'}
          className={`group relative flex items-center gap-3 p-2.5 rounded-xl transition-all duration-200 cursor-pointer text-left ${
            activeDrawer === 'fila'
              ? 'bg-[#D9A05B] text-[#090A0F] shadow-[0_0_25px_rgba(217,160,91,0.35)]'
              : 'bg-[#090A0F]/70 text-[#F4F4F6] hover:bg-[#1A1C26] border border-transparent hover:border-[#D9A05B]/40'
          }`}
        >
          <div
            className={`relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              activeDrawer === 'fila'
                ? 'bg-[#090A0F]/15 text-[#090A0F]'
                : 'bg-[#14151D] text-[#22C55E] group-hover:text-[#D9A05B]'
            }`}
          >
            <Users className="w-5 h-5" />
            {/* Badge compacto siempre visible sobre el icono */}
            <span
              className={`absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold leading-none shadow-md ${
                activeDrawer === 'fila'
                  ? 'bg-[#090A0F] text-[#22C55E]'
                  : queueBadgeInfo.isMyTurnActive
                  ? 'bg-[#22C55E] text-[#090A0F]'
                  : 'bg-[#D9A05B] text-[#090A0F]'
              }`}
            >
              {queueBadgeInfo.shortBadge}
            </span>
          </div>

          {/* Etiqueta descriptiva que se expande suavemente al pasar el cursor */}
          <div className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[230px] group-hover:opacity-100 group-hover:pr-2 transition-all duration-200 whitespace-nowrap">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">
                Fila Virtual &amp; Turnos
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold ${
                  activeDrawer === 'fila'
                    ? 'bg-[#090A0F] text-[#22C55E]'
                    : 'bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/40'
                }`}
              >
                {queueBadgeInfo.fullBadge}
              </span>
            </div>
            <div
              className={`text-[11px] ${
                activeDrawer === 'fila' ? 'text-[#090A0F]/80' : 'text-[#A1A1AA]'
              }`}
            >
              {queueBadgeInfo.waitingCount} esperando · Únete sin espera
            </div>
          </div>
        </button>

        {/* BOTÓN 2: MI FICHA CAPILAR (ACCESO RÁPIDO OTP WHATSAPP) */}
        <button
          type="button"
          onClick={() => handleOpenDrawer('ficha')}
          aria-expanded={activeDrawer === 'ficha'}
          className={`group relative flex items-center gap-3 p-2.5 rounded-xl transition-all duration-200 cursor-pointer text-left ${
            activeDrawer === 'ficha'
              ? 'bg-[#D9A05B] text-[#090A0F] shadow-[0_0_25px_rgba(217,160,91,0.35)]'
              : 'bg-[#090A0F]/70 text-[#F4F4F6] hover:bg-[#1A1C26] border border-transparent hover:border-[#D9A05B]/40'
          }`}
        >
          <div
            className={`relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              activeDrawer === 'ficha'
                ? 'bg-[#090A0F]/15 text-[#090A0F]'
                : 'bg-[#14151D] text-[#D9A05B]'
            }`}
          >
            <HairProfileCardSvg className="w-5 h-5" />
            <span
              className={`absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-mono-tabular font-bold leading-none shadow-md ${
                activeDrawer === 'ficha'
                  ? 'bg-[#090A0F] text-[#D9A05B]'
                  : authenticatedClient
                  ? 'bg-[#22C55E] text-[#090A0F]'
                  : 'bg-[#D9A05B]/25 text-[#D9A05B] border border-[#D9A05B]/50'
              }`}
            >
              {authenticatedClient ? 'VIP' : 'OTP'}
            </span>
          </div>

          <div className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[230px] group-hover:opacity-100 group-hover:pr-2 transition-all duration-200 whitespace-nowrap">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">Mi Ficha Capilar</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular font-bold ${
                  activeDrawer === 'ficha'
                    ? 'bg-[#090A0F] text-[#D9A05B]'
                    : authenticatedClient
                    ? 'bg-[#22C55E]/20 text-[#22C55E]'
                    : 'bg-[#D9A05B]/15 text-[#D9A05B]'
                }`}
              >
                {authenticatedClient ? 'Sesión Activa' : 'Privado OTP'}
              </span>
            </div>
            <div
              className={`text-[11px] ${
                activeDrawer === 'ficha'
                  ? 'text-[#090A0F]/80'
                  : 'text-[#A1A1AA]'
              }`}
            >
              {authenticatedClient
                ? `${authenticatedClient.clientName} · ${authenticatedClient.pointsBalance} pts`
                : 'Medidas de corte, QR VIP y propinas 1099'}
            </div>
          </div>
        </button>

        {/* BOTÓN 3: BENEFICIOS & ESPACIOS PATROCINADOS */}
        <button
          type="button"
          onClick={() => handleOpenDrawer('beneficios')}
          aria-expanded={activeDrawer === 'beneficios'}
          className={`group relative flex items-center gap-3 p-2.5 rounded-xl transition-all duration-200 cursor-pointer text-left ${
            activeDrawer === 'beneficios'
              ? 'bg-[#D9A05B] text-[#090A0F] shadow-[0_0_25px_rgba(217,160,91,0.35)]'
              : 'bg-[#090A0F]/70 text-[#F4F4F6] hover:bg-[#1A1C26] border border-transparent hover:border-[#D9A05B]/40'
          }`}
        >
          <div
            className={`relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              activeDrawer === 'beneficios'
                ? 'bg-[#090A0F]/15 text-[#090A0F]'
                : 'bg-[#14151D] text-[#D9A05B]'
            }`}
          >
            <Gift className="w-5 h-5" />
            <span
              className={`absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-mono-tabular font-bold leading-none shadow-md ${
                activeDrawer === 'beneficios'
                  ? 'bg-[#090A0F] text-[#D9A05B]'
                  : 'bg-[#D9A05B] text-[#090A0F]'
              }`}
            >
              VIP
            </span>
          </div>

          <div className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[230px] group-hover:opacity-100 group-hover:pr-2 transition-all duration-200 whitespace-nowrap">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">
                Beneficios &amp; Alianza Local
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular font-bold ${
                  activeDrawer === 'beneficios'
                    ? 'bg-[#090A0F] text-[#D9A05B]'
                    : 'bg-[#D9A05B]/20 text-[#D9A05B]'
                }`}
              >
                VIP / Ofertas
              </span>
            </div>
            <div
              className={`text-[11px] ${
                activeDrawer === 'beneficios'
                  ? 'text-[#090A0F]/80'
                  : 'text-[#A1A1AA]'
              }`}
            >
              Café Cibao, Caballero Lab y Auto Detailing
            </div>
          </div>
        </button>
      </aside>

      {/* =====================================================================
          3. PÍLDORA FLOTANTE COMPACTA DESPLEGABLE EN MÓVIL (< 768px)
             Ubicada en bottom-20 left-3 encima de la barra de navegación móvil
         ===================================================================== */}
      <div className="md:hidden fixed bottom-20 left-3 z-40">
        {mobileMenuExpanded && (
          <div className="mb-2.5 w-72 p-2.5 rounded-2xl bg-[#12131A]/95 backdrop-blur-xl border border-amber-500/35 shadow-2xl space-y-2">
            <div className="flex items-center justify-between px-2 py-1 border-b border-[#26262E]">
              <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#D9A05B] font-bold">
                Accesos Rápidos · Dock
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuExpanded(false)}
                className="min-h-[32px] min-w-[32px] rounded-lg text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
                aria-label="Cerrar menú flotante móvil"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleOpenDrawer('fila')}
              className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B] flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-[#22C55E] shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#F4F4F6]">
                    Fila Virtual en Vivo
                  </div>
                  <div className="text-[10px] text-[#A1A1AA]">
                    Turnos sin cita y aviso WhatsApp
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[#22C55E]/20 text-[#22C55E] text-[10px] font-mono-tabular font-bold shrink-0">
                {queueBadgeInfo.fullBadge}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenDrawer('ficha')}
              className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B] flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <HairProfileCardSvg className="w-4 h-4 text-[#D9A05B] shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#F4F4F6]">
                    Mi Ficha Capilar
                  </div>
                  <div className="text-[10px] text-[#A1A1AA]">
                    Código OTP, medidas y propinas 1099
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[#D9A05B]/20 text-[#D9A05B] text-[10px] font-mono-tabular font-bold shrink-0">
                {authenticatedClient ? 'Activa' : 'OTP'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenDrawer('beneficios')}
              className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B] flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Gift className="w-4 h-4 text-[#D9A05B] shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#F4F4F6]">
                    Beneficios &amp; Ofertas
                  </div>
                  <div className="text-[10px] text-[#A1A1AA]">
                    Descuentos VIP en comercios aliados
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[#D9A05B]/20 text-[#D9A05B] text-[10px] font-mono-tabular font-bold shrink-0">
                VIP
              </span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMobileMenuExpanded((prev) => !prev)}
          aria-expanded={mobileMenuExpanded}
          aria-label="Abrir accesos rápidos de Fila Virtual, Mi Ficha y Beneficios"
          className="min-h-[48px] px-3.5 py-2 rounded-full bg-[#12131A]/95 backdrop-blur-xl border border-amber-500/40 shadow-2xl flex items-center gap-2 text-xs font-bold text-[#F4F4F6] cursor-pointer"
        >
          <Layers className="w-4 h-4 text-[#D9A05B] shrink-0" />
          <span>Fila &amp; VIP</span>
          <span className="px-2 py-0.5 rounded-full bg-[#22C55E] text-[#090A0F] font-mono-tabular text-[10px] font-bold">
            {queueBadgeInfo.fullBadge}
          </span>
        </button>
      </div>

      {/* =====================================================================
          4. PANEL DESLIZABLE IZQUIERDO (SLIDE-OVER DRAWER)
             Soporta cierre con tecla ESC, clic en el backdrop y botón X
         ===================================================================== */}
      {activeDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            activeDrawer === 'fila'
              ? 'Fila Virtual en Tiempo Real'
              : activeDrawer === 'ficha'
              ? 'Mi Ficha Capilar Privada'
              : 'Beneficios y Espacios Patrocinados'
          }
          className="fixed inset-0 z-50 flex justify-start bg-black/75 backdrop-blur-sm animate-fadeIn"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className={`relative w-full ${
              activeDrawer === 'beneficios' ? 'max-w-3xl' : 'max-w-2xl'
            } h-full bg-[#0E0F15] border-r border-amber-500/30 shadow-2xl flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera Fija del Drawer */}
            <div className="px-5 sm:px-7 py-4 bg-[#12131A]/95 backdrop-blur-xl border-b border-[#26262E] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#D9A05B]/15 border border-[#D9A05B]/40 text-[#D9A05B] flex items-center justify-center shrink-0">
                  {activeDrawer === 'fila' && (
                    <Users className="w-5 h-5 text-[#22C55E]" />
                  )}
                  {activeDrawer === 'ficha' && (
                    <HairProfileCardSvg className="w-5 h-5 text-[#D9A05B]" />
                  )}
                  {activeDrawer === 'beneficios' && (
                    <Gift className="w-5 h-5 text-[#D9A05B]" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F4F6] truncate">
                      {activeDrawer === 'fila' &&
                        'Fila Virtual & Turnos sin Espera'}
                      {activeDrawer === 'ficha' &&
                        'Mi Ficha Capilar & Billetera VIP'}
                      {activeDrawer === 'beneficios' &&
                        'Beneficios VIP & Alianzas Locales'}
                    </h2>

                    {activeDrawer === 'fila' && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#22C55E]/20 border border-[#22C55E]/40 text-[#22C55E] text-xs font-mono-tabular font-bold">
                        {queueBadgeInfo.fullBadge}
                      </span>
                    )}
                    {activeDrawer === 'ficha' && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#D9A05B]/15 border border-[#D9A05B]/40 text-[#D9A05B] text-xs font-mono-tabular font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>OTP WhatsApp</span>
                      </span>
                    )}
                    {activeDrawer === 'beneficios' && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#D9A05B]/20 text-[#D9A05B] text-xs font-mono-tabular font-bold">
                        VIP / Ofertas
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#A1A1AA] truncate">
                    {activeDrawer === 'fila' &&
                      'Anótate en tiempo real sin cita previa y recibe alerta por WhatsApp.'}
                    {activeDrawer === 'ficha' &&
                      'Tus medidas exactas de corte, historial, puntos QR y propinas directas 1099.'}
                    {activeDrawer === 'beneficios' &&
                      'Promociones exclusivas para clientes de La Barbería RD en Scranton, PA.'}
                  </p>
                </div>
              </div>

              {/* Selector rápido entre los 3 Drawers + Botón Cerrar */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:flex items-center gap-1 p-1 rounded-xl bg-[#090A0F] border border-[#26262E]">
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('fila')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      activeDrawer === 'fila'
                        ? 'bg-[#D9A05B] text-[#090A0F] font-bold'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                    }`}
                  >
                    Fila ({queueBadgeInfo.waitingCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('ficha')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      activeDrawer === 'ficha'
                        ? 'bg-[#D9A05B] text-[#090A0F] font-bold'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                    }`}
                  >
                    Mi Ficha
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('beneficios')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      activeDrawer === 'beneficios'
                        ? 'bg-[#D9A05B] text-[#090A0F] font-bold'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                    }`}
                  >
                    VIP
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B] text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Cerrar panel lateral (ESC)"
                  title="Cerrar panel (ESC)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Cuerpo Scrolleable del Drawer */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 space-y-6">
              {activeDrawer === 'fila' && (
                <WalkInQueueModule
                  brandName={brandName}
                  chairs={chairs}
                  floorZones={floorZones}
                  services={services}
                  isStaffAuthenticated={isStaffAuthenticated}
                  staffRole={staffRole}
                  assignedChairId={assignedChairId}
                  onAwardLoyaltyPoints={onAwardLoyaltyPoints}
                  onInspectClientHairSpec={() => {
                    setActiveDrawer('ficha');
                  }}
                />
              )}

              {activeDrawer === 'ficha' && (
                <ClientHairProfile
                  brandName={brandName}
                  chairs={chairs}
                  clients={clients}
                  authenticatedClientId={authenticatedClientId}
                  onAuthenticateClient={onAuthenticateClient}
                  onLogoutClient={onLogoutClient}
                  onRegisterNewClient={onRegisterNewClient}
                  onUpdateClient={onUpdateClient}
                  appointments={appointments}
                  lastTryOnBooking={lastTryOnBooking}
                  focusTriggerNonce={focusTriggerNonce}
                />
              )}

              {activeDrawer === 'beneficios' && (
                <div className="space-y-6">
                  <div className="p-5 rounded-2xl bg-[#14151D] border border-[#D9A05B]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#D9A05B] font-bold">
                        CLUB DE BENEFICIOS · LA BARBERÍA RD
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                        Presenta tu Ticket de Turno o QR VIP en Comercios Aliados
                      </h3>
                      <p className="text-xs text-[#A1A1AA]">
                        Cada beneficio registra impresiones y clics verificados en tiempo real.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('ficha')}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D9A05B] text-[#090A0F] text-xs font-bold flex items-center gap-2 shrink-0 cursor-pointer hover:bg-[#E5B26F] transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Ver Mi QR VIP</span>
                    </button>
                  </div>

                  <SponsoredShowcaseStrip
                    onNavigateInternal={() => {
                      setActiveDrawer(null);
                      if (onNavigateToStore) onNavigateToStore();
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
