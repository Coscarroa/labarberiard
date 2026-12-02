/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  BellRing,
  ShoppingBag,
  X,
  ChevronRight,
  Crown,
  PanelLeftClose,
  PanelLeftOpen,
  Lock,
  LogOut,
  ShieldCheck,
  UserCheck,
  Tv,
} from 'lucide-react';
import {
  BarberChairIcon,
  ScissorsCombIcon,
  StraightRazorMirrorIcon,
  ClipperCalendarIcon,
  BarberPoleIcon,
} from './BarberIcons';
import { ActiveSession } from '../types/auth';
import { CloseButton } from './ui/CloseButton';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';

export type NavSectionId =
  | 'cliente'
  | 'tryon'
  | 'perfil'
  | 'barbero'
  | 'admin'
  | 'tienda';

export interface ResponsiveNavbarProps {
  brandName: string;
  activeView: NavSectionId;
  onSelectView: (view: NavSectionId) => void;
  freeChairsCount: number;
  totalChairsCount: number;
  loyaltyPoints: number;
  vipTierName: string;
  cartTotalQty: number;
  watchedChairsCount: number;
  pushHistoryCount: number;
  activeSession: ActiveSession | null;
  onOpenStaffLoginModal: () => void;
  onLogoutStaff: () => void;
  onOpenLoyaltyModal: () => void;
  onOpenCartDrawer: () => void;
  onOpenPushHistoryModal: () => void;
  onSimulatePushNow: () => void;
  onJumpToBookingSection?: () => void;
  tvDisplayOpen?: boolean;
  onOpenTvDisplay?: () => void;
}

