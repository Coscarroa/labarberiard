/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Lock, User, KeyRound, X, ShieldCheck, AlertCircle } from 'lucide-react';

export interface StaffLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticate: (
    usernameInput: string,
    passwordInput: string
  ) => { success: boolean; error?: string };
}

/**
 * Modal de Inicio de Sesión para el Equipo (Barberos y Administración).
 * REGLA DE SEGURIDAD CRÍTICA:
 * - Cero exposición de credenciales maestras o de prueba en placeholders, etiquetas o ayudas visuales.
 * - Campos limpios y vacíos por defecto.
 */
export const StaffLoginModal: React.FC<StaffLoginModalProps> = ({
  isOpen,
  onClose,
  onAuthenticate,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setUsername('');
      setPassword('');
      setErrorMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setErrorMessage('Ingresa tu usuario y contraseña para continuar.');
      return;
    }

    const result = onAuthenticate(trimmedUser, password);
    if (!result.success) {
      setErrorMessage(
        result.error || 'Credenciales inválidas o cuenta desactivada.'
      );
      return;
    }

    setUsername('');
    setPassword('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-login-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#D9A05B]/15 border border-[#D9A05B]/40 flex items-center justify-center text-[#D9A05B] shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
                PORTAL INTERNO · RBAC
              </span>
              <h2
                id="staff-login-title"
                className="font-display text-2xl font-bold text-[#F4F4F6]"
              >
                Acceso Equipo
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de acceso"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0B0B0D] border border-[#26262E] text-[#A1A1AA] hover:text-[#F4F4F6] hover:border-[#D9A05B] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#A1A1AA] leading-relaxed">
          Acceso exclusivo para barberos y administración. Ingresa tus credenciales asignadas para gestionar tu estación o la configuración general.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/40 flex items-start gap-2.5 text-xs text-[#fca5a5]"
          >
            <AlertCircle className="w-4 h-4 text-[#ef4444] shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
          <div>
            <label
              htmlFor="staff-username-input"
              className="block text-xs font-semibold text-[#F4F4F6] mb-2"
            >
              Nombre de Usuario
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#D9A05B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="staff-username-input"
                type="text"
                required
                autoFocus
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[48px] pl-10 pr-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="staff-password-input"
              className="block text-xs font-semibold text-[#F4F4F6] mb-2"
            >
              Contraseña
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#D9A05B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="staff-password-input"
                type="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[48px] pl-10 pr-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 py-2.5 text-xs font-semibold bg-[#0B0B0D] text-[#A1A1AA] hover:text-[#F4F4F6] border border-[#26262E] rounded-xl cursor-pointer transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[48px] px-6 py-2.5 text-xs font-bold bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] rounded-xl flex items-center gap-2 cursor-pointer transition-colors shadow-lg"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Iniciar Sesión</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
