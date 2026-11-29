/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  BellRing,
  ShoppingBag,
  Sparkles,
  X,
  ChevronRight,
  Crown,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import {
  BarberChairIcon,
  ScissorsCombIcon,
  StraightRazorMirrorIcon,
  ClipperCalendarIcon,
  BarberPoleIcon,
} from './BarberIcons';

export type NavSectionId = 'cliente' | 'tryon' | 'barbero' | 'admin' | 'tienda';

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
  onOpenLoyaltyModal: () => void;
  onOpenCartDrawer: () => void;
  onOpenPushHistoryModal: () => void;
  onSimulatePushNow: () => void;
  onJumpToBookingSection?: () => void;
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
  watchedChairsCount,
  pushHistoryCount,
  onOpenLoyaltyModal,
  onOpenCartDrawer,
  onOpenPushHistoryModal,
  onSimulatePushNow,
  onJumpToBookingSection,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [tabletRailExpanded, setTabletRailExpanded] = useState(false);

  const navItems: Array<{
    id: NavSectionId;
    label: string;
    shortLabel: string;
    description: string;
    icon: React.FC<{ className?: string; active?: boolean }>;
  }> = [
    {
      id: 'cliente',
      label: 'Mapa & Reservas',
      shortLabel: 'Mapa',
      description: 'Plano interactivo de sillas y reservas',
      icon: BarberChairIcon,
    },
    {
      id: 'tryon',
      label: 'Prueba Virtual IA',
      shortLabel: 'Prueba IA',
      description: 'Espejo inteligente con fotos reales',
      icon: StraightRazorMirrorIcon,
    },
    {
      id: 'tienda',
      label: 'Catálogo & Grooming',
      shortLabel: 'Catálogo',
      description: 'Cortes de autor y productos Caballero Lab',
      icon: ScissorsCombIcon,
    },
    {
      id: 'barbero',
      label: 'Agenda Barberos',
      shortLabel: 'Barberos',
      description: 'Disponibilidad en vivo y avisos WhatsApp',
      icon: ClipperCalendarIcon,
    },
    {
      id: 'admin',
      label: 'Admin & Semana',
      shortLabel: 'Admin',
      description: 'Calendario semanal y catálogo CRUD',
      icon: BarberPoleIcon,
    },
  ];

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
          1. BARRA SUPERIOR ADAPTATIVA (GLASSMORPHISM EN LAPTOP/TABLET + COMPACTA EN MÓVIL)
         ===================================================================== */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#0B0B0D]/90 border-b border-[#26262E] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="min-h-[68px] py-2.5 flex items-center justify-between gap-3">
            {/* Izquierda: Botón Rail Tablet + Logo + Indicador de Sillas Libres en Vivo */}
            <div className="flex items-center gap-3 min-w-0">
              {/* Botón para expandir Sidebar Rail en Tablets (641px - 1024px) */}
              <button
                type="button"
                onClick={() => setTabletRailExpanded((prev) => !prev)}
                className="hidden md:flex lg:hidden min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#16161A] border border-[#26262E] text-[#D9A05B] hover:border-[#D9A05B] cursor-pointer"
                aria-label="Alternar menú lateral de tablet"
              >
                {tabletRailExpanded ? (
                  <PanelLeftClose className="w-5 h-5" />
                ) : (
                  <PanelLeftOpen className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectView('cliente')}
                className="text-left group cursor-pointer min-w-0"
              >
                <div className="font-display text-lg sm:text-xl md:text-2xl font-bold tracking-wider text-[#F4F4F6] group-hover:text-[#D9A05B] transition-colors truncate">
                  {brandName}
                </div>
                <div className="text-[10px] sm:text-[11px] text-[#A1A1AA] hidden sm:block truncate">
                  Sastrería Capilar Dominicana · Precisión Quirúrgica
                </div>
              </button>

              {/* Indicador Dinámico en Vivo: 🟢 X Sillas Libres */}
              <button
                type="button"
                onClick={onSimulatePushNow}
                title="Toca para probar notificación Push de Silla Libre"
                className="min-h-[38px] sm:min-h-[42px] px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#22C55E]/40 hover:border-[#22C55E] flex items-center gap-2 shrink-0 cursor-pointer transition-all"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22C55E]" />
                </span>
                <span className="text-xs font-mono-tabular font-semibold text-[#F4F4F6]">
                  {freeChairsCount}{' '}
                  <span className="hidden sm:inline">
                    {freeChairsCount === 1 ? 'Silla Libre' : 'Sillas Libres'}
                  </span>
                  <span className="sm:hidden">Libres</span>
                </span>
              </button>
            </div>

            {/* Centro (Solo Laptop/Escritorio > 1024px): Enlaces con Iconos SVG de Barbería y Píldora Dorada Activa */}
            <nav
              aria-label="Navegación Principal de Escritorio"
              className="hidden lg:flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#16161A] border border-[#26262E]"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectView(item.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-[0_0_20px_rgba(217,160,91,0.35)]'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F6] hover:bg-[#0B0B0D]/60'
                    }`}
                  >
                    <Icon className="w-4 h-4" active={isActive} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Derecha: Acciones Rápidas (VIP, Carrito, Push y CTA "Reservar Turno") */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Botón Historial Push */}
              <button
                type="button"
                onClick={onOpenPushHistoryModal}
                title="Monitor de Notificaciones Web Push"
                className="hidden sm:flex min-h-[44px] px-3 py-2 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-mono-tabular text-[#D9A05B] items-center gap-1.5 cursor-pointer"
              >
                <BellRing className="w-4 h-4" />
                <span>{watchedChairsCount}</span>
              </button>

              {/* Botón Nivel VIP */}
              <button
                type="button"
                onClick={onOpenLoyaltyModal}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#16161A] border border-[#D9A05B]/40 hover:border-[#D9A05B] text-xs font-mono-tabular text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-4 h-4 text-[#D9A05B]" />
                <span className="hidden md:inline font-semibold text-[#D9A05B]">
                  {vipTierName}
                </span>
                <span className="font-bold">{loyaltyPoints}</span>
              </button>

              {/* Botón Carrito Grooming */}
              <button
                type="button"
                onClick={onOpenCartDrawer}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-mono-tabular text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#D9A05B]" />
                <span className="px-1.5 py-0.5 rounded-md bg-[#D9A05B] text-[#0B0B0D] font-bold text-[11px]">
                  {cartTotalQty}
                </span>
              </button>

              {/* CTA Destacado en Laptop/Tablet: "Reservar Turno" */}
              <button
                type="button"
                onClick={handleBookNowClick}
                className="hidden sm:flex min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold items-center gap-2 shadow-lg cursor-pointer transition-all"
              >
                <ClipperCalendarIcon className="w-4 h-4" active />
                <span>Reservar Turno</span>
              </button>
            </div>
          </div>
        </div>

        {/* =====================================================================
            2. BARRA TÁCTIL / SIDEBAR RAIL PARA TABLETS (641px – 1024px)
           ===================================================================== */}
        <div className="hidden md:block lg:hidden border-t border-[#26262E] bg-[#121216]/95">
          <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto snap-x">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2.5 shrink-0 snap-start cursor-pointer ${
                    isActive
                      ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-md font-bold'
                      : 'bg-[#16161A] text-[#A1A1AA] border border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Icon className="w-5 h-5" active={isActive} />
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
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {/* Acceso 1: Inicio / Mapa en Vivo (Silla Clásica) */}
          <button
            type="button"
            onClick={() => {
              onSelectView('cliente');
              setMobileDrawerOpen(false);
            }}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeView === 'cliente' && !mobileDrawerOpen
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <BarberChairIcon
              className="w-5 h-5"
              active={activeView === 'cliente' && !mobileDrawerOpen}
            />
            <span className="text-[10px] leading-none">Mapa</span>
          </button>

          {/* Acceso 2: Prueba Virtual IA (Navaja Barbera / Espejo) */}
          <button
            type="button"
            onClick={() => {
              onSelectView('tryon');
              setMobileDrawerOpen(false);
            }}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeView === 'tryon' && !mobileDrawerOpen
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <StraightRazorMirrorIcon
              className="w-5 h-5"
              active={activeView === 'tryon' && !mobileDrawerOpen}
            />
            <span className="text-[10px] leading-none">Prueba IA</span>
          </button>

          {/* Acceso 3: Reservas y Calendario (Máquina Clipper) */}
          <button
            type="button"
            onClick={handleBookNowClick}
            className="min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer bg-[#D9A05B] text-[#0B0B0D] font-bold shadow-[0_0_15px_rgba(217,160,91,0.4)]"
          >
            <ClipperCalendarIcon className="w-5 h-5" active />
            <span className="text-[10px] leading-none">Reservar</span>
          </button>

          {/* Acceso 4: Catálogo & Grooming (Tijeras y Peine) */}
          <button
            type="button"
            onClick={() => {
              onSelectView('tienda');
              setMobileDrawerOpen(false);
            }}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeView === 'tienda' && !mobileDrawerOpen
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <ScissorsCombIcon
              className="w-5 h-5"
              active={activeView === 'tienda' && !mobileDrawerOpen}
            />
            <span className="text-[10px] leading-none">Catálogo</span>
          </button>

          {/* Acceso 5: Más / Barberos & Admin (Barber Pole Animado) */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen((prev) => !prev)}
            className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              mobileDrawerOpen ||
              activeView === 'barbero' ||
              activeView === 'admin'
                ? 'text-[#D9A05B] bg-[#D9A05B]/12 font-bold'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <BarberPoleIcon
              className="w-5 h-5"
              active={
                mobileDrawerOpen ||
                activeView === 'barbero' ||
                activeView === 'admin'
              }
            />
            <span className="text-[10px] leading-none">Más / Admin</span>
          </button>
        </div>
      </nav>

      {/* =====================================================================
          4. DRAWER DESLIZABLE INFERIOR EN MÓVIL ("MÁS / BARBEROS & ADMIN")
         ===================================================================== */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/75 backdrop-blur-xs">
          <div className="bg-[#16161A] border-t-2 border-[#D9A05B] rounded-t-3xl p-5 pb-24 space-y-4 max-h-[82vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#26262E]">
              <div className="flex items-center gap-2.5">
                <BarberPoleIcon className="w-5 h-5 text-[#D9A05B]" active />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                    Panel de Barberos y Operaciones
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    {freeChairsCount} de {totalChairsCount} estaciones disponibles ahora
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0B0B0D] border border-[#26262E] text-[#A1A1AA] flex items-center justify-center cursor-pointer"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {/* Opción: Panel Barberos & Recepción */}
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
                      Mi Silla · Agenda de Barberos
                    </div>
                    <div className="text-xs text-[#A1A1AA]">
                      Cambiar estado en 1 clic y avisar turno por WhatsApp
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[#D9A05B]" />
              </button>

              {/* Opción: Administración & Calendario Semanal */}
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
                      Administración &amp; Calendario Semanal
                    </div>
                    <div className="text-xs text-[#A1A1AA]">
                      Carga de trabajo por día/barbero y catálogo CRUD
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[#D9A05B]" />
              </button>

              {/* Opción: Probar Notificación Web Push en Vivo */}
              <button
                type="button"
                onClick={() => {
                  onSimulatePushNow();
                  setMobileDrawerOpen(false);
                }}
                className="w-full min-h-[54px] p-4 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-left flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#22C55E] text-[#0B0B0D] flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#22C55E]">
                      Simular Push Silla Libre Ahora
                    </div>
                    <div className="text-xs text-[#A1A1AA]">
                      {watchedChairsCount} sillas vigiladas · {pushHistoryCount} alertas enviadas
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[#22C55E]" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