export const ResponsiveNavbar: React.FC<ResponsiveNavbarProps> = ({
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
  const { t } = useLanguage();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [tabletRailExpanded, setTabletRailExpanded] = useState(false);

  useEscapeKey(() => setMobileDrawerOpen(false), mobileDrawerOpen);

  const isBarberOrAdmin =
    activeSession?.role === 'barber' || activeSession?.role === 'admin';
  const isAdmin = activeSession?.role === 'admin';
  // RBAC Guard estricto: Pantalla TV solo visible en DOM para 'admin' y 'tv_display'
  const canAccessTvDisplay =
    activeSession?.role === 'admin' || activeSession?.role === 'tv_display';

  // Pestañas públicas siempre visibles + pestañas internas estrictamente filtradas por Rol (RBAC)
  const allNavItems: Array<{
    id: NavSectionId;
    label: string;
    shortLabel: string;
    description: string;
    visible: boolean;
    icon: React.FC<{ className?: string; active?: boolean }>;
  }> = [
    {
      id: 'cliente',
      label: t.nav.book,
      shortLabel: t.nav.book,
      description: 'Mapa de sillas en tiempo real y reserva en 3 pasos',
      visible: true,
      icon: BarberChairIcon,
    },
    {
      id: 'tryon',
      label: t.nav.tryOn,
      shortLabel: t.nav.tryOn,
      description: 'Espejo inteligente con tu rostro real',
      visible: true,
      icon: StraightRazorMirrorIcon,
    },
    {
      id: 'perfil',
      label: t.nav.profile,
      shortLabel: t.nav.profile,
      description: 'Ficha técnica de corte, puntos QR y propinas 1099',
      visible: true,
      icon: ClipperCalendarIcon,
    },
    {
      id: 'tienda',
      label: t.nav.catalog,
      shortLabel: t.nav.catalog,
      description: 'Cortes de autor y productos Caballero Lab',
      visible: true,
      icon: ScissorsCombIcon,
    },
    {
      id: 'barbero',
      label: t.nav.myChair,
      shortLabel: t.nav.myChair,
      description: 'Control de disponibilidad y agenda asignada',
      visible: isBarberOrAdmin,
      icon: ClipperCalendarIcon,
    },
    {
      id: 'admin',
      label: t.nav.admin,
      shortLabel: t.nav.admin,
      description: 'Usuarios RBAC, plano Drag & Drop y fiscalidad 1099',
      visible: isAdmin,
      icon: BarberPoleIcon,
    },
  ];

  const navItems = allNavItems.filter((item) => item.visible);

  const handleBookNowClick = () => {
    onSelectView('cliente');
    setMobileDrawerOpen(false);
    if (onJumpToBookingSection) {
      setTimeout(() => onJumpToBookingSection(), 60);
    }
  };

  return (
    <>
      {/* =====================================================================
          1. BARRA SUPERIOR ADAPTATIVA (PRIORIDAD AL NOMBRE DE MARCA COMPLETO)
         ===================================================================== */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#0B0B0D]/92 border-b border-[#26262E] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="min-h-[72px] py-2.5 flex items-center justify-between gap-3 lg:gap-4">
            {/* Izquierda: Bloque de Marca Completo (Cero Truncado, shrink-0, whitespace-nowrap) */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setTabletRailExpanded((prev) => !prev)}
                className="hidden md:flex lg:hidden min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-[#16161A] border border-[#26262E] text-[#D9A05B] hover:border-[#D9A05B] cursor-pointer shrink-0"
                aria-label="Alternar detalles del menú de tablet"
              >
                {tabletRailExpanded ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectView('cliente')}
                className="text-left group cursor-pointer shrink-0 whitespace-nowrap"
              >
                <div className="font-display text-base sm:text-lg lg:text-xl font-bold tracking-wide text-[#F4F4F6] group-hover:text-[#D9A05B] transition-colors whitespace-nowrap">
                  {brandName}
                </div>
                <div className="text-[11px] sm:text-xs text-zinc-400 whitespace-nowrap">
                  {t.brand.subtitle}
                </div>
              </button>
            </div>

            {/* Centro (Laptop/Escritorio >= 1024px): Navegación Principal Compacta */}
            <nav
              aria-label="Navegación Principal de Escritorio"
              className="hidden lg:flex items-center gap-1 p-1.5 rounded-2xl bg-[#16161A] border border-[#26262E] shrink-0"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id && !tvDisplayOpen;
                return (
                  <React.Fragment key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectView(item.id)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-[0_0_20px_rgba(217,160,91,0.3)] font-bold'
                          : 'text-[#A1A1AA] hover:text-[#F4F4F6] hover:bg-[#0B0B0D]/60'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" active={isActive} />
                      <span>{item.label}</span>
                    </button>

                    {/* Botón Pantalla TV ubicado junto a "Catálogo" (RBAC: solo admin y tv_display) */}
                    {item.id === 'tienda' && canAccessTvDisplay && (
                      <button
                        type="button"
                        onClick={() => onOpenTvDisplay?.()}
                        title="Abrir Pantalla TV de Sala de Espera"
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap border ${
                          tvDisplayOpen
                            ? 'bg-[#22C55E] text-[#090A0F] border-[#22C55E] shadow-[0_0_20px_rgba(34,197,94,0.35)] font-bold'
                            : 'bg-[#090A0F]/80 text-[#D9A05B] border-[#D9A05B]/45 hover:border-[#22C55E] hover:text-[#F4F4F6]'
                        }`}
                      >
                        <Tv className="w-4 h-4 shrink-0" />
                        <span>{t.nav.tvScreen}</span>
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
                  </React.Fragment>
                );
              })}
            </nav>

            {/* Derecha: Selector de Idioma (ES | EN | FR) + Indicadores + Carrito + Equipo */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Selector de Idioma Multilenguaje Global (ES | EN | FR) */}
              <LanguageSwitcher compact />

              {/* Indicador Compacto de Sillas Libres (Visible en Tablet/Escritorio >= 768px) */}
              <button
                type="button"
                onClick={() => onSelectView('cliente')}
                title="Ver mapa de sillas en tiempo real"
                className="hidden md:flex min-h-[40px] px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#22C55E]/40 hover:border-[#22C55E] items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
                </span>
                <span className="text-xs font-mono-tabular font-semibold text-[#F4F4F6]">
                  {freeChairsCount}/{totalChairsCount} {t.nav.freeChairs}
                </span>
              </button>

              {/* Badge VIP Compacto: Solo Icono de Corona + Puntos (Visible en Tablet/Escritorio >= 768px) */}
              <button
                type="button"
                onClick={onOpenLoyaltyModal}
                title={`Nivel VIP ${vipTierName} · ${loyaltyPoints} puntos`}
                className="hidden md:flex min-h-[40px] px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#D9A05B]/40 hover:border-[#D9A05B] text-xs font-mono-tabular text-[#F4F4F6] items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Crown className="w-4 h-4 text-[#D9A05B] shrink-0" />
                <span className="font-bold text-[#F4F4F6]">{loyaltyPoints}</span>
              </button>

              {/* Botón Carrito con Contador (Siempre visible en Móvil, Tablet y Escritorio) */}
              <button
                type="button"
                onClick={onOpenCartDrawer}
                title="Abrir carrito de productos"
                className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-mono-tabular text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <ShoppingBag className="w-4 h-4 text-[#D9A05B] shrink-0" />
                <span className="px-1.5 py-0.5 rounded-md bg-[#D9A05B] text-[#0B0B0D] font-bold text-[11px] leading-none">
                  {cartTotalQty}
                </span>
              </button>

              {/* Acceso Equipo Discreto (Candado + "Equipo") o Sesión Activa Staff */}
              {activeSession ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeSession.role === 'admin') {
                        onSelectView('admin');
                      } else if (activeSession.role === 'barber') {
                        onSelectView('barbero');
                      } else if (activeSession.role === 'tv_display') {
                        onOpenTvDisplay?.();
                      }
                    }}
                    title={`Sesión activa: ${activeSession.fullName}`}
                    className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#D9A05B]/15 border border-[#D9A05B] text-xs font-semibold text-[#D9A05B] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {activeSession.role === 'admin' ? (
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                    ) : activeSession.role === 'tv_display' ? (
                      <Tv className="w-4 h-4 shrink-0 text-[#22C55E]" />
                    ) : (
                      <UserCheck className="w-4 h-4 shrink-0" />
                    )}
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular uppercase font-bold ${
                        activeSession.role === 'tv_display'
                          ? 'bg-[#22C55E] text-[#090A0F]'
                          : 'bg-[#D9A05B] text-[#0B0B0D]'
                      }`}
                    >
                      {activeSession.role === 'admin'
                        ? 'Admin'
                        : activeSession.role === 'tv_display'
                        ? 'TV'
                        : 'Barbero'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onLogoutStaff}
                    title="Cerrar sesión de equipo"
                    className="min-h-[40px] min-w-[40px] px-2 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#ef4444] text-[#A1A1AA] hover:text-[#ef4444] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenStaffLoginModal}
                  title="Acceso interno para Barberos y Administración"
                  className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5 text-[#D9A05B] shrink-0" />
                  <span className="hidden md:inline lg:inline">Equipo</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* =====================================================================
            2. BARRA TÁCTIL COMPACTA PARA TABLETS (768px – 1023px)
           ===================================================================== */}
        <div className="hidden md:block lg:hidden border-t border-[#26262E] bg-[#121216]/95">
          <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto snap-x">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id && !tvDisplayOpen;
              return (
                <React.Fragment key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelectView(item.id)}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 shrink-0 snap-start cursor-pointer ${
                      isActive
                        ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-md font-bold'
                        : 'bg-[#16161A] text-[#A1A1AA] border border-[#26262E] hover:text-[#F4F4F6]'
                    }`}
                  >
                    <Icon className="w-4 h-4" active={isActive} />
                    <div className="text-left">
                      <div>{item.label}</div>
                      {tabletRailExpanded && (
                        <div
                          className={`text-[10px] font-normal ${
                            isActive ? 'text-[#0B0B0D]/80' : 'text-[#71717A]'
                          }`}
                        >
                          {item.description}
                        </div>
                      )}
                    </div>
                  </button>

                  {item.id === 'tienda' && canAccessTvDisplay && (
                    <button
                      type="button"
                      onClick={() => onOpenTvDisplay?.()}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 shrink-0 snap-start cursor-pointer border ${
                        tvDisplayOpen
                          ? 'bg-[#22C55E] text-[#090A0F] border-[#22C55E] shadow-md font-bold'
                          : 'bg-[#14151D] text-[#D9A05B] border-[#D9A05B]/45 hover:border-[#22C55E]'
                      }`}
                    >
                      <Tv className="w-4 h-4 shrink-0" />
                      <div className="text-left">
                        <div className="flex items-center gap-1.5">
                          <span>Pantalla TV</span>
                          <span className="px-1.5 py-0.5 rounded bg-[#22C55E]/15 text-[#22C55E] text-[9px] font-mono-tabular uppercase font-bold">
                            TV
                          </span>
                        </div>
                        {tabletRailExpanded && (
                          <div className="text-[10px] font-normal text-[#71717A]">
                            Sala de espera en pantalla completa
                          </div>
                        )}
                      </div>
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </header>

      {/* =====================================================================
          3. BARRA INFERIOR FIJA EN MÓVIL (BOTTOM TAB BAR ESTILO APP NATIVA < 768px)
         ===================================================================== */}
      <nav
        aria-label="Navegación Inferior Móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 backdrop-blur-xl bg-[#0B0B0D]/95 border-t border-[#26262E] px-2 py-1.5 safe-area-bottom shadow-[0_-10px_30px_rgba(0,0,0,0.65)]"
      >
        <div
          className={`grid ${
            canAccessTvDisplay ? 'grid-cols-6' : 'grid-cols-5'
          } gap-1 max-w-md mx-auto`}
        >
          <button
            type="button"
            onClick={handleBookNowClick}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeView === 'cliente' && !mobileDrawerOpen && !tvDisplayOpen
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <BarberChairIcon
              className="w-5 h-5"
              active={
                activeView === 'cliente' && !mobileDrawerOpen && !tvDisplayOpen
              }
            />
            <span className="text-[10px] leading-none">Reservar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView('tryon');
              setMobileDrawerOpen(false);
            }}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeView === 'tryon' && !mobileDrawerOpen && !tvDisplayOpen
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <StraightRazorMirrorIcon
              className="w-5 h-5"
              active={
                activeView === 'tryon' && !mobileDrawerOpen && !tvDisplayOpen
              }
            />
            <span className="text-[10px] leading-none">Try-On IA</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView('perfil');
              setMobileDrawerOpen(false);
            }}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeView === 'perfil' && !mobileDrawerOpen && !tvDisplayOpen
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <ClipperCalendarIcon
              className="w-5 h-5"
              active={
                activeView === 'perfil' && !mobileDrawerOpen && !tvDisplayOpen
              }
            />
            <span className="text-[10px] leading-none">Mi Ficha</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView('tienda');
              setMobileDrawerOpen(false);
            }}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeView === 'tienda' && !mobileDrawerOpen && !tvDisplayOpen
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <ScissorsCombIcon
              className="w-5 h-5"
              active={
                activeView === 'tienda' && !mobileDrawerOpen && !tvDisplayOpen
              }
            />
            <span className="text-[10px] leading-none">Catálogo</span>
          </button>

          {/* Botón Pantalla TV junto a Catálogo en Móvil (RBAC estricto: solo admin y tv_display) */}
          {canAccessTvDisplay && (
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                onOpenTvDisplay?.();
              }}
              className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer relative ${
                tvDisplayOpen
                  ? 'text-[#22C55E] bg-[#22C55E]/15 font-bold'
                  : 'text-[#D9A05B] hover:text-[#F4F4F6]'
              }`}
            >
              <span className="absolute top-1 right-1.5 w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              <Tv className="w-5 h-5" />
              <span className="text-[10px] leading-none whitespace-nowrap">
                Pantalla TV
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (activeSession) {
                setMobileDrawerOpen((prev) => !prev);
              } else {
                onOpenStaffLoginModal();
              }
            }}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              mobileDrawerOpen ||
              activeView === 'barbero' ||
              activeView === 'admin'
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            {activeSession ? (
              <BarberPoleIcon
                className="w-5 h-5"
                active={
                  mobileDrawerOpen ||
                  activeView === 'barbero' ||
                  activeView === 'admin'
                }
              />
            ) : (
              <Lock className="w-5 h-5 text-[#D9A05B]" />
            )}
            <span className="text-[10px] leading-none">
              {activeSession ? 'Equipo' : 'Acceso'}
            </span>
          </button>
        </div>
      </nav>

      {/* =====================================================================
          4. DRAWER MÓVIL PARA STAFF AUTENTICADO (BARBERO / ADMIN)
         ===================================================================== */}
      {mobileDrawerOpen && activeSession && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16161A] border-t-2 border-[#D9A05B] rounded-t-3xl p-5 pb-24 space-y-4 max-h-[82vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#26262E]">
              <div className="flex items-center gap-2.5">
                <BarberPoleIcon className="w-5 h-5 text-[#D9A05B]" active />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                    {activeSession.fullName}
                  </h3>
                  <p className="text-xs text-[#D9A05B] font-mono-tabular uppercase">
                    Rol:{' '}
                    {activeSession.role === 'admin'
                      ? 'Administrador'
                      : activeSession.role === 'tv_display'
                      ? 'Pantalla TV'
                      : 'Barbero'}
                  </p>
                </div>
              </div>
              <CloseButton
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onSelectView('cliente');
                }}
                label="Cerrar Vista"
                alwaysShowLabel
              />
            </div>

            <div className="space-y-2.5">
              {canAccessTvDisplay && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenTvDisplay?.();
                  }}
                  className="w-full min-h-[56px] p-4 rounded-2xl border border-[#22C55E]/50 bg-[#22C55E]/10 text-left flex items-center justify-between transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#22C55E]/20 text-[#22C55E] flex items-center justify-center">
                      <Tv className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#F4F4F6]">
                        Pantalla TV · Sala de Espera
                      </div>
                      <div className="text-xs text-[#A1A1AA]">
                        Proyección en vivo a pantalla completa
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#22C55E]" />
                </button>
              )}

              {isBarberOrAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectView('barbero');
                    setMobileDrawerOpen(false);
                  }}
                  className={`w-full min-h-[56px] p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    activeView === 'barbero'
                      ? 'bg-[#0B0B0D] border-2 border-[#D9A05B]'
                      : 'bg-[#0B0B0D]/80 border-[#26262E]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#D9A05B]/15 text-[#D9A05B] flex items-center justify-center">
                      <ClipperCalendarIcon className="w-5 h-5" active />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#F4F4F6]">
                        Módulo de Barberos · Mi Silla
                      </div>
                      <div className="text-xs text-[#A1A1AA]">
                        Disponibilidad en vivo y citas asignadas
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#D9A05B]" />
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectView('admin');
                    setMobileDrawerOpen(false);
                  }}
                  className={`w-full min-h-[56px] p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    activeView === 'admin'
                      ? 'bg-[#0B0B0D] border-2 border-[#D9A05B]'
                      : 'bg-[#0B0B0D]/80 border-[#26262E]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#D9A05B]/15 text-[#D9A05B] flex items-center justify-center">
                      <BarberPoleIcon className="w-5 h-5" active />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#F4F4F6]">
                        Módulo Admin &amp; Configuración General
                      </div>
                      <div className="text-xs text-[#A1A1AA]">
                        Gestión de Usuarios (CRUD), Mapa Drag &amp; Drop y Horarios
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#D9A05B]" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onLogoutStaff();
                  setMobileDrawerOpen(false);
                }}
                className="w-full min-h-[52px] p-4 rounded-2xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-left flex items-center justify-between cursor-pointer text-[#fca5a5]"
              >
                <div className="flex items-center gap-3">
                  <LogOut className="w-5 h-5 text-[#ef4444]" />
                  <span className="text-sm font-bold">Cerrar Sesión de Equipo</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
