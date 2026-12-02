/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hook universal `useEscapeKey`:
 * - Escucha la tecla `Escape` (ESC) cuando el modal, drawer o vista superpuesta está activa.
 * - Bloquea de forma segura el scroll del `body` (`overflow: hidden`) con conteo de referencias
 *   para soportar múltiples capas superpuestas y restaurar siempre el scroll al cerrar.
 */

import { useEffect, useRef } from 'react';

let activeScrollLockCount = 0;
let previousBodyOverflow = '';

function acquireBodyScrollLock(): void {
  if (typeof document === 'undefined') return;
  if (activeScrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('overflow-hidden');
  }
  activeScrollLockCount += 1;
}

function releaseBodyScrollLock(): void {
  if (typeof document === 'undefined') return;
  activeScrollLockCount = Math.max(0, activeScrollLockCount - 1);
  if (activeScrollLockCount === 0) {
    document.body.style.overflow = previousBodyOverflow;
    document.body.classList.remove('overflow-hidden');
  }
}

export interface UseEscapeKeyOptions {
  /** Si es true (por defecto), bloquea el scroll del body mientras `isActive` sea true */
  lockBodyScroll?: boolean;
}

export function useEscapeKey(
  onEscape: () => void,
  isActive = true,
  options: UseEscapeKeyOptions = {}
): void {
  const { lockBodyScroll = true } = options;
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onEscapeRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive]);

  useEffect(() => {
    if (!isActive || !lockBodyScroll) return;

    acquireBodyScrollLock();
    return () => {
      releaseBodyScrollLock();
    };
  }, [isActive, lockBodyScroll]);
}
