/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Armchair,
  Sparkles,
  UserCheck,
  Scissors,
  Users,
  Gift,
  ShoppingBag,
  ChevronRight,
  Crown,
  Lock,
  LogOut,
  ShieldCheck,
  Tv,
  CalendarClock,
  SlidersHorizontal,
} from 'lucide-react';
import { BarberPoleIcon } from './BarberIcons';
import { ResponsiveNavbarProps, NavSectionId } from './ResponsiveNavbar';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import {
  triggerTopNavigationDrawer,
  TOP_DRAWER_STATE_EVENT,
  computeLiveQueueBadge,
  FloatingDrawerTab,
} from './FloatingLeftDock';
import { WALKIN_QUEUE_SYNC_EVENT } from './TvDisplayScreen';

export type PremiumHeaderProps = ResponsiveNavbarProps;

/**
 * PremiumHeader:
 * - Nivel 1: Identidad tipográfica "LA BARBERÍA RD" + Slogan a la izquierda,
 *   y controles superiores de estado/utilidad a la derecha (ES | EN | FR,
 *   2/5 Libres, 👑 750, 🛍️ 0, 🛡️ ADMIN / 🔒 Equipo y Salir).
 * - Nivel 2: Cuadrícula unificada y equilibrada de 6 botones únicos
 *   (grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 w-full) sin iconos ni
 *   funciones repetidas:
 *   1. Reservar (Armchair)
 *   2. Try-On IA (Sparkles)
 *   3. Mi Ficha [OTP] (UserCheck) -> Abre Slide-Over Drawer de Mi Ficha Capilar + OTP
 *   4. Catálogo (Scissors)
 *   5. Fila Virtual [#2] (Users) -> Abre Slide-Over Drawer de Fila Virtual en Tiempo Real
 *   6. Beneficios [VIP] (Gift) -> Abre Slide-Over Drawer de Beneficios & Patrocinadores
 */
