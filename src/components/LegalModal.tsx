/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Modal Legal Multilenguaje (Política de Privacidad y Términos de Uso)
 * - Traducido dinámicamente en Español (ES), Inglés (EN) y Francés (FR).
 * - Triple vía de cierre (Botón ✕ Cerrar, clic fuera en el backdrop y tecla ESC).
 */

import React from 'react';
import { FileCheck2, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { CloseButton } from './ui/CloseButton';
import { LanguageSwitcher } from './LanguageSwitcher';

export type LegalModalType = 'privacy' | 'terms' | null;

export interface LegalModalProps {
  type: LegalModalType;
  brandName?: string;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  type,
  brandName = 'LA BARBERÍA RD',
  onClose,
}) => {
  const { t } = useLanguage();
  const isOpen = type !== null;

  useEscapeKey(onClose, isOpen);

  if (!type) return null;

  const isPrivacy = type === 'privacy';
  const content = isPrivacy ? t.legalModal.privacy : t.legalModal.terms;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#0F1420] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Cabecera fija con selector ES | EN | FR y botón ✕ Cerrar */}
        <div className="sticky top-0 z-10 px-6 py-4 bg-[#0F1420]/95 backdrop-blur-md border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shrink-0">
              {isPrivacy ? (
                <ShieldCheck className="w-4 h-4" />
              ) : (
                <FileCheck2 className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#D4AF37] font-bold truncate">
                {content.badge} · {brandName}
              </div>
              <h2
                id="legal-modal-title"
                className="font-display text-xl sm:text-2xl font-bold text-[#F4F4F6] truncate"
              >
                {content.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher compact />
            <CloseButton
              onClick={onClose}
              label={t.legalModal.closeButton}
              alwaysShowLabel
            />
          </div>
        </div>

        {/* Cuerpo desplazable con las cláusulas traducidas */}
        <div className="p-6 overflow-y-auto space-y-4 text-left">
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed bg-[#131926] border border-zinc-800/90 rounded-xl p-4">
            {content.subtitle}
          </p>

          <div className="space-y-3.5">
            {content.sections.map((section, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#0B0E17] border border-zinc-800/80 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-[#D4AF37]">
                  {section.heading}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {section.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Pie del modal */}
        <div className="px-6 py-3.5 bg-[#0B0E17] border-t border-zinc-800 flex items-center justify-between gap-3">
          <span className="text-[11px] font-mono-tabular text-zinc-400">
            {t.legalModal.lastUpdatedLabel}
          </span>
          <CloseButton
            onClick={onClose}
            label={t.legalModal.closeButton}
            alwaysShowLabel
          />
        </div>
      </div>
    </div>
  );
};
