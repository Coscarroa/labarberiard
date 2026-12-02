/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  TRANSLATIONS,
  TranslationSchema,
  Locale,
} from '../data/translations';

export type { Locale };

const STORAGE_KEY = 'barber_app_lang';

export interface PremiumHeaderTranslations {
  subtitle: string;
  utilities: {
    freeChairs: string;
    freeChairsHint: string;
    vipPointsHint: string;
    cartHint: string;
    staffLogin: string;
    staffLoginHint: string;
    adminBadge: string;
    barberBadge: string;
    tvBadge: string;
    myChair: string;
    tvScreen: string;
    signOutHint: string;
  };
  bentoCards: {
    book: {
      title: string;
      subtitle: string;
    };
    tryOn: {
      title: string;
      subtitle: string;
    };
    profile: {
      title: string;
      subtitle: string;
      badge: string;
    };
    catalog: {
      title: string;
      subtitle: string;
    };
    queue: {
      title: string;
      subtitle: string;
    };
    perks: {
      title: string;
      subtitle: string;
      badge: string;
    };
  };
}

export const HEADER_TRANSLATIONS: Record<Locale, PremiumHeaderTranslations> = {
  es: {
    subtitle: 'Sastrería Capilar Dominicana · Precisión Quirúrgica',
    utilities: {
      freeChairs: 'Libres',
      freeChairsHint: 'Ver mapa 2D de estaciones en tiempo real',
      vipPointsHint: 'Ver Puntos VIP y recompensas',
      cartHint: 'Abrir carrito de productos',
      staffLogin: 'Equipo',
      staffLoginHint: 'Acceso interno para Barberos y Administración',
      adminBadge: 'ADMIN',
      barberBadge: 'BARBERO',
      tvBadge: 'TV',
      myChair: 'Mi Silla',
      tvScreen: 'Pantalla TV',
      signOutHint: 'Cerrar sesión / Cambiar rol',
    },
    bentoCards: {
      book: {
        title: 'Reservar',
        subtitle: 'Elige tu silla y turno sin espera',
      },
      tryOn: {
        title: 'Probar Corte con IA',
        subtitle: 'Pruébate cortes con IA en tu rostro',
      },
      profile: {
        title: 'Mi Ficha',
        subtitle: 'Acceso OTP WhatsApp, historial de cortes, puntos y notas',
        badge: 'OTP',
      },
      catalog: {
        title: 'Catálogo & Grooming',
        subtitle: 'Estilos dominicanos, barba y precios',
      },
      queue: {
        title: 'Fila Virtual',
        subtitle: 'Fila virtual en tiempo real y turnos sin espera',
      },
      perks: {
        title: 'Beneficios',
        subtitle: 'Beneficios exclusivos y comercios patrocinados VIP',
        badge: 'VIP',
      },
    },
  },
  en: {
    subtitle: 'Dominican Hair Tailoring · Surgical Precision',
    utilities: {
      freeChairs: 'Free',
      freeChairsHint: 'View live 2D workstation floor map',
      vipPointsHint: 'View VIP points & rewards',
      cartHint: 'Open grooming shopping cart',
      staffLogin: 'Staff',
      staffLoginHint: 'Internal login for Barbers & Administration',
      adminBadge: 'ADMIN',
      barberBadge: 'BARBER',
      tvBadge: 'TV',
      myChair: 'My Chair',
      tvScreen: 'TV Display',
      signOutHint: 'Sign out / Switch role',
    },
    bentoCards: {
      book: {
        title: 'Book',
        subtitle: 'Pick your chair and slot with zero wait',
      },
      tryOn: {
        title: 'Try Haircut with AI',
        subtitle: 'Preview AI haircuts on your face',
      },
      profile: {
        title: 'My Profile',
        subtitle: 'WhatsApp OTP login, haircut history, points & notes',
        badge: 'OTP',
      },
      catalog: {
        title: 'Catalog & Grooming',
        subtitle: 'Dominican styles, beard & pricing',
      },
      queue: {
        title: 'Live Queue',
        subtitle: 'Real-time walk-in virtual queue & live turns',
      },
      perks: {
        title: 'Perks',
        subtitle: 'Exclusive VIP perks & local partner offers',
        badge: 'VIP',
      },
    },
  },
  fr: {
    subtitle: 'Haute Coiffure Dominicaine · Précision Chirurgicale',
    utilities: {
      freeChairs: 'Libres',
      freeChairsHint: 'Voir le plan 2D des fauteuils en direct',
      vipPointsHint: 'Voir les points VIP et récompenses',
      cartHint: 'Ouvrir le panier de produits',
      staffLogin: 'Équipe',
      staffLoginHint: 'Accès interne pour Barbiers et Administration',
      adminBadge: 'ADMIN',
      barberBadge: 'BARBIER',
      tvBadge: 'TV',
      myChair: 'Mon Fauteuil',
      tvScreen: 'Écran TV',
      signOutHint: 'Déconnexion / Changer de rôle',
    },
    bentoCards: {
      book: {
        title: 'Réserver',
        subtitle: 'Choisissez votre fauteuil sans attente',
      },
      tryOn: {
        title: 'Essayer une Coupe IA',
        subtitle: 'Essayez des coupes IA sur votre visage',
      },
      profile: {
        title: 'Ma Fiche',
        subtitle: 'Accès OTP WhatsApp, historique de coupes, points et notes',
        badge: 'OTP',
      },
      catalog: {
        title: 'Catalogue & Grooming',
        subtitle: 'Styles dominicains, barbe et tarifs',
      },
      queue: {
        title: 'File Virtuelle',
        subtitle: 'File d’attente virtuelle en temps réel sans rendez-vous',
      },
      perks: {
        title: 'Avantages',
        subtitle: 'Avantages VIP exclusifs et offres partenaires',
        badge: 'VIP',
      },
    },
  },
};

interface LanguageContextValue {
  locale: Locale;
  setLocale: (lang: Locale) => void;
  t: TranslationSchema;
  headerT: PremiumHeaderTranslations;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: 'es',
  setLocale: () => {},
  t: TRANSLATIONS.es,
  headerT: HEADER_TRANSLATIONS.es,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'es' || saved === 'en' || saved === 'fr') {
        return saved;
      }
    } catch {}
    return 'es';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, locale);
      document.documentElement.lang = locale;
    } catch {}
  }, [locale]);

  const setLocale = (lang: Locale) => {
    setLocaleState(lang);
  };

  return (
    <LanguageContext.Provider
      value={{
        locale,
        setLocale,
        t: TRANSLATIONS[locale],
        headerT: HEADER_TRANSLATIONS[locale],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
