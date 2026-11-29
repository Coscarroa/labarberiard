/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface BarberIconProps {
  className?: string;
  active?: boolean;
}

/**
 * 1. Inicio / Mapa en Vivo: Silla de Barbero Clásica (Hidráulica con reposacabezas y apoya-pies)
 */
export const BarberChairIcon: React.FC<BarberIconProps> = ({
  className = 'w-5 h-5',
  active = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} transition-transform duration-300 ${
      active ? 'scale-110 drop-shadow-[0_0_8px_rgba(217,160,91,0.55)]' : ''
    }`}
    aria-hidden="true"
  >
    {/* Reposacabezas */}
    <rect
      x="9"
      y="2"
      width="6"
      height="3"
      rx="1.2"
      stroke="currentColor"
      strokeWidth="1.8"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.2 : 0}
    />
    <line x1="12" y1="5" x2="12" y2="6.5" stroke="currentColor" strokeWidth="1.8" />
    {/* Respaldo capitoneado */}
    <path
      d="M7.5 6.5H16.5C17.3284 6.5 18 7.17157 18 8V13H6V8C6 7.17157 6.67157 6.5 7.5 6.5Z"
      stroke="currentColor"
      strokeWidth="1.8"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.18 : 0}
    />
    {/* Apoyabrazos */}
    <path
      d="M4 10.5H6V14.5H4.5C3.94772 14.5 3.5 14.0523 3.5 13.5V11C3.5 10.7239 3.72386 10.5 4 10.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M18 10.5H20C20.2761 10.5 20.5 10.7239 20.5 11V13.5C20.5 14.0523 20.0523 14.5 19.5 14.5H18V10.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    {/* Asiento */}
    <rect
      x="5.5"
      y="13"
      width="13"
      height="2.8"
      rx="1"
      stroke="currentColor"
      strokeWidth="1.8"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.28 : 0}
    />
    {/* Columna hidráulica y base circular */}
    <line x1="12" y1="15.8" x2="12" y2="20.5" stroke="currentColor" strokeWidth="2" />
    <path
      d="M7.5 21H16.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Reposapiés */}
    <path
      d="M8.5 18.2H15.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * 2. Catálogo de Cortes & Grooming: Tijeras de Sastrería y Peine Cruzados
 */
export const ScissorsCombIcon: React.FC<BarberIconProps> = ({
  className = 'w-5 h-5',
  active = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} transition-transform duration-300 ${
      active ? 'scale-110 drop-shadow-[0_0_8px_rgba(217,160,91,0.55)]' : ''
    }`}
    aria-hidden="true"
  >
    {/* Anillos de la tijera */}
    <circle
      cx="6"
      cy="18"
      r="2.6"
      stroke="currentColor"
      strokeWidth="1.8"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.2 : 0}
    />
    <circle
      cx="18"
      cy="18"
      r="2.6"
      stroke="currentColor"
      strokeWidth="1.8"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.2 : 0}
    />
    {/* Hojas cruzadas de la tijera */}
    <path
      d="M8 16L19 4"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M16 16L5 4"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* Peine de barbero horizontal superior */}
    <path
      d="M4 2.5H20V5.2H4V2.5Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.22 : 0}
    />
    <line x1="7" y1="5.2" x2="7" y2="7.2" stroke="currentColor" strokeWidth="1.3" />
    <line x1="10" y1="5.2" x2="10" y2="7.2" stroke="currentColor" strokeWidth="1.3" />
    <line x1="14" y1="5.2" x2="14" y2="7.2" stroke="currentColor" strokeWidth="1.3" />
    <line x1="17" y1="5.2" x2="17" y2="7.2" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

/**
 * 3. Prueba Virtual IA: Navaja Barbera Dominicana (Cerquillo) + Destello de Espejo IA
 */
