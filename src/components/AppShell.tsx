/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ResponsiveNavbarProps } from './ResponsiveNavbar';
import { PremiumHeader } from './PremiumHeader';
import { Footer } from './Footer';
import { SaveToastHost } from './ui/SaveButton';

export interface AppShellProps extends ResponsiveNavbarProps {
  topBanner?: React.ReactNode;
  floatingAlerts?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * AppShell: Contenedor líquido multi-dispositivo (Móvil, Tablet/iPad y Laptop/Escritorio).
 * Aplica overflow-x-hidden global, contenedor centrado max-w-7xl, cabecera unificada
 * (PremiumHeader con selector ES | EN | FR) y pie de página responsivo multilenguaje (Footer).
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
      {/* Alertas Flotantes Web Push */}
      {floatingAlerts}

      {/* Host Global de Notificaciones Visuales de Guardado (Toast) */}
      <SaveToastHost />

      {/* Monitor Superior / Banner Opcional */}
      {topBanner}

      {/* Cabecera en 2 Niveles Cohesionados: Cinta Barber Pole + Marca & Utilidades + Navegación */}
      <PremiumHeader {...navbarProps} />

      {/* Lienzo Principal */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 md:py-10">
        {children}
      </main>

      {/* Pie de Página Multilenguaje (Política de Privacidad, Términos de Uso y Contacto) */}
      {footer ?? <Footer brandName={navbarProps.brandName} />}
    </div>
  );
};
