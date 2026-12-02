/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Selector de Idioma Compacto y Elegante (🇩🇴 ES | 🇺🇸 EN | 🇫🇷 FR)
 * con indicador activo dorado (#D4AF37) sincronizado con LanguageContext.
 */

import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage, type Locale } from '../context/LanguageContext';

export interface LanguageSwitcherProps {
  compact?: boolean;
  showGlobeIcon?: boolean;
  className?: string;
}

const LOCALE_OPTIONS: Array<{
  code: Locale;
  flag: string;
  label: string;
  title: string;
}> = [
  { code: 'es', flag: '🇩🇴', label: 'ES', title: 'Español' },
  { code: 'en', flag: '🇺🇸', label: 'EN', title: 'English' },
  { code: 'fr', flag: '🇫🇷', label: 'FR', title: 'Français' },
];

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  compact = false,
  showGlobeIcon = false,
  className = '',
}) => {
  const { locale, setLocale } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Selector de idioma / Language switcher"
      className={`inline-flex items-center gap-0.5 rounded-xl bg-[#11131A] border border-zinc-800/90 p-1 shrink-0 ${className}`}
    >
      {showGlobeIcon && (
        <Globe
          className="w-3.5 h-3.5 text-[#D4AF37] ml-1.5 mr-0.5 shrink-0"
          aria-hidden="true"
        />
      )}

      {LOCALE_OPTIONS.map((opt, idx) => {
        const isActive = locale === opt.code;
        return (
          <React.Fragment key={opt.code}>
            {idx > 0 && (
              <span
                className="text-[10px] text-zinc-700 select-none px-0.5"
                aria-hidden="true"
              >
                |
              </span>
            )}
            <button
              type="button"
              onClick={() => setLocale(opt.code)}
              title={opt.title}
              aria-pressed={isActive}
              aria-label={`Cambiar idioma a ${opt.title}`}
              className={`${
                compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]'
              } rounded-lg font-mono-tabular font-bold tracking-wider transition-all cursor-pointer inline-flex items-center gap-1 ${
                isActive
                  ? 'bg-[#D4AF37] text-[#090A0F] shadow-[0_0_12px_rgba(212,175,55,0.35)]'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60'
              }`}
            >
              <span aria-hidden="true" className="text-[12px] leading-none">
                {opt.flag}
              </span>
              <span>{opt.label}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
};