export const StraightRazorMirrorIcon: React.FC<BarberIconProps> = ({
  className = 'w-5 h-5',
  active = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} transition-transform duration-300 ${
      active ? 'scale-110 drop-shadow-[0_0_8px_rgba(217,160,91,0.55)]' : ''
    }`}
    aria-hidden="true"
  >
    {/* Mango curvo de la navaja */}
    <path
      d="M3.5 18.5C5.5 14.5 9.5 12.5 14.5 12.5C15.6 12.5 16.5 13.4 16.5 14.5C16.5 15.6 15.6 16.5 14.5 16.5C10.5 16.5 7 18 4.8 20.5C4.1 21.2 2.9 19.7 3.5 18.5Z"
      stroke="currentColor"
      strokeWidth="1.8"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.22 : 0}
    />
    {/* Hoja quirúrgica de acero abierta en ángulo */}
    <path
      d="M14.5 13L20.5 5.5L17.2 3L11.5 10.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.15 : 0}
    />
    {/* Remache de pivote */}
    <circle cx="14.5" cy="14.5" r="1" fill="currentColor" />
    {/* Destello de espejo / IA en la esquina superior izquierda */}
    <path
      d="M6.5 3.5V7.5M4.5 5.5H8.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <circle cx="6.5" cy="5.5" r="0.8" fill="currentColor" />
  </svg>
);

/**
 * 4. Reservas y Calendario: Máquina Clipper de Degradado + Indicador de Turno
 */
export const ClipperCalendarIcon: React.FC<BarberIconProps> = ({
  className = 'w-5 h-5',
  active = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} transition-transform duration-300 ${
      active ? 'scale-110 drop-shadow-[0_0_8px_rgba(217,160,91,0.55)]' : ''
    }`}
    aria-hidden="true"
  >
    {/* Peine / Cuchilla dentada superior del clipper */}
    <path
      d="M7 2.5V5M9.5 2.5V5M12 2.5V5M14.5 2.5V5M17 2.5V5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    {/* Cabezal de corte */}
    <path
      d="M6 5H18L17 9H7L6 5Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.25 : 0}
    />
    {/* Cuerpo ergonómico de la máquina */}
    <path
      d="M7 9H17V17.5C17 19.9853 14.9853 22 12.5 22H11.5C9.01472 22 7 19.9853 7 17.5V9Z"
      stroke="currentColor"
      strokeWidth="1.8"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.14 : 0}
    />
    {/* Palanca lateral de fade (taper lever) */}
    <path
      d="M4.5 6.5L7 8"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    {/* Indicador de hora/turno en el centro del clipper */}
    <circle cx="12" cy="14.5" r="2.3" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M12 13.3V14.6L13 15.2"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * 5. Panel Barberos / Admin: Barber Pole Clásico con Franjas Diagonales Animadas
 */
export const BarberPoleIcon: React.FC<BarberIconProps> = ({
  className = 'w-5 h-5',
  active = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} transition-transform duration-300 ${
      active ? 'scale-110 drop-shadow-[0_0_8px_rgba(217,160,91,0.55)]' : ''
    }`}
    aria-hidden="true"
  >
    {/* Cúpula superior e inferior cromadas */}
    <path
      d="M8 5C8 3.34315 9.79086 2 12 2C14.2091 2 16 3.34315 16 5H8Z"
      stroke="currentColor"
      strokeWidth="1.7"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.25 : 0}
    />
    <line x1="6.5" y1="5.2" x2="17.5" y2="5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    {/* Cilindro de cristal */}
    <rect
      x="8"
      y="5.2"
      width="8"
      height="13.6"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    {/* Franjas helicoidales del Barber Pole */}
    <path
      d="M8 9.5L16 6.5M8 13.5L16 10.5M8 17.5L16 14.5"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      className={active ? 'animate-pulse' : ''}
    />
    {/* Base inferior */}
    <line x1="6.5" y1="18.8" x2="17.5" y2="18.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path
      d="M8 19C8 20.6569 9.79086 22 12 22C14.2091 22 16 20.6569 16 19H8Z"
      stroke="currentColor"
      strokeWidth="1.7"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.25 : 0}
    />
  </svg>
);
