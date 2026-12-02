/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Componente Reutilizable `CloseButton`:
 * - Estética oscura/dorada de LA BARBERÍA RD (`bg-zinc-900/90 hover:bg-amber-500/20 text-zinc-300
 *   hover:text-amber-400 border border-zinc-700/80 hover:border-amber-500/50 rounded-xl px-3 py-2
 *   flex items-center gap-1.5 transition-all`).
 * - Tamaño táctil mínimo garantizado de 44x44px en smartphones y tablets.
 * - Muestra el icono `X` (Lucide) y la etiqueta de texto ("Cerrar", "Cerrar Probador", "Cerrar Vista", etc.).
 */

import React from 'react';
import { X } from 'lucide-react';

export interface CloseButtonProps {
  onClick: () => void;
  label?: string;
  ariaLabel?: string;
  /** Si es true, muestra el texto junto al icono X también en pantallas móviles (< 640px) */
  alwaysShowLabel?: boolean;
  className?: string;
  title?: string;
}

export const CloseButton: React.FC<CloseButtonProps> = ({
  onClick,
  label = 'Cerrar',
  ariaLabel,
  alwaysShowLabel = false,
  className = '',
  title,
}) => {
  const effectiveAriaLabel = ariaLabel || label || 'Cerrar';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={effectiveAriaLabel}
      title={title || `${label} (ESC)`}
      className={`min-h-[44px] min-w-[44px] bg-zinc-900/90 hover:bg-amber-500/20 text-zinc-300 hover:text-amber-400 border border-zinc-700/80 hover:border-amber-500/50 rounded-xl px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${className}`}
    >
      <X className="w-4 h-4 shrink-0" />
      <span className={alwaysShowLabel ? 'inline' : 'hidden sm:inline'}>
        {label}
      </span>
    </button>
  );
};
