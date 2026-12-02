/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Diccionario Multilenguaje Completo (Español 'es', Inglés 'en', Francés 'fr')
 * para LA BARBERÍA RD: Navegación, Hero, Mapa 2D, Reservas, Footer,
 * Textos Legales (Privacidad y Términos) y Ficha del Creador y Arquitecto.
 */

export type Locale = 'es' | 'en' | 'fr';

export interface LegalSectionItem {
  heading: string;
  body: string;
}

export interface TranslationSchema {
  brand: {
    subtitle: string;
  };
  nav: {
    book: string;
    tryOn: string;
    profile: string;
    catalog: string;
    tvScreen: string;
    myChair: string;
    admin: string;
    freeChairs: string;
    staffAccess: string;
    logout: string;
    bookTurnNow: string;
    close: string;
    closeView: string;
    bookDesc: string;
    bookBadge: string;
    tryOnDesc: string;
    tryOnBadge: string;
    profileDesc: string;
    profileBadge: string;
    catalogDesc: string;
    catalogBadge: string;
    freeChairsLabel: string;
    scrollToMapHint: string;
    vipPointsTitle: string;
    cartTitle: string;
    adminBadge: string;
    adminTitle: string;
    signOutTitle: string;
    signInTitle: string;
  };
  hero: {
    kicker: string;
    title: string;
    description: string;
    ctaTryOn: string;
    ctaCatalog: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
  };
  mapSection: {
    kicker: string;
    title: string;
    subtitle: string;
    statusFree: string;
    statusInCut: string;
    statusBreak: string;
    selectedChairBadge: string;
    specialtyLabel: string;
    notifyWhenFree: string;
    notifyActive: string;
  };
  bookingSection: {
    kicker: string;
    title: string;
    step1Label: string;
    step2Label: string;
    step3Label: string;
    confirmBtn: string;
    existingClientNotice: string;
    allowBookingOnBreakLabel: string;
    availableOnBreakTag: string;
  };
  footer: {
    rightsReserved: string;
    privacyPolicy: string;
    termsOfUse: string;
    contact: string;
  };
  creatorModal: {
    headerTag: string;
    name: string;
    roleTitle: string;
    location: string;
    availabilityBadge: string;
    summary: string;
    specialtiesHeading: string;
    specialties: string[];
    linkedinButton: string;
    copyEmail: string;
    copiedEmail: string;
    sendEmail: string;
  };
  legalModal: {
    closeButton: string;
    lastUpdatedLabel: string;
    privacy: {
      badge: string;
      title: string;
      subtitle: string;
      sections: LegalSectionItem[];
    };
    terms: {
      badge: string;
      title: string;
      subtitle: string;
      sections: LegalSectionItem[];
    };
  };
  saveSystem: {
    save: string;
    saving: string;
    saved: string;
    saveFloorPlan: string;
    saveService: string;
    saveChanges: string;
    saveProfile: string;
    saveSettings: string;
    saveSchedule: string;
    unsavedBadge: string;
    unsavedTitle: string;
    unsavedMessage: string;
    discardAndClose: string;
    saveAndClose: string;
    keepEditing: string;
    toastFloorSaved: string;
    toastServiceSaved: string;
    toastBarberSaved: string;
    toastProfileSaved: string;
    toastSettingsSaved: string;
    toastScheduleSaved: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationSchema> = {
  es: {
    brand: {
      subtitle: 'Sastrería Capilar Dominicana · Precisión Quirúrgica',
    },
    nav: {
      book: 'Reservar',
      tryOn: 'Probar Corte con IA',
      profile: 'Mi Ficha',
      catalog: 'Catálogo & Grooming',
      tvScreen: 'Pantalla TV',
      myChair: 'Mi Silla',
      admin: 'Admin',
      freeChairs: 'Libres',
      staffAccess: 'Acceso Equipo',
      logout: 'Salir',
      bookTurnNow: 'Reservar Turno Ahora',
      close: 'Cerrar',
      closeView: 'Cerrar Vista',
      bookDesc: 'Elige tu silla y agenda turno sin espera',
      bookBadge: 'EN VIVO',
      tryOnDesc: 'Pruébate cortes en tu rostro antes de cortar',
      tryOnBadge: 'ESPEJO IA',
      profileDesc: 'Tu historial de cortes, puntos y notas',
      profileBadge: 'VIP QR',
      catalogDesc: 'Explora fades, barba y precios al detalle',
      catalogBadge: 'GROOMING',
      freeChairsLabel: 'Libres',
      scrollToMapHint: 'Ir al Mapa 2D de estaciones en tiempo real',
      vipPointsTitle: 'Abrir Mi Ficha Capilar y Canje de Puntos VIP',
      cartTitle: 'Abrir tienda y carrito de productos',
      adminBadge: 'ADMIN',
      adminTitle: 'Alternar vista de Administración y Barberos',
      signOutTitle: 'Cerrar sesión / Cambiar rol',
      signInTitle: 'Iniciar sesión de equipo / Cambiar rol',
    },
    hero: {
      kicker: 'EXPERIENCIA DE GROOMING & SASTRERÍA CAPILAR',
      title: 'Reserva tu silla en tiempo real sin esperas',
      description:
        'Explora el plano en vivo de la barbería, elige tu barbero de confianza o prueba cómo te queda un corte con inteligencia artificial antes de sentarte en la silla.',
      ctaTryOn: 'Probar Corte con IA',
      ctaCatalog: 'Catálogo & Grooming',
      step1Title: '1. Elige tu Corte / Servicio',
      step1Desc: 'Precios transparentes y beneficio VIP automático',
      step2Title: '2. Elige tu Barbero o Silla en el Mapa',
      step2Desc: 'Toca cualquier estación en el plano en tiempo real',
      step3Title: '3. Fecha, Hora y Confirmación',
      step3Desc: 'Confirmación inmediata con puntos VIP y WhatsApp',
    },
    mapSection: {
      kicker: '',
      title: 'MAPA VISUAL DE ESTACIONES',
      subtitle: 'Vista interactiva en vivo',
      statusFree: 'Libre',
      statusInCut: 'En Corte',
      statusBreak: 'Descanso',
      selectedChairBadge: 'SELECCIONADA',
      specialtyLabel: 'Especialidad',
      notifyWhenFree: 'Avisarme al liberar silla',
      notifyActive: 'Aviso activado al liberar',
    },
    bookingSection: {
      kicker: 'RESERVA SINCRONIZADA CON EL MAPA 2D',
      title: 'Agenda tu Turno',
      step1Label: '1. Servicio',
      step2Label: '2. Barbero / Estación',
      step3Label: '3. Fecha, Hora y Tus Datos',
      confirmBtn: 'Confirmar Reserva Ahora',
      existingClientNotice:
        'Este número ya tiene una ficha VIP registrada. Redirigiendo a Mi Ficha...',
      allowBookingOnBreakLabel:
        'Permitir reservas durante mi hora de descanso',
      availableOnBreakTag: 'Disponible bajo solicitud en descanso',
    },
    footer: {
      rightsReserved: 'Todos los derechos reservados.',
      privacyPolicy: 'Política de Privacidad',
      termsOfUse: 'Términos de Uso',
      contact: 'Contacto',
    },
    creatorModal: {
      headerTag: 'CREADOR Y ARQUITECTO DEL PROYECTO',
      name: 'Cesil Roa',
      roleTitle:
        'Analista Senior de Sistemas de Negocio | Gestión de Requerimientos y Mejora de Procesos',
      location: 'Pennsylvania, United States',
      availabilityBadge: 'Open to Remote & Hybrid Opportunities in the US',
      summary:
        'Analista Senior de Sistemas de Negocio con más de 10 años de experiencia conectando necesidades estratégicas con soluciones tecnológicas mediante análisis de sistemas, documentación de requerimientos, automatización de procesos y visualización de datos. Aplicando su experiencia en estructurar información compleja y transformarla en herramientas prácticas, diseñó y desarrolló esta plataforma digital interactiva.',
      specialtiesHeading: 'ESPECIALIDADES CLAVE',
      specialties: [
        'Systems Analysis',
        'Requirements Management',
        'Process Improvement',
        'SQL & Power BI',
        'SharePoint / M365',
        'Agile / Azure DevOps',
        'Multilingual (EN/ES/FR)',
      ],
      linkedinButton: 'Conectar en LinkedIn',
      copyEmail: 'Copiar Correo',
      copiedEmail: '¡Copiado! ✓',
      sendEmail: 'Enviar Email',
    },
    legalModal: {
      closeButton: 'Cerrar',
      lastUpdatedLabel: 'Última actualización: Diciembre 2026',
      privacy: {
        badge: 'PRIVACIDAD Y PROTECCIÓN DE DATOS',
        title: 'Política de Privacidad',
        subtitle:
          'Transparencia sobre el tratamiento de tus datos de reserva, simulaciones capilares con IA y almacenamiento local.',
        sections: [
          {
            heading: '1. Datos de Reservas y Confirmación vía WhatsApp',
            body: 'Los datos ingresados al agendar un turno (nombre, número de teléfono móvil, barbero elegido, fecha y hora) se utilizan exclusivamente para gestionar tu cita en el local, acreditar tus Puntos VIP de fidelidad y generar el comprobante directo de confirmación vía WhatsApp. No vendemos ni compartimos tu información con terceros.',
          },
          {
            heading: '2. Fotografías y Uso de Cámara en el Simulador Try-On IA',
            body: 'Las imágenes capturadas con tu cámara o subidas desde tu dispositivo dentro del Probador Virtual con IA se procesan únicamente en memoria durante tu sesión activa para generar la vista previa del corte. No almacenamos tus fotografías de forma permanente en servidores externos y los canales de cámara se apagan automáticamente al cerrar el probador.',
          },
          {
            heading: '3. Almacenamiento Local (localStorage) y Preferencias',
            body: 'Esta aplicación utiliza el almacenamiento local del navegador (localStorage) para recordar tu idioma preferido (ES/EN/FR), conservar tu ficha técnica capilar, guardar el diseño del plano arquitectónico 2D y mantener tus alertas de sillas en tiempo real sin requerir cookies invasivas de rastreo.',
          },
          {
            heading: '4. Derechos del Usuario y Eliminación de Datos',
            body: 'Puedes actualizar o eliminar tu ficha de cliente, historial de citas locales y preferencias almacenadas en cualquier momento desde tu panel "Mi Ficha" o limpiando los datos locales del navegador.',
          },
        ],
      },
      terms: {
        badge: 'CONDICIONES DEL SERVICIO',
        title: 'Términos de Uso',
        subtitle:
          'Reglas operativas para reservas en línea, uso del simulador de cortes con IA y atención en silla.',
        sections: [
          {
            heading: '1. Puntualidad y Tolerancia en Citas Reservadas',
            body: 'Te recomendamos llegar 5 minutos antes de tu hora programada. Para respetar el tiempo de todos los clientes y la agenda de cada barbero independiente (modelo 1099), las reservas cuentan con un margen de tolerancia máximo de 10 minutos antes de liberar la silla a la fila virtual.',
          },
          {
            heading: '2. Carácter Referencial de las Vistas Previas con IA',
            body: 'Las simulaciones generadas en el módulo Try-On IA constituyen una guía visual e ilustrativa para facilitar la comunicación con tu barbero. El resultado final en silla dependerá de la estructura ósea, densidad capilar, tipo de remolinos y diagnóstico técnico realizado por el profesional en el salón.',
          },
          {
            heading: '3. Políticas de Cancelación y Reprogramación',
            body: 'Si necesitas cancelar o cambiar la hora de tu turno, agradecemos notificarlo con al menos 2 horas de anticipación a través de la aplicación o mediante el enlace de WhatsApp de tu reserva confirmada, evitando cargos por inasistencia reiterada.',
          },
          {
            heading: '4. Operación Independiente por Estación (Modelo 1099)',
            body: 'Cada estación del plano arquitectónico es operada por un barbero profesional independiente. Las propinas digitales enviadas desde "Mi Ficha" se destinan al 100% al barbero titular que realizó tu servicio.',
          },
        ],
      },
    },
    saveSystem: {
      save: 'Guardar',
      saving: 'Guardando...',
      saved: '¡Guardado! ✓',
      saveFloorPlan: 'Guardar Plano',
      saveService: 'Guardar Servicio',
      saveChanges: 'Guardar Cambios',
      saveProfile: 'Guardar Ficha',
      saveSettings: 'Guardar Configuración',
      saveSchedule: 'Guardar Horarios',
      unsavedBadge: 'Cambios sin guardar',
      unsavedTitle: 'Tienes cambios sin guardar',
      unsavedMessage:
        'Has modificado datos en esta vista. ¿Deseas guardar los cambios antes de cerrar o descartarlos?',
      discardAndClose: 'Descartar y Cerrar',
      saveAndClose: 'Guardar y Cerrar',
      keepEditing: 'Seguir Editando',
      toastFloorSaved:
        'Plano arquitectónico 2D guardado en localStorage y actualizado en el mapa público.',
      toastServiceSaved:
        'Servicio validado y guardado en el catálogo público y selector de citas.',
      toastBarberSaved:
        'Datos de estación, especialidad y estado sincronizados con el mapa 2D.',
      toastProfileSaved:
        'Ficha capilar VIP, notas de corte y contacto guardados correctamente.',
      toastSettingsSaved:
        'Configuración de patrocinadores, enlaces y tarifas publicitarias guardada.',
      toastScheduleSaved:
        'Horarios semanales y jornada operativa guardados correctamente.',
    },
  },

  en: {
    brand: {
      subtitle: 'Dominican Hair Tailoring · Surgical Precision',
    },
    nav: {
      book: 'Book',
      tryOn: 'Try Haircut with AI',
      profile: 'My Profile',
      catalog: 'Catalog & Grooming',
      tvScreen: 'TV Display',
      myChair: 'My Chair',
      admin: 'Admin',
      freeChairs: 'Open',
      staffAccess: 'Staff Login',
      logout: 'Logout',
      bookTurnNow: 'Book Appointment Now',
      close: 'Close',
      closeView: 'Close View',
      bookDesc: 'Pick your chair and book with zero wait',
      bookBadge: 'LIVE 2D',
      tryOnDesc: 'Preview haircuts on your face first',
      tryOnBadge: 'AI MIRROR',
      profileDesc: 'Your haircut history, points & notes',
      profileBadge: 'VIP QR',
      catalogDesc: 'Browse fades, beard rituals & prices',
      catalogBadge: 'GROOMING',
      freeChairsLabel: 'Free',
      scrollToMapHint: 'Scroll to live 2D workstation floor map',
      vipPointsTitle: 'Open Hair Profile & VIP Points Redemption',
      cartTitle: 'Open grooming store & shopping cart',
      adminBadge: 'ADMIN',
      adminTitle: 'Toggle Administration & Barber view',
      signOutTitle: 'Sign out',
      signInTitle: 'Staff sign in / Switch role',
    },
    hero: {
      kicker: 'LUXURY GROOMING & HAIR TAILORING EXPERIENCE',
      title: 'Book your barber chair in real time without waiting',
      description:
        'Explore our live 2D barbershop floor plan, pick your trusted barber, or preview how a new haircut looks on you with AI before sitting in the chair.',
      ctaTryOn: 'Try Haircut with AI',
      ctaCatalog: 'Catalog & Grooming',
      step1Title: '1. Choose Your Haircut / Service',
      step1Desc: 'Transparent pricing and automatic VIP rewards',
      step2Title: '2. Pick Your Barber or Chair on the Map',
      step2Desc: 'Tap any live workstation on our 2D architectural floor plan',
      step3Title: '3. Date, Time & Instant Confirmation',
      step3Desc: 'Immediate confirmation with VIP points & WhatsApp receipt',
    },
    mapSection: {
      kicker: '',
      title: 'MAPA VISUAL DE ESTACIONES',
      subtitle: 'Live interactive view',
      statusFree: 'Available',
      statusInCut: 'In Cut',
      statusBreak: 'On Break',
      selectedChairBadge: 'SELECTED',
      specialtyLabel: 'Specialty',
      notifyWhenFree: 'Notify me when chair opens',
      notifyActive: 'Alert active when chair opens',
    },
    bookingSection: {
      kicker: 'BOOKING SYNCHRONIZED WITH 2D FLOOR MAP',
      title: 'Schedule Your Appointment',
      step1Label: '1. Service',
      step2Label: '2. Barber / Workstation',
      step3Label: '3. Date, Time & Your Details',
      confirmBtn: 'Confirm Appointment Now',
      existingClientNotice:
        'This number already has a registered VIP profile. Redirecting to My Profile...',
      allowBookingOnBreakLabel: 'Allow bookings during my break time',
      availableOnBreakTag: 'Available on request during break',
    },
    footer: {
      rightsReserved: 'All rights reserved.',
      privacyPolicy: 'Privacy Policy',
      termsOfUse: 'Terms of Use',
      contact: 'Contact',
    },
    creatorModal: {
      headerTag: 'PROJECT CREATOR & ARCHITECT',
      name: 'Cesil Roa',
      roleTitle:
        'Senior Business Systems Analyst | Requirements Management & Process Improvement',
      location: 'Pennsylvania, United States',
      availabilityBadge: 'Open to Remote & Hybrid Opportunities in the US',
      summary:
        'Senior Business Systems Analyst with over 10 years of experience bridging strategic needs with technological solutions through systems analysis, requirements documentation, process automation, and data visualization. Applying his expertise in structuring complex information and transforming it into practical tools, he designed and developed this interactive digital platform.',
      specialtiesHeading: 'KEY SPECIALTIES',
      specialties: [
        'Systems Analysis',
        'Requirements Management',
        'Process Improvement',
        'SQL & Power BI',
        'SharePoint / M365',
        'Agile / Azure DevOps',
        'Multilingual (EN/ES/FR)',
      ],
      linkedinButton: 'Connect on LinkedIn',
      copyEmail: 'Copy Email',
      copiedEmail: 'Copied! ✓',
      sendEmail: 'Send Email',
    },
    legalModal: {
      closeButton: 'Close',
      lastUpdatedLabel: 'Last updated: December 2026',
      privacy: {
        badge: 'PRIVACY & DATA PROTECTION',
        title: 'Privacy Policy',
        subtitle:
          'Full transparency regarding your booking details, AI haircut simulations, and browser storage.',
        sections: [
          {
            heading: '1. Appointment Data & WhatsApp Confirmation',
            body: 'Information provided when booking an appointment (name, mobile phone number, selected barber, date, and time) is used solely to manage your barbershop visit, credit your VIP loyalty points, and generate your direct WhatsApp confirmation receipt. We never sell or share your personal data with third parties.',
          },
          {
            heading: '2. Camera & Photo Privacy in the AI Try-On Simulator',
            body: 'Photos captured via your camera or uploaded inside the AI Virtual Try-On Wizard are processed strictly in-memory during your active session to render your haircut preview. We do not permanently store your photos on external servers, and all camera hardware streams are immediately terminated when you close the simulator.',
          },
          {
            heading: '3. Local Browser Storage (localStorage) & Preferences',
            body: 'This platform uses browser localStorage to remember your language preference (ES/EN/FR), preserve your client hair profile card, store custom 2D floor plan layouts, and manage live chair availability alerts without invasive tracking cookies.',
          },
          {
            heading: '4. User Rights & Data Removal',
            body: 'You can update or clear your client profile, local appointment history, and saved preferences at any time directly from the "My Profile" section or by clearing your browser site storage.',
          },
        ],
      },
      terms: {
        badge: 'TERMS OF SERVICE',
        title: 'Terms of Use',
        subtitle:
          'Operational guidelines for online bookings, AI haircut previews, and in-shop chair service.',
        sections: [
          {
            heading: '1. Punctuality & Grace Period for Appointments',
            body: 'We recommend arriving 5 minutes prior to your scheduled time. To respect all clients and independent barbers (1099 booth rental model), appointments include a maximum 10-minute grace period before the chair is released to the live walk-in queue.',
          },
          {
            heading: '2. Illustrative Nature of AI Haircut Previews',
            body: 'Visual previews generated by the AI Try-On module serve as an illustrative reference to help communicate your desired look to your barber. Actual results depend on natural hair texture, density, growth patterns, and the professional consultation performed at the chair.',
          },
          {
            heading: '3. Cancellation & Rescheduling Policy',
            body: 'If you need to cancel or reschedule your appointment, please notify us at least 2 hours in advance through the platform or via your WhatsApp booking confirmation link to allow another client to book the slot.',
          },
          {
            heading: '4. Independent Barber Workstations (1099 Model)',
            body: 'Each workstation on our floor plan is operated by an independent professional barber. Digital tips sent through "My Profile" go 100% directly to the barber who performed your service.',
          },
        ],
      },
    },
    saveSystem: {
      save: 'Save',
      saving: 'Saving...',
      saved: 'Saved! ✓',
      saveFloorPlan: 'Save Floor Plan',
      saveService: 'Save Service',
      saveChanges: 'Save Changes',
      saveProfile: 'Save Hair Profile',
      saveSettings: 'Save Settings',
      saveSchedule: 'Save Schedule',
      unsavedBadge: 'Unsaved changes',
      unsavedTitle: 'You have unsaved changes',
      unsavedMessage:
        'You have modified fields in this view. Would you like to save your changes before closing or discard them?',
      discardAndClose: 'Discard & Close',
      saveAndClose: 'Save & Close',
      keepEditing: 'Keep Editing',
      toastFloorSaved:
        '2D architectural floor plan saved to localStorage and updated on the public map.',
      toastServiceSaved:
        'Service validated and saved to the public catalog and booking selector.',
      toastBarberSaved:
        'Workstation details, specialty, and status synced with the 2D floor map.',
      toastProfileSaved:
        'VIP hair profile, haircut notes, and contact details saved successfully.',
      toastSettingsSaved:
        'Sponsor placements, affiliate links, and ad network rates saved.',
      toastScheduleSaved:
        'Weekly operating hours and schedule saved successfully.',
    },
  },

  fr: {
    brand: {
      subtitle: 'Haute Coiffure Dominicaine · Précision Chirurgicale',
    },
    nav: {
      book: 'Réserver',
      tryOn: 'Essayer une Coupe IA',
      profile: 'Ma Fiche',
      catalog: 'Catalogue & Grooming',
      tvScreen: 'Écran TV',
      myChair: 'Mon Fauteuil',
      admin: 'Admin',
      freeChairs: 'Libres',
      staffAccess: 'Accès Équipe',
      logout: 'Quitter',
      bookTurnNow: 'Réserver un Rendez-vous',
      close: 'Fermer',
      closeView: 'Fermer la Vue',
      bookDesc: 'Choisissez votre fauteuil sans attente',
      bookBadge: 'EN DIRECT',
      tryOnDesc: 'Essayez des coupes sur votre visage',
      tryOnBadge: 'MIROIR IA',
      profileDesc: 'Historique de coupes, points et notes',
      profileBadge: 'VIP QR',
      catalogDesc: 'Découvrez fades, barbe et tarifs',
      catalogBadge: 'GROOMING',
      freeChairsLabel: 'Libres',
      scrollToMapHint: 'Aller au plan 2D des fauteuils en temps réel',
      vipPointsTitle: 'Ouvrir Ma Fiche Capillaire et Points VIP',
      cartTitle: 'Ouvrir la boutique et le panier',
      adminBadge: 'ADMIN',
      adminTitle: 'Basculer la vue Administration et Barbiers',
      signOutTitle: 'Déconnexion',
      signInTitle: 'Connexion équipe / Changer de rôle',
    },
    hero: {
      kicker: 'EXPÉRIENCE DE GROOMING & HAUTE COIFFURE',
      title: 'Réservez votre fauteuil en temps réel sans attente',
      description:
        'Explorez le plan 2D en direct du salon, choisissez votre barbier de confiance ou essayez une coupe grâce à l’intelligence artificielle avant de vous asseoir dans le fauteuil.',
      ctaTryOn: 'Essayer une Coupe IA',
      ctaCatalog: 'Catalogue & Grooming',
      step1Title: '1. Choisissez votre Coupe / Service',
      step1Desc: 'Tarifs transparents et avantages VIP automatiques',
      step2Title: '2. Choisissez votre Barbier sur la Carte',
      step2Desc: 'Touchez n’importe quel poste sur le plan 2D en temps réel',
      step3Title: '3. Date, Heure et Confirmation',
      step3Desc: 'Confirmation immédiate avec points VIP et reçu WhatsApp',
    },
    mapSection: {
      kicker: '',
      title: 'MAPA VISUAL DE ESTACIONES',
      subtitle: 'Vue interactive en direct',
      statusFree: 'Libre',
      statusInCut: 'En Coupe',
      statusBreak: 'Pause',
      selectedChairBadge: 'SÉLECTIONNÉ',
      specialtyLabel: 'Spécialité',
      notifyWhenFree: 'M’alerter dès que le fauteuil se libère',
      notifyActive: 'Alerte activée à la libération',
    },
    bookingSection: {
      kicker: 'RÉSERVATION SYNCHRONISÉE AVEC LE PLAN 2D',
      title: 'Planifiez votre Rendez-vous',
      step1Label: '1. Service',
      step2Label: '2. Barbier / Fauteuil',
      step3Label: '3. Date, Heure et Vos Coordonnées',
      confirmBtn: 'Confirmer la Réservation',
      existingClientNotice:
        'Ce numéro possède déjà une fiche VIP enregistrée. Redirection vers Ma Fiche...',
      allowBookingOnBreakLabel:
        'Autoriser les réservations pendant ma pause',
      availableOnBreakTag: 'Disponible sur demande en pause',
    },
    footer: {
      rightsReserved: 'Tous droits réservés.',
      privacyPolicy: 'Politique de Confidentialité',
      termsOfUse: "Conditions d'Utilisation",
      contact: 'Contact',
    },
    creatorModal: {
      headerTag: 'CRÉATEUR ET ARCHITECTE DU PROJET',
      name: 'Cesil Roa',
      roleTitle:
        "Analyste Senior des Systèmes d'Affaires | Gestion des Exigences et Amélioration des Processus",
      location: 'Pennsylvania, United States',
      availabilityBadge: 'Open to Remote & Hybrid Opportunities in the US',
      summary:
        "Analyste Senior des Systèmes d'Affaires avec plus de 10 ans d'expérience reliant les besoins stratégiques aux solutions technologiques grâce à l'analyse des systèmes, la documentation des exigences, l'automatisation des processus et la visualisation de données. Appliquant son expertise pour structurer des informations complexes et les transformer en outils pratiques, il a conçu et développé cette plateforme numérique interactive.",
      specialtiesHeading: 'SPÉCIALITÉS CLÉS',
      specialties: [
        'Systems Analysis',
        'Requirements Management',
        'Process Improvement',
        'SQL & Power BI',
        'SharePoint / M365',
        'Agile / Azure DevOps',
        'Multilingual (EN/ES/FR)',
      ],
      linkedinButton: 'Se connecter sur LinkedIn',
      copyEmail: "Copier l'email",
      copiedEmail: 'Copié ! ✓',
      sendEmail: 'Envoyer un email',
    },
    legalModal: {
      closeButton: 'Fermer',
      lastUpdatedLabel: 'Dernière mise à jour : Décembre 2026',
      privacy: {
        badge: 'CONFIDENTIALITÉ ET PROTECTION DES DONNÉES',
        title: 'Politique de Confidentialité',
        subtitle:
          'Transparence totale concernant vos données de réservation, vos simulations IA et le stockage local.',
        sections: [
          {
            heading: '1. Données de Réservation et Confirmation WhatsApp',
            body: 'Les informations saisies lors de la prise de rendez-vous (nom, numéro de téléphone mobile, barbier choisi, date et heure) sont utilisées exclusivement pour gérer votre visite au salon, créditer vos points de fidélité VIP et générer votre confirmation directe via WhatsApp. Vos données ne sont jamais vendues ni partagées avec des tiers.',
          },
          {
            heading: "2. Photos et Caméra dans le Simulateur d'Essayage IA",
            body: "Les photos capturées par votre caméra ou téléchargées dans le module d'Essayage Virtuel IA sont traitées uniquement en mémoire vive pendant votre session active afin de générer l'aperçu de la coupe. Aucune photo n'est conservée sur des serveurs externes et le flux caméra est coupé immédiatement à la fermeture du module.",
          },
          {
            heading: '3. Stockage Local (localStorage) et Préférences',
            body: "Cette application utilise le stockage local du navigateur (localStorage) pour mémoriser votre langue (ES/EN/FR), conserver votre fiche technique capillaire, sauvegarder l'agencement du plan 2D et gérer vos alertes de disponibilité sans cookies publicitaires intrusifs.",
          },
          {
            heading: '4. Droits des Utilisateurs et Suppression des Données',
            body: 'Vous pouvez modifier ou supprimer votre fiche client, votre historique local de rendez-vous et vos préférences à tout moment depuis la section « Ma Fiche » ou en effaçant les données locales de votre navigateur.',
          },
        ],
      },
      terms: {
        badge: 'CONDITIONS DE SERVICE',
        title: "Conditions d'Utilisation",
        subtitle:
          "Règles de fonctionnement pour les réservations en ligne, le simulateur de coupe IA et le service au fauteuil.",
        sections: [
          {
            heading: '1. Ponctualité et Délai de Tolérance des Rendez-vous',
            body: "Nous vous recommandons d'arriver 5 minutes avant l'heure prévue. Afin de respecter l'emploi du temps de chaque client et de chaque barbier indépendant (modèle 1099), un délai de grâce maximum de 10 minutes est accordé avant la réattribution du fauteuil à la file d'attente en direct.",
          },
          {
            heading: '2. Caractère Illustratif des Aperçus Générés par IA',
            body: "Les simulations générées dans le module d'Essayage IA constituent un repère visuel et indicatif pour faciliter l'échange avec votre barbier. Le résultat final dépend de la nature de vos cheveux, de leur densité, de votre morphologie et du diagnostic réalisé au fauteuil.",
          },
          {
            heading: "3. Politique d'Annulation et de Report",
            body: 'Si vous devez annuler ou déplacer votre rendez-vous, merci de nous prévenir au moins 2 heures à l’avance via la plateforme ou le lien WhatsApp de votre confirmation afin de libérer le créneau.',
          },
          {
            heading: '4. Exploitation Indépendante des Fauteuils (Modèle 1099)',
            body: 'Chaque poste du plan architectural est opéré par un maître barbier indépendant. Les pourboires numériques envoyés depuis « Ma Fiche » sont reversés à 100 % au barbier ayant réalisé votre prestation.',
          },
        ],
      },
    },
    saveSystem: {
      save: 'Enregistrer',
      saving: 'Enregistrement...',
      saved: 'Enregistré ! ✓',
      saveFloorPlan: 'Enregistrer le Plan',
      saveService: 'Enregistrer le Service',
      saveChanges: 'Enregistrer les Modifications',
      saveProfile: 'Enregistrer la Fiche',
      saveSettings: 'Enregistrer la Configuration',
      saveSchedule: 'Enregistrer les Horaires',
      unsavedBadge: 'Modifications non enregistrées',
      unsavedTitle: 'Vous avez des modifications non enregistrées',
      unsavedMessage:
        'Vous avez modifié des données dans cette vue. Voulez-vous enregistrer vos modifications avant de fermer ou les ignorer ?',
      discardAndClose: 'Ignorer et Fermer',
      saveAndClose: 'Enregistrer et Fermer',
      keepEditing: "Continuer l'Édition",
      toastFloorSaved:
        'Plan architectural 2D enregistré dans localStorage et mis à jour sur la carte publique.',
      toastServiceSaved:
        'Service validé et enregistré dans le catalogue public et le sélecteur de rendez-vous.',
      toastBarberSaved:
        'Données du poste, spécialité et statut synchronisés avec le plan 2D.',
      toastProfileSaved:
        'Fiche capillaire VIP, notes de coupe et coordonnées enregistrées avec succès.',
      toastSettingsSaved:
        'Configuration des sponsors locaux, liens affiliés et tarifs enregistrée.',
      toastScheduleSaved:
        "Horaires hebdomadaires et heures d'ouverture enregistrés avec succès.",
    },
  },
};
