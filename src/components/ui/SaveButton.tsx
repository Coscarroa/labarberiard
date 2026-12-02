/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sistema Estandarizado de Guardado ("SaveButton.tsx") + Notificaciones Toast
 * y Protección contra pérdida de datos (Dirty State Modal):
 * - Estados visuales obligatorios:
 *   1. 'idle': Dorado principal (bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold) + icono Save.
 *   2. 'saving': Spinner animado + texto traducido ("Guardando..." / "Saving..." / "Enregistrement...").
 *   3. 'saved': Verde esmeralda (bg-emerald-500 text-zinc-950) durante 2 segundos con
 *      "¡Guardado! ✓" / "Saved! ✓" / "Enregistré ! ✓".
 * - Soporte Multilenguaje reactivo (ES / EN / FR).
 */

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Loader2, Save, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export type SaveButtonVisualState = 'idle' | 'saving' | 'saved';

export interface SaveToastPayload {
  id: string;
  message: string;
  timestamp: string;
}

const SAVE_TOAST_EVENT = 'rd-barber-save-toast-event';

export function triggerSaveToast(message: string): void {
  if (typeof window === 'undefined') return;
  const payload: SaveToastPayload = {
    id: `save-toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    message,
    timestamp: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
  window.dispatchEvent(new CustomEvent(SAVE_TOAST_EVENT, { detail: payload }));
}

export interface SaveButtonProps {
  /** Etiqueta personalizada en estado idle (ej. t.saveSystem.saveFloorPlan) */
  label?: string;
  /** Si es un botón type="submit" dentro de un <form> o un botón de acción directa */
  type?: 'button' | 'submit';
  /** Acción al hacer clic. Si devuelve false, cancela la transición a 'saved' (ej. validación fallida) */
  onSave?: (
    e: React.MouseEvent<HTMLButtonElement>
  ) => boolean | void | Promise<boolean | void>;
  /** Mensaje opcional para disparar automáticamente una notificación Toast al completar el guardado */
  toastMessage?: string;
  /** Indica si hay cambios pendientes (Dirty State) para mostrar indicador luminoso sutil */
  isDirty?: boolean;
  /** Permite disparar el estado 'saved' externamente (por ejemplo tras onSubmit de un formulario) */
  externalSavedTrigger?: number;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const SaveButton: React.FC<SaveButtonProps> = ({
  label,
  type = 'button',
  onSave,
  toastMessage,
  isDirty = false,
  externalSavedTrigger = 0,
  disabled = false,
  fullWidth = false,
  size = 'md',
  className = '',
}) => {
  const { t } = useLanguage();
  const [visualState, setVisualState] = useState<SaveButtonVisualState>('idle');

  // Permitir que un formulario padre active la transición 'saving' -> 'saved' mediante un contador
  useEffect(() => {
    if (externalSavedTrigger > 0) {
      setVisualState('saving');
      const t1 = window.setTimeout(() => {
        setVisualState('saved');
        if (toastMessage) {
          triggerSaveToast(toastMessage);
        }
      }, 220);
      const t2 = window.setTimeout(() => {
        setVisualState('idle');
      }, 2250);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [externalSavedTrigger, toastMessage]);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || visualState === 'saving') return;

    if (onSave) {
      setVisualState('saving');
      try {
        const result = await onSave(e);
        if (result === false) {
          setVisualState('idle');
          return;
        }
        window.setTimeout(() => {
          setVisualState('saved');
          if (toastMessage) {
            triggerSaveToast(toastMessage);
          }
          window.setTimeout(() => {
            setVisualState('idle');
          }, 2000);
        }, 220);
      } catch {
        setVisualState('idle');
      }
    }
  };

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[36px] px-3.5 py-1.5 text-xs rounded-xl'
      : size === 'lg'
      ? 'min-h-[50px] px-6 py-3 text-sm rounded-2xl'
      : 'min-h-[44px] px-4 py-2.5 text-xs sm:text-sm rounded-xl';

  const stateClasses =
    visualState === 'saved'
      ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 border border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
      : visualState === 'saving'
      ? 'bg-amber-400 text-zinc-950 border border-amber-300 opacity-95 cursor-wait'
      : 'bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-zinc-950 border border-amber-400/80 shadow-[0_0_18px_rgba(245,158,11,0.28)]';

  const displayLabel =
    visualState === 'saving'
      ? t.saveSystem.saving
      : visualState === 'saved'
      ? t.saveSystem.saved
      : label || t.saveSystem.save;

  return (
    <button
      type={type}
      disabled={disabled || visualState === 'saving'}
      onClick={onSave ? handleClick : undefined}
      className={`relative font-bold inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed select-none ${sizeClasses} ${stateClasses} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {visualState === 'saving' ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : visualState === 'saved' ? (
        <Check className="w-4 h-4 stroke-[2.6] shrink-0" aria-hidden="true" />
      ) : (
        <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}

      <span>{displayLabel}</span>

      {/* Indicador sutil cuando el formulario tiene cambios sin guardar (Dirty State) */}
      {isDirty && visualState === 'idle' && (
        <span
          title={t.saveSystem.unsavedBadge}
          className="w-2 h-2 rounded-full bg-zinc-950 ring-2 ring-zinc-950/30 animate-pulse shrink-0"
        />
      )}
    </button>
  );
};

/**
 * Contenedor Flotante Global de Notificaciones Visuales de Guardado (Toast)
 */
export const SaveToastHost: React.FC = () => {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState<SaveToastPayload[]>([]);

  useEffect(() => {
    const handleToastEvent = (event: Event) => {
      const custom = event as CustomEvent<SaveToastPayload>;
      if (!custom.detail) return;
      const incoming = custom.detail;
      setToasts((prev) => [incoming, ...prev.slice(0, 2)]);

      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== incoming.id));
      }, 3400);
    };

    window.addEventListener(SAVE_TOAST_EVENT, handleToastEvent);
    return () => {
      window.removeEventListener(SAVE_TOAST_EVENT, handleToastEvent);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-[70] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#0D131A]/95 backdrop-blur-xl border-2 border-emerald-500/80 text-[#F4F4F6] shadow-[0_14px_34px_rgba(0,0,0,0.85),0_0_22px_rgba(16,185,129,0.28)] animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-emerald-500 text-zinc-950 flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 className="w-4 h-4 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono-tabular font-extrabold uppercase tracking-wider text-emerald-400">
                {t.saveSystem.saved} · {toast.timestamp}
              </div>
              <p className="text-xs text-zinc-200 leading-snug mt-0.5">
                {toast.message}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setToasts((prev) => prev.filter((item) => item.id !== toast.id))
            }
            aria-label="Cerrar notificación"
            className="w-6 h-6 rounded-lg bg-zinc-900/90 border border-zinc-700/80 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

