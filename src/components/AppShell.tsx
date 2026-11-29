/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ResponsiveNavbar,
  ResponsiveNavbarProps,
} from './ResponsiveNavbar';

export interface AppShellProps extends ResponsiveNavbarProps {
  topBanner?: React.ReactNode;
  floatingAlerts?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * AppShell: Contenedor líquido multi-dispositivo (Móvil, Tablet/iPad y Laptop/Escritorio).
 * Aplica overflow-x-hidden global, contenedor centrado max-w-7xl y margen inferior
 * seguro (pb-28 md:pb-12) para que la barra inferior móvil nunca tape los botones de reserva.
 */
export const AppShell: React.FC<AppShellProps> = ({
  topBanner,
  floatingAlerts,
  footer,
  children,
  ...navbarProps
}) => {
  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-[#0B0B0D] text-[#F4F4F6] flex flex-col">
      {/* Cinta Superior Barber Pole */}
      <div className="h-1 w-full barber-pole-rule shrink-0" aria-hidden="true" />

      {/* Alertas Flotantes Web Push */}
      {floatingAlerts}

      {/* Monitor Superior / Banner Opcional */}
      {topBanner}

      {/* Sistema de Navegación Adaptativo con Iconos SVG de Barbería */}
      <ResponsiveNavbar {...navbarProps} />

      {/* Lienzo Principal con Margen Inferior Seguro para Bottom Tab Bar Móvil */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 md:py-10 pb-28 md:pb-12">
        {children}
      </main>

      {/* Pie de Página con padding inferior adicional en móvil */}
      {footer && <div className="pb-20 md:pb-0">{footer}</div>}
    </div>
  );
};
