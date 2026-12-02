/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Crown,
  ShoppingBag,
  ShieldCheck,
  LogOut,
  LogIn,
  Tv,
  Scissors,
} from 'lucide-react';
import {
  BarberChairIcon,
  StraightRazorMirrorIcon,
  ClipperCalendarIcon,
  ScissorsCombIcon,
} from './BarberIcons';
import { ActiveSession } from '../types/auth';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NavSectionId, ResponsiveNavbarProps } from './ResponsiveNavbar';

export type TopNavigationHubProps = ResponsiveNavbarProps;

/**
 * TopNavigationHub:
 * Rediseño de la zona de navegación y controles superiores en una estructura limpia de dos líneas:
 * - Cabecera compacta de Marca + Selector de Idioma (ES | EN | FR).
 * - LÍNEA 1: Cuadrícula equilibrada de ancho completo (grid-cols-2 lg:grid-cols-4 gap-3) con las
 *   4 tarjetas principales de navegación (Reservar, Try-On IA, Mi Ficha, Catálogo), icono SVG de barbería,
 *   título, micro-descripción de 1 línea y badge sutil.
 * - LÍNEA 2 (Alineada a la derecha): Barra compacta de utilidades y estado en tiempo real con los
 *   5 elementos de control: {availableChairs}/{totalChairs} Libres, 👑 Puntos VIP, 🛍️ Carrito,
 *   🛡️ ADMIN y Botón Salir / Login ([→).
 */