/**
 * Modal de Protección contra Pérdida de Datos (Dirty State Guard)
 * Se muestra cuando el usuario intenta cerrar (✕) un panel o editor con cambios sin guardar.
 */
export interface UnsavedChangesPromptProps {
  isOpen: boolean;
  onKeepEditing: () => void;
  onDiscardAndClose: () => void;
  onSaveAndClose: () => void;
}

export const UnsavedChangesPrompt: React.FC<UnsavedChangesPromptProps> = ({
  isOpen,
  onKeepEditing,
  onDiscardAndClose,
  onSaveAndClose,
}) => {
  const { t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      onClick={onKeepEditing}
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#12141E] border-2 border-amber-500/70 p-5 shadow-2xl space-y-4 text-left"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
              {t.saveSystem.unsavedTitle}
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              {t.saveSystem.unsavedMessage}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-800">
          <button
            type="button"
            onClick={onKeepEditing}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer"
          >
            {t.saveSystem.keepEditing}
          </button>

          <button
            type="button"
            onClick={onDiscardAndClose}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-xs font-bold text-red-300 cursor-pointer"
          >
            {t.saveSystem.discardAndClose}
          </button>

          <SaveButton
            label={t.saveSystem.saveAndClose}
            size="sm"
            onSave={() => {
              onSaveAndClose();
            }}
          />
        </div>
      </div>
    </div>
  );
};
