/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Footer Profesional, Responsivo y Multilenguaje (ES | EN | FR)
 * con enlaces interactivos a:
 * 1. Política de Privacidad (LegalModal)
 * 2. Términos de Uso (LegalModal)
 * 3. Contacto — Creador y Arquitecto del Proyecto (CreatorContactModal)
 */

import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { LegalModal, type LegalModalType } from './LegalModal';
import { CreatorContactModal } from './CreatorContactModal';

export interface FooterProps {
  brandName?: string;
}

export const Footer: React.FC<FooterProps> = ({
  brandName = 'LA BARBERÍA RD',
}) => {
  const { t } = useLanguage();
  const [legalModalType, setLegalModalType] = useState<LegalModalType>(null);
  const [contactModalOpen, setContactModalOpen] = useState<boolean>(false);

  return (
    <>
      <footer className="w-full bg-[#090A0F] border-t border-zinc-800/80 text-zinc-400 pb-24 md:pb-8 pt-6 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs sm:text-sm">
          {/* Izquierda: Nombre de la barbería + derechos reservados traducidos dinámicamente */}
          <div className="text-center md:text-left">
            <span className="font-semibold text-zinc-300">© 2026 {brandName}.</span>{' '}
            <span>{t.footer.rightsReserved}</span>
          </div>

          {/* Derecha: Tres enlaces interactivos limpios con divisores sutiles */}
          <nav
            aria-label="Enlaces legales y contacto"
            className="flex flex-wrap items-center justify-center gap-2 sm:gap-3"
          >
            <button
              type="button"
              onClick={() => setLegalModalType('privacy')}
              className="hover:text-[#D4AF37] transition-colors cursor-pointer py-1"
            >
              {t.footer.privacyPolicy}
            </button>

            <span className="text-zinc-700 select-none" aria-hidden="true">
              •
            </span>

            <button
              type="button"
              onClick={() => setLegalModalType('terms')}
              className="hover:text-[#D4AF37] transition-colors cursor-pointer py-1"
            >
              {t.footer.termsOfUse}
            </button>

            <span className="text-zinc-700 select-none" aria-hidden="true">
              •
            </span>

            <button
              type="button"
              onClick={() => setContactModalOpen(true)}
              className="text-zinc-300 hover:text-[#D4AF37] font-semibold transition-colors cursor-pointer py-1"
            >
              {t.footer.contact}
            </button>
          </nav>
        </div>
      </footer>

      {/* Modales Legales Multilenguaje (Política de Privacidad / Términos de Uso) */}
      <LegalModal
        type={legalModalType}
        brandName={brandName}
        onClose={() => setLegalModalType(null)}
      />

      {/* Modal de Contacto: Creador y Arquitecto del Proyecto (Cesil Roa) */}
      <CreatorContactModal
        isOpen={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
      />
    </>
  );
};
