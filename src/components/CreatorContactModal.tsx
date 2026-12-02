/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Modal de Contacto: "Creador y Arquitecto del Proyecto" (Cesil Roa)
 * - Conectado en tiempo real al estado global de idioma (ES | EN | FR).
 * - Triple vía de cierre (Botón ✕, clic fuera en el fondo oscuro y tecla ESC).
 * - Cierra exactamente en la barra inferior de correo electrónico (cesil.roa@gmail.com).
 */

import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { LanguageSwitcher } from './LanguageSwitcher';
import { CloseButton } from './ui/CloseButton';

export interface CreatorContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CREATOR_EMAIL = 'cesil.roa@gmail.com';
const CREATOR_LINKEDIN_URL = 'https://linkedin.com';

export const CreatorContactModal: React.FC<CreatorContactModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  useEscapeKey(onClose, isOpen);

  if (!isOpen) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CREATOR_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="creator-contact-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0F1420] border border-zinc-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto text-left"
      >
        {/* 1. Barra Superior (Header): Etiqueta + Selector ES | EN | FR + Botón ✕ */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-zinc-800/90">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles
              className="w-4 h-4 text-[#D4AF37] shrink-0"
              aria-hidden="true"
            />
            <span className="text-[11px] font-mono-tabular uppercase tracking-widest font-bold text-[#D4AF37] truncate">
              {t.creatorModal.headerTag}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher compact />
            <CloseButton
              onClick={onClose}
              label={t.nav.close}
              className="!rounded-full !px-2.5 !py-1.5"
            />
          </div>
        </div>

        {/* 2. Cabecera de Perfil: Avatar CR + Nombre + Título Profesional + Ubicación + Disponibilidad */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div
            aria-hidden="true"
            className="w-16 h-16 rounded-full bg-[#111827] border-2 border-amber-400 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(251,191,36,0.22)]"
          >
            <span className="font-display text-2xl font-bold tracking-wider text-amber-400">
              CR
            </span>
          </div>

          <div className="space-y-1.5 min-w-0">
            <h2
              id="creator-contact-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6] leading-tight"
            >
              {t.creatorModal.name}
            </h2>

            <p className="text-xs sm:text-sm font-medium text-amber-300/95 leading-snug">
              {t.creatorModal.roleTitle}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{t.creatorModal.location}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0B131E] border border-emerald-500/35 text-[11px] font-medium text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span>{t.creatorModal.availabilityBadge}</span>
              </span>
            </div>
          </div>
        </div>

        {/* 3. Tarjeta de Resumen Profesional (Traducible ES / EN / FR) */}
        <div className="p-4 rounded-xl bg-[#131A29] border border-zinc-800/90">
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            {t.creatorModal.summary}
          </p>
        </div>

        {/* 4. Sección Especialidades Clave */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono-tabular uppercase tracking-wider font-bold text-zinc-400">
            {t.creatorModal.specialtiesHeading}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {t.creatorModal.specialties.map((spec) => (
              <span
                key={spec}
                className="px-3 py-1 rounded-full bg-[#111827] border border-zinc-700/80 text-xs font-medium text-zinc-200"
              >
                {spec}
              </span>
            ))}
          </div>
        </div>

        {/* 5. Botón Principal de LinkedIn */}
        <a
          href={CREATOR_LINKEDIN_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full bg-[#0A66C2] hover:bg-[#004182] text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg"
        >
          <Linkedin className="w-4 h-4 shrink-0" />
          <span className="text-sm">{t.creatorModal.linkedinButton}</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
        </a>

        {/* 6. Barra Inferior de Correo Electrónico (Cierre exacto del modal) */}
        <div className="p-3.5 rounded-xl bg-[#0B0F19] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Mail className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-zinc-200 truncate">
              {CREATOR_EMAIL}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyEmail}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                copied
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#151C2C] hover:bg-zinc-800 border-zinc-700 text-zinc-200'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.creatorModal.copiedEmail}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.creatorModal.copyEmail}</span>
                </>
              )}
            </button>

            <a
              href={`mailto:${CREATOR_EMAIL}`}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 flex items-center gap-1.5 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{t.creatorModal.sendEmail}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
