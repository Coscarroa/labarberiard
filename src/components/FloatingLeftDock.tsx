/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Host de Drawers Deslizables Superiores (Sin menú flotante lateral izquierdo):
 * Gestiona los 3 paneles deslizables accionados directamente desde los botones
 * de la barra de navegación superior (`PremiumHeader.tsx`):
 * 1. 'ficha': Mi Ficha Capilar Privada (Login con Teléfono + OTP WhatsApp, historial, puntos QR y propinas 1099)
 * 2. 'fila': Fila Virtual en Tiempo Real & Turnos sin Espera (Badge en vivo #2)
 * 3. 'beneficios': Beneficios & Espacios Patrocinados (Badge VIP)
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Gift,
  Lock,
  ShieldCheck,
  ArrowLeft,
  UserCheck,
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
import { CloseButton } from './ui/CloseButton';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useLanguage } from '../context/LanguageContext';
import { MembershipsModal } from './MembershipsModal';

export type FloatingDrawerTab = 'fila' | 'ficha' | 'beneficios' | null;

export const OPEN_TOP_DRAWER_EVENT = 'rd-open-top-navigation-drawer';
export const TOP_DRAWER_STATE_EVENT = 'rd-top-navigation-drawer-state';

export function triggerTopNavigationDrawer(tab: FloatingDrawerTab): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<FloatingDrawerTab>(OPEN_TOP_DRAWER_EVENT, { detail: tab })
  );
}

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

export const MY_TICKET_STORAGE_KEY = 'rd_scranton_my_walkin_ticket_id_v1';

export const DEFAULT_QUEUE_SNAPSHOT: WalkInQueueEntry[] = [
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

export function computeLiveQueueBadge(): {
  shortBadge: string;
  fullBadge: string;
  waitingCount: number;
  isMyTurnActive: boolean;
} {
  let queueEntries: WalkInQueueEntry[] = DEFAULT_QUEUE_SNAPSHOT;
  let myTicketId = 'wq-104';
  try {
    const saved = localStorage.getItem(STORAGE_KEYS_1099.WALK_IN_QUEUE);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        queueEntries = parsed;
      }
    }
    const ticket = localStorage.getItem(MY_TICKET_STORAGE_KEY);
    if (ticket) myTicketId = ticket;
  } catch {}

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
    shortBadge: `#${Math.max(1, waitingCount)}`,
    fullBadge: `${waitingCount} en fila`,
    waitingCount,
    isMyTurnActive: false,
  };
}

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
  const { t } = useLanguage();
  const [internalDrawer, setInternalDrawer] =
    useState<FloatingDrawerTab>(null);
  const [isMembershipsOpen, setIsMembershipsOpen] = useState(false);

  const activeDrawer =
    controlledDrawer !== undefined ? controlledDrawer : internalDrawer;

  const setActiveDrawer = (next: FloatingDrawerTab) => {
    if (onActiveDrawerChange) {
      onActiveDrawerChange(next);
    } else {
      setInternalDrawer(next);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<FloatingDrawerTab>(TOP_DRAWER_STATE_EVENT, {
          detail: next,
        })
      );
    }
  };

  const [queueBadgeInfo, setQueueBadgeInfo] = useState(() =>
    computeLiveQueueBadge()
  );

  useEffect(() => {
    const syncQueueBadge = () => {
      setQueueBadgeInfo(computeLiveQueueBadge());
    };

    window.addEventListener(WALKIN_QUEUE_SYNC_EVENT, syncQueueBadge);
    window.addEventListener('storage', syncQueueBadge);
    return () => {
      window.removeEventListener(WALKIN_QUEUE_SYNC_EVENT, syncQueueBadge);
      window.removeEventListener('storage', syncQueueBadge);
    };
  }, [activeDrawer]);

  // Escuchar eventos disparados desde los botones del menú superior (PremiumHeader)
  useEffect(() => {
    const handleOpenEvent = (event: Event) => {
      const custom = event as CustomEvent<FloatingDrawerTab>;
      const requestedTab = custom.detail;
      setActiveDrawer(requestedTab);
    };

    window.addEventListener(OPEN_TOP_DRAWER_EVENT, handleOpenEvent);
    return () => {
      window.removeEventListener(OPEN_TOP_DRAWER_EVENT, handleOpenEvent);
    };
  }, [onActiveDrawerChange]);

  // Cierre universal con tecla ESC y bloqueo de scroll del body mientras un Drawer esté abierto
  useEscapeKey(() => setActiveDrawer(null), Boolean(activeDrawer));

  // Cero botones flotantes laterales: sólo renderiza el Drawer deslizable cuando está activo
  if (!activeDrawer) return null;

  return (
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
                <Users strokeWidth={1.75} className="w-5 h-5 text-[#22C55E]" />
              )}
              {activeDrawer === 'ficha' && (
                <UserCheck
                  strokeWidth={1.75}
                  className="w-5 h-5 text-[#D9A05B]"
                />
              )}
              {activeDrawer === 'beneficios' && (
                <Gift strokeWidth={1.75} className="w-5 h-5 text-[#D9A05B]" />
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

            <CloseButton
              onClick={() => setActiveDrawer(null)}
              label="Cerrar"
              alwaysShowLabel
            />
          </div>
        </div>

        {/* Cuerpo Scrolleable del Drawer */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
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
              onClose={() => setActiveDrawer(null)}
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
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsMembershipsOpen(true)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-zinc-950 text-xs font-black flex items-center gap-2 shrink-0 cursor-pointer shadow-lg hover:brightness-110 transition-all"
                  >
                    <span>{t.memberships.triggerBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('ficha')}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D9A05B] text-[#090A0F] text-xs font-bold flex items-center gap-2 shrink-0 cursor-pointer hover:bg-[#E5B26F] transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Ver Mi QR VIP</span>
                  </button>
                </div>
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
        <MembershipsModal
          isOpen={isMembershipsOpen}
          onClose={() => setIsMembershipsOpen(false)}
          isAdminOrBarber={
            isStaffAuthenticated &&
            (staffRole === 'admin' || staffRole === 'barber')
          }
          onGoToBooking={() => setActiveDrawer(null)}
        />

        {/* Pie Fijo del Drawer: Botón "Volver al Mapa" + Botón "Cerrar" */}
        <div className="px-5 sm:px-7 py-3.5 bg-[#12131A]/95 backdrop-blur-xl border-t border-[#26262E] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveDrawer(null)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#090A0F] hover:bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center gap-2 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#D9A05B] shrink-0" />
            <span>Volver al Mapa y Reserva</span>
          </button>

          <CloseButton
            onClick={() => setActiveDrawer(null)}
            label="Cerrar"
            alwaysShowLabel
          />
        </div>
      </div>
    </div>
  );
};