export const PremiumHeader: React.FC<PremiumHeaderProps> = ({
  brandName,
  activeView,
  onSelectView,
  freeChairsCount,
  totalChairsCount,
  loyaltyPoints,
  vipTierName,
  cartTotalQty,
  activeSession,
  onOpenStaffLoginModal,
  onLogoutStaff,
  onOpenLoyaltyModal,
  onOpenCartDrawer,
  onJumpToBookingSection,
  tvDisplayOpen = false,
  onOpenTvDisplay,
}) => {
  const { headerT } = useLanguage();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeTopDrawer, setActiveTopDrawer] = useState<FloatingDrawerTab>(null);
  const [queueBadge, setQueueBadge] = useState(() => computeLiveQueueBadge());

  // Sincroniza el estado del Slide-Over Drawer abierto (Mi Ficha / Fila Virtual / Beneficios)
  useEffect(() => {
    const handleDrawerState = (event: Event) => {
      const custom = event as CustomEvent<FloatingDrawerTab>;
      setActiveTopDrawer(custom.detail ?? null);
    };
    window.addEventListener(TOP_DRAWER_STATE_EVENT, handleDrawerState);
    return () => window.removeEventListener(TOP_DRAWER_STATE_EVENT, handleDrawerState);
  }, []);

  // Sincroniza el badge en vivo (#2) de la Fila Virtual
  useEffect(() => {
    const syncQueue = () => setQueueBadge(computeLiveQueueBadge());
    syncQueue();
    window.addEventListener(WALKIN_QUEUE_SYNC_EVENT, syncQueue);
    window.addEventListener('storage', syncQueue);
    const interval = window.setInterval(syncQueue, 4000);
    return () => {
      window.removeEventListener(WALKIN_QUEUE_SYNC_EVENT, syncQueue);
      window.removeEventListener('storage', syncQueue);
      window.clearInterval(interval);
    };
  }, []);

  const isBarberOrAdmin =
    activeSession?.role === 'barber' || activeSession?.role === 'admin';
  const isAdmin = activeSession?.role === 'admin';
  const canAccessTvDisplay =
    activeSession?.role === 'admin' || activeSession?.role === 'tv_display';

  // Navega a una vista principal cerrando cualquier drawer lateral abierto
  const handleSelectMainView = (view: NavSectionId) => {
    triggerTopNavigationDrawer(null);
    onSelectView(view);
  };

  // Abre o cierra uno de los 3 Slide-Over Drawers unificados en la barra superior
  const handleToggleTopDrawer = (tab: Exclude<FloatingDrawerTab, null>) => {
    if (activeTopDrawer === tab) {
      triggerTopNavigationDrawer(null);
    } else {
      triggerTopNavigationDrawer(tab);
    }
  };

  // Al hacer clic en "🟢 2/5 Libres", navega a la vista principal y desplaza suavemente al Mapa 2D
  const handleScrollToLiveMap = () => {
    triggerTopNavigationDrawer(null);
    if (activeView !== 'cliente') {
      onSelectView('cliente');
    }
    setTimeout(() => {
      const mapEl = document.getElementById('live-2d-floor-map');
      if (mapEl) {
        mapEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (onJumpToBookingSection) {
        onJumpToBookingSection();
      }
    }, 60);
  };

  // 6 Botones Únicos del Menú Superior (Zero Icon & Zero Function Duplication)
  const primarySixButtons: Array<{
    key: string;
    label: string;
    tooltip: string;
    isActive: boolean;
    onClick: () => void;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    badge?: {
      text: string;
      variant: 'gold' | 'emerald';
    };
  }> = [
    {
      key: 'reservar',
      label: headerT.bentoCards.book.title,
      tooltip: headerT.bentoCards.book.subtitle,
      isActive: activeView === 'cliente' && !activeTopDrawer && !tvDisplayOpen,
      onClick: () => handleSelectMainView('cliente'),
      Icon: Armchair,
    },
    {
      key: 'tryon',
      label: headerT.bentoCards.tryOn.title,
      tooltip: headerT.bentoCards.tryOn.subtitle,
      isActive: activeView === 'tryon' && !activeTopDrawer && !tvDisplayOpen,
      onClick: () => handleSelectMainView('tryon'),
      Icon: Sparkles,
    },
    {
      key: 'mi-ficha',
      label: headerT.bentoCards.profile.title,
      tooltip: headerT.bentoCards.profile.subtitle,
      isActive:
        activeTopDrawer === 'ficha' ||
        (activeView === 'perfil' && !activeTopDrawer && !tvDisplayOpen),
      onClick: () => handleToggleTopDrawer('ficha'),
      Icon: UserCheck,
      badge: {
        text: headerT.bentoCards.profile.badge || 'OTP',
        variant: 'gold',
      },
    },
    {
      key: 'catalogo',
      label: headerT.bentoCards.catalog.title,
      tooltip: headerT.bentoCards.catalog.subtitle,
      isActive: activeView === 'tienda' && !activeTopDrawer && !tvDisplayOpen,
      onClick: () => handleSelectMainView('tienda'),
      Icon: Scissors,
    },
    {
      key: 'fila-virtual',
      label: headerT.bentoCards.queue.title,
      tooltip: headerT.bentoCards.queue.subtitle,
      isActive: activeTopDrawer === 'fila',
      onClick: () => handleToggleTopDrawer('fila'),
      Icon: Users,
      badge: {
        text: queueBadge.shortBadge,
        variant: 'emerald',
      },
    },
    {
      key: 'beneficios',
      label: headerT.bentoCards.perks.title,
      tooltip: headerT.bentoCards.perks.subtitle,
      isActive: activeTopDrawer === 'beneficios',
      onClick: () => handleToggleTopDrawer('beneficios'),
      Icon: Gift,
      badge: {
        text: headerT.bentoCards.perks.badge || 'VIP',
        variant: 'gold',
      },
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#0B0B0D]/95 border-b border-[#26262E] transition-all">
        {/* Cinta Superior Barber Pole */}
        <div
          className="h-1 w-full barber-pole-rule shrink-0"
          aria-hidden="true"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5">
          {/* =================================================================
              FILA 1 (SUPERIOR): MARCA Y SLOGAN A LA IZQUIERDA
              + PÍLDORAS DE ESTADO Y UTILIDAD A LA DERECHA
             ================================================================= */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            {/* Izquierda: Nombre de la Barbería y Slogan */}
            <button
              type="button"
              onClick={() => handleSelectMainView('cliente')}
              className="text-left group cursor-pointer shrink-0 whitespace-nowrap"
            >
              <div className="font-display text-xl sm:text-2xl lg:text-[27px] font-bold tracking-wider text-[#F4F4F6] group-hover:text-[#D9A05B] transition-colors leading-tight whitespace-nowrap">
                {brandName}
              </div>
              <div className="text-xs sm:text-sm text-zinc-400 group-hover:text-zinc-300 transition-colors tracking-wide mt-0.5 whitespace-nowrap">
                {headerT.subtitle}
              </div>
            </button>

            {/* Derecha (Fila 1): Selector ES | EN | FR + 4 Píldoras de Utilidad (🟢 2/5 Libres, 👑 750, 🛍️ 0, 🛡️ ADMIN / 🔒 Equipo) */}
            <div className="flex items-center justify-end gap-2 flex-wrap">
              {/* 1. Selector de Idioma Global (ES | EN | FR) */}
              <LanguageSwitcher compact />

              {/* 2. Indicador de Sillas Libres en Vivo (2/5 Libres) */}
              <button
                type="button"
                onClick={handleScrollToLiveMap}
                title={headerT.utilities.freeChairsHint}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#16161A] border border-[#22C55E]/40 hover:border-[#22C55E] flex items-center gap-2 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
                </span>
                <span className="text-xs font-mono-tabular font-bold text-[#F4F4F6]">
                  {freeChairsCount}/{totalChairsCount}{' '}
                  {headerT.utilities.freeChairs}
                </span>
              </button>

              {/* 3. Badge VIP Compacto: Corona + Puntos (750) */}
              <button
                type="button"
                onClick={onOpenLoyaltyModal}
                title={`Nivel VIP ${vipTierName} · ${loyaltyPoints} puntos`}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#16161A] border border-[#D9A05B]/40 hover:border-[#D9A05B] text-xs font-mono-tabular text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Crown className="w-4 h-4 text-[#D9A05B] shrink-0" strokeWidth={1.75} />
                <span className="font-bold text-[#F4F4F6]">{loyaltyPoints}</span>
              </button>

              {/* 4. Botón Carrito con Contador (0) */}
              <button
                type="button"
                onClick={onOpenCartDrawer}
                title={headerT.utilities.cartHint}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-mono-tabular text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <ShoppingBag className="w-4 h-4 text-[#D9A05B] shrink-0" strokeWidth={1.75} />
                <span className="px-1.5 py-0.5 rounded-md bg-[#D9A05B] text-[#0B0B0D] font-bold text-[11px] leading-none">
                  {cartTotalQty}
                </span>
              </button>

              {/* 5. Sesión Activa Staff (🛡️ ADMIN) + Botón Salir ([→), o Acceso Equipo */}
              {activeSession ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerTopNavigationDrawer(null);
                      if (activeSession.role === 'admin') {
                        onSelectView('admin');
                      } else if (activeSession.role === 'barber') {
                        onSelectView('barbero');
                      } else if (activeSession.role === 'tv_display') {
                        onOpenTvDisplay?.();
                      }
                    }}
                    title={`Sesión activa: ${activeSession.fullName}`}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#D9A05B]/15 border border-[#D9A05B] text-xs font-semibold text-[#D9A05B] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular uppercase font-bold ${
                        activeSession.role === 'tv_display'
                          ? 'bg-[#22C55E] text-[#090A0F]'
                          : 'bg-[#D9A05B] text-[#0B0B0D]'
                      }`}
                    >
                      {activeSession.role === 'admin'
                        ? 'ADMIN'
                        : activeSession.role === 'tv_display'
                        ? 'TV'
                        : 'BARBERO'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onLogoutStaff}
                    title={headerT.utilities.signOutHint}
                    aria-label={headerT.utilities.signOutHint}
                    className="min-h-[38px] min-w-[38px] px-2.5 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#ef4444] text-[#A1A1AA] hover:text-[#ef4444] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenStaffLoginModal}
                  title={headerT.utilities.staffLoginHint}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5 text-[#D9A05B] shrink-0" strokeWidth={1.75} />
                  <span>{headerT.utilities.staffLogin}</span>
                </button>
              )}
            </div>
          </div>

          {/* =================================================================
              FILA 2 (INFERIOR): CUADRÍCULA EQUILIBRADA DE 6 BOTONES ÚNICOS
              (Reservar, Try-On IA, Mi Ficha [OTP], Catálogo, Fila Virtual [#2], Beneficios [VIP])
             ================================================================= */}
          <nav
            aria-label="Navegación Principal Unificada"
            className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 w-full"
          >
            {primarySixButtons.map((btn) => {
              const Icon = btn.Icon;
              return (
                <div key={btn.key} className="relative group w-full">
                  <button
                    type="button"
                    onClick={btn.onClick}
                    title={btn.tooltip}
                    aria-label={`${btn.label}: ${btn.tooltip}`}
                    aria-pressed={btn.isActive}
                    className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-all flex items-center justify-between gap-2 cursor-pointer whitespace-nowrap ${
                      btn.isActive
                        ? 'bg-amber-400 text-zinc-950 font-bold shadow-md shadow-amber-500/20 border border-amber-300'
                        : 'bg-[#14151B] hover:bg-[#1C1E26] border border-zinc-800/90 hover:border-amber-500/40 text-zinc-200 font-semibold'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        strokeWidth={1.75}
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          btn.isActive ? 'text-zinc-950' : 'text-amber-400'
                        }`}
                      />
                      <span className="truncate">{btn.label}</span>
                    </span>

                    {btn.badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular uppercase font-bold leading-none shrink-0 ${
                          btn.badge.variant === 'emerald'
                            ? btn.isActive
                              ? 'bg-zinc-950 text-emerald-400'
                              : 'bg-emerald-500 text-zinc-950'
                            : btn.isActive
                            ? 'bg-zinc-950 text-amber-400'
                            : 'bg-amber-400 text-zinc-950'
                        }`}
                      >
                        {btn.badge.text}
                      </span>
                    )}
                  </button>

                  {/* Tooltip Flotante al pasar el cursor */}
                  <div
                    role="tooltip"
                    className="hidden sm:block pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50 w-max max-w-[240px] px-3 py-1.5 rounded-xl bg-[#0B0B0D]/95 border border-amber-500/40 text-[#F4F4F6] text-[11px] font-medium text-center shadow-2xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:scale-100 transition-all duration-150"
                  >
                    {btn.tooltip}
                    <span
                      className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#0B0B0D] border-l border-t border-amber-500/40"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              );
            })}
          </nav>

          {/* Barra compacta RBAC exclusiva cuando hay sesión de Staff activa (Pantalla TV, Mi Silla, Admin) */}
          {(canAccessTvDisplay || isBarberOrAdmin || isAdmin) && (
            <div className="mt-2 flex items-center justify-end gap-2 flex-wrap">
              {canAccessTvDisplay && (
                <button
                  type="button"
                  onClick={() => {
                    triggerTopNavigationDrawer(null);
                    onOpenTvDisplay?.();
                  }}
                  title="Proyectar turnos y música en Pantalla TV de Sala de Espera"
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                    tvDisplayOpen
                      ? 'bg-[#22C55E] text-[#090A0F] border-[#22C55E] font-bold'
                      : 'bg-[#14151B] text-[#D9A05B] border-zinc-800 hover:border-[#22C55E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Tv className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{headerT.utilities.tvScreen}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular uppercase font-bold leading-none ${
                      tvDisplayOpen
                        ? 'bg-[#090A0F] text-[#22C55E]'
                        : 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                    }`}
                  >
                    TV
                  </span>
                </button>
              )}

              {isBarberOrAdmin && (
                <button
                  type="button"
                  onClick={() => handleSelectMainView('barbero')}
                  title="Control de disponibilidad en vivo y agenda de tu estación"
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                    activeView === 'barbero' && !activeTopDrawer && !tvDisplayOpen
                      ? 'bg-amber-400 text-zinc-950 border-amber-300 font-bold'
                      : 'bg-[#14151B] text-zinc-300 border-zinc-800 hover:border-amber-500/40 hover:text-white'
                  }`}
                >
                  <CalendarClock className="w-3.5 h-3.5 shrink-0 text-amber-400" strokeWidth={1.75} />
                  <span>{headerT.utilities.myChair}</span>
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleSelectMainView('admin')}
                  title="Usuarios RBAC, plano 2D Drag & Drop, catálogo y configuración"
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                    activeView === 'admin' && !activeTopDrawer && !tvDisplayOpen
                      ? 'bg-amber-400 text-zinc-950 border-amber-300 font-bold'
                      : 'bg-[#14151B] text-zinc-300 border-zinc-800 hover:border-amber-500/40 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-amber-400" strokeWidth={1.75} />
                  <span>Admin</span>
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Drawer Móvil opcional para Staff autenticado */}
      {mobileDrawerOpen && activeSession && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16161A] border-t-2 border-[#D9A05B] rounded-t-3xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#26262E]">
              <div className="flex items-center gap-2.5">
                <BarberPoleIcon className="w-5 h-5 text-[#D9A05B]" active />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                    {activeSession.fullName}
                  </h3>
                  <p className="text-xs text-[#D9A05B] font-mono-tabular uppercase">
                    Rol: {activeSession.role}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-xs text-[#F4F4F6] flex items-center gap-1 cursor-pointer"
              >
                <span>Cerrar</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