export const TopNavigationHub: React.FC<TopNavigationHubProps> = ({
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

  const isAdmin = activeSession?.role === 'admin';
  const isBarberOrAdmin =
    activeSession?.role === 'barber' || activeSession?.role === 'admin';
  const canAccessTvDisplay =
    activeSession?.role === 'admin' || activeSession?.role === 'tv_display';

  // Las 4 tarjetas principales de acción (Ancho uniforme 1fr en grid-cols-2 lg:grid-cols-4 gap-3)
  const primaryCards: Array<{
    id: NavSectionId;
    title: string;
    description: string;
    badge: string;
    icon: React.FC<{ className?: string; active?: boolean }>;
  }> = [
    {
      id: 'cliente',
      title: t.nav.book,
      description: t.nav.bookDesc,
      badge: t.nav.bookBadge,
      icon: BarberChairIcon,
    },
    {
      id: 'tryon',
      title: t.nav.tryOn,
      description: t.nav.tryOnDesc,
      badge: t.nav.tryOnBadge,
      icon: StraightRazorMirrorIcon,
    },
    {
      id: 'perfil',
      title: t.nav.profile,
      description: t.nav.profileDesc,
      badge: t.nav.profileBadge,
      icon: ClipperCalendarIcon,
    },
    {
      id: 'tienda',
      title: t.nav.catalog,
      description: t.nav.catalogDesc,
      badge: t.nav.catalogBadge,
      icon: ScissorsCombIcon,
    },
  ];

  // Al hacer clic en "2/5 Libres", navega a la vista principal y desplaza suavemente hacia el Mapa 2D
  const handleScrollTo2DMap = () => {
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

  // Al hacer clic en "🛡️ ADMIN", alterna la vista de administración/barberos (o abre login si no hay sesión)
  const handleAdminToggleClick = () => {
    if (!activeSession) {
      onOpenStaffLoginModal();
      return;
    }
    if (activeSession.role === 'admin') {
      if (activeView === 'admin') {
        onSelectView('barbero');
      } else {
        onSelectView('admin');
      }
    } else if (activeSession.role === 'barber') {
      if (activeView === 'barbero') {
        onSelectView('cliente');
      } else {
        onSelectView('barbero');
      }
    } else if (activeSession.role === 'tv_display') {
      onOpenTvDisplay?.();
    }
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#0B0B0D]/95 border-b border-zinc-800/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
        {/* Cabecera Superior Compacta: Identidad de Marca + Selector de Idioma ES | EN | FR */}
        <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-zinc-800/70">
          <button
            type="button"
            onClick={() => onSelectView('cliente')}
            className="text-left group cursor-pointer flex items-center gap-2.5 shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 group-hover:bg-amber-500 group-hover:text-zinc-950 transition-all">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <div className="font-display text-base sm:text-lg lg:text-xl font-bold tracking-wide text-zinc-100 group-hover:text-amber-400 transition-colors leading-tight">
                {brandName}
              </div>
              <div className="text-[11px] text-zinc-400 hidden sm:block">
                {t.brand.subtitle}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {/* Botón RBAC Mi Silla cuando un Admin o Barbero tiene sesión activa */}
            {isBarberOrAdmin && (
              <button
                type="button"
                onClick={() => onSelectView('barbero')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'barbero' && !tvDisplayOpen
                    ? 'bg-amber-500 text-zinc-950 border-amber-400 shadow-md'
                    : 'bg-[#14151B] text-zinc-300 border-zinc-800 hover:border-amber-500/40 hover:text-amber-300'
                }`}
              >
                <ClipperCalendarIcon
                  className="w-3.5 h-3.5"
                  active={activeView === 'barbero' && !tvDisplayOpen}
                />
                <span>{t.nav.myChair}</span>
              </button>
            )}

            {/* Botón RBAC Pantalla TV (Exclusivo para roles 'admin' y 'tv_display') */}
            {canAccessTvDisplay && (
              <button
                type="button"
                onClick={() => onOpenTvDisplay?.()}
                title="Abrir Modo Pantalla TV de Sala de Espera"
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                  tvDisplayOpen
                    ? 'bg-emerald-500 text-zinc-950 border-emerald-400 shadow-md'
                    : 'bg-[#14151B] text-amber-400 border-amber-500/40 hover:border-emerald-400 hover:text-zinc-100'
                }`}
              >
                <Tv className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.nav.tvScreen}</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-mono-tabular uppercase font-extrabold">
                  TV
                </span>
              </button>
            )}

            {/* Selector de Idioma Global (ES | EN | FR) */}
            <LanguageSwitcher compact />
          </div>
        </div>

        {/* ===================================================================
            LÍNEA 1: TARJETAS DE ACCIÓN PRINCIPAL (ANCHO COMPLETO 4 COLUMNAS)
           =================================================================== */}
        <nav
          aria-label="Navegación Principal de Tarjetas"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {primaryCards.map((card) => {
            const Icon = card.icon;
            const isActive = activeView === card.id && !tvDisplayOpen;

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectView(card.id)}
                className={`group relative w-full rounded-2xl p-3.5 sm:p-4 text-left transition-all duration-200 flex items-start gap-3 cursor-pointer ${
                  isActive
                    ? 'bg-amber-500 text-zinc-950 font-bold shadow-lg shadow-amber-500/20 border border-amber-400'
                    : 'bg-[#14151B]/90 hover:bg-[#1B1D26] border border-zinc-800 hover:border-amber-500/40 text-zinc-100'
                }`}
              >
                {/* Contenedor de Icono SVG de Barbería */}
                <div
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isActive
                      ? 'bg-zinc-950/15 text-zinc-950'
                      : 'bg-zinc-900/90 border border-zinc-800 text-amber-400 group-hover:border-amber-500/40'
                  }`}
                >
                  <Icon className="w-5 h-5" active={isActive} />
                </div>

                {/* Contenido: Título + Badge Sutil + Micro-descripción de 1 línea */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`font-display text-sm sm:text-base font-bold tracking-tight truncate ${
                        isActive ? 'text-zinc-950' : 'text-zinc-100'
                      }`}
                    >
                      {card.title}
                    </span>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-mono-tabular uppercase tracking-wider font-extrabold ${
                        isActive
                          ? 'bg-zinc-950/20 text-zinc-950'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
                      }`}
                    >
                      {card.badge}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] sm:text-xs mt-0.5 truncate ${
                      isActive
                        ? 'text-zinc-950/85 font-semibold'
                        : 'text-zinc-400 group-hover:text-zinc-300'
                    }`}
                  >
                    {card.description}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* ===================================================================
            LÍNEA 2: BARRA DE UTILIDADES ALINEADA A LA DERECHA (5 CONTROLES)
           =================================================================== */}
        <div className="flex justify-end items-center gap-2.5 flex-wrap mt-3">
          {/* 1. Indicador de Sillas Libres en Vivo (2/5 Libres) */}
          <button
            type="button"
            onClick={handleScrollTo2DMap}
            title={t.nav.scrollToMapHint}
            className="bg-[#111514] border border-emerald-500/30 hover:border-emerald-400/70 rounded-xl px-3.5 py-2 flex items-center gap-2 cursor-pointer transition-all"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="text-xs sm:text-sm font-mono-tabular font-bold text-zinc-100 whitespace-nowrap">
              {freeChairsCount}/{totalChairsCount} {t.nav.freeChairsLabel}
            </span>
          </button>

          {/* 2. Contador de Puntos VIP (👑 750) */}
          <button
            type="button"
            onClick={onOpenLoyaltyModal}
            title={`${t.nav.vipPointsTitle} (${vipTierName})`}
            className="bg-[#151417] border border-amber-500/30 hover:border-amber-400 rounded-xl px-3.5 py-2 flex items-center gap-2 cursor-pointer transition-all"
          >
            <Crown className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs sm:text-sm font-mono-tabular font-bold text-white whitespace-nowrap">
              {loyaltyPoints}
            </span>
          </button>

          {/* 3. Botón de Tienda / Carrito (🛍️ 0) */}
          <button
            type="button"
            onClick={onOpenCartDrawer}
            title={t.nav.cartTitle}
            className="bg-[#151417] border border-zinc-800 hover:border-amber-500/40 rounded-xl px-3 py-2 flex items-center gap-2 cursor-pointer transition-all"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="bg-amber-400 text-zinc-950 font-extrabold text-xs px-2 py-0.5 rounded-full font-mono-tabular leading-none">
              {cartTotalQty}
            </span>
          </button>

          {/* 4. Botón Panel Administrador (🛡️ ADMIN) */}
          <button
            type="button"
            onClick={handleAdminToggleClick}
            title={
              activeSession
                ? `${t.nav.adminTitle} (${activeSession.fullName})`
                : t.nav.adminTitle
            }
            className={`bg-[#1F1A12] border hover:bg-amber-500/20 rounded-xl px-3 py-1.5 flex items-center gap-2 cursor-pointer transition-all ${
              activeView === 'admin' || activeView === 'barbero'
                ? 'border-amber-400 ring-2 ring-amber-500/25'
                : 'border-amber-500/50'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="bg-amber-400 text-zinc-950 font-extrabold text-xs px-2.5 py-0.5 rounded-md tracking-wider uppercase font-mono-tabular">
              {isAdmin
                ? t.nav.adminBadge
                : activeSession?.role === 'barber'
                ? 'BARBER'
                : activeSession?.role === 'tv_display'
                ? 'TV'
                : t.nav.adminBadge}
            </span>
          </button>

          {/* 5. Botón de Acceso / Salir ([→) */}
          <button
            type="button"
            onClick={activeSession ? onLogoutStaff : onOpenStaffLoginModal}
            title={activeSession ? t.nav.signOutTitle : t.nav.signInTitle}
            aria-label={activeSession ? t.nav.signOutTitle : t.nav.signInTitle}
            className="bg-[#151417] border border-zinc-800 hover:border-red-500/50 hover:text-red-400 text-zinc-300 rounded-xl p-2.5 flex items-center justify-center cursor-pointer transition-all"
          >
            {activeSession ? (
              <LogOut className="w-4 h-4 shrink-0" />
            ) : (
              <LogIn className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
