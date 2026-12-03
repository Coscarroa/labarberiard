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
  tvSponsorSystem: {
    uploadImageLabel: string;
    uploadFileBtn: string;
    imageUrlPlaceholder: string;
    imagePreviewLabel: string;
    shortDescLabel: string;
    shortDescPlaceholder: string;
    showOnTvLabel: string;
    showOnTvHint: string;
    widgetBadge: string;
    widgetTitle: string;
    widgetSubtitle: string;
    carouselModeBtn: string;
    pinnedModeBadge: string;
    carouselActiveBadge: string;
    noTvSponsorsMsg: string;
    defaultTvScreenText: string;
    pinToTvBtn: string;
    pinnedNowBtn: string;
    tvPopupBadge: string;
    tvPopupRedeemBtn: string;
    tvPopupCloseBtn: string;
    tvLiveBadge: string;
    editWidgetBtn: string;
    modalBadge: string;
    modalTitle: string;
    modalSubtitle: string;
    selectSponsorLabel: string;
    autoRotationOption: string;
    sponsorNameLabel: string;
    visualAndTimingHeading: string;
    rotationIntervalLabel: string;
    cardStyleLabel: string;
    cardStyleGlass: string;
    cardStyleVipGold: string;
    cardStyleFullOverlay: string;
    manualDimensionsHeading: string;
    widthPercentLabel: string;
    heightPercentLabel: string;
    modalSavedToast: string;
    doubleClickEditHint: string;
  };
  adminManual: {
    triggerButton: string;
    modalBadge: string;
    modalTitle: string;
    modalSubtitle: string;
    searchPlaceholder: string;
    closeButton: string;
    chaptersHeading: string;
    checklistHeading: string;
    progressLabel: string;
    whatYouLearnHeading: string;
    keyControlsHeading: string;
    proTipBadge: string;
    interactiveSimHeading: string;
    goToToolBtn: string;
    noSearchResults: string;
  };
  jukebox: {
    triggerBtn: string;
    modalBadge: string;
    modalTitle: string;
    modalSubtitle: string;
    nowPlayingLabel: string;
    requestedByLabel: string;
    votesLabel: string;
    voteBtn: string;
    votedBtn: string;
    allGenresTab: string;
    familySafeToggle: string;
    familySafeActiveBadge: string;
    requestHeading: string;
    songTitlePlaceholder: string;
    artistPlaceholder: string;
    clientNamePlaceholder: string;
    submitSongBtn: string;
    cooldownNotice: string;
    barberControlsHeading: string;
    playNowBtn: string;
    playingNowBadge: string;
    skipTrackBtn: string;
    tvWidgetTitle: string;
    tvWidgetLiveBadge: string;
    explicitFilteredNotice: string;
  };
  familyBooking: {
    modeIndividual: string;
    modeFamily: string;
    familyBadge: string;
    familyDiscountTag: string;
    scheduleModeSimultaneous: string;
    scheduleModeSimultaneousDesc: string;
    scheduleModeConsecutive: string;
    scheduleModeConsecutiveDesc: string;
    guestsHeading: string;
    addGuestBtn: string;
    removeGuestBtn: string;
    guestPlaceholder: string;
    guestRoleFather: string;
    guestRoleSon: string;
    guestRoleBrother: string;
    guestRoleFriend: string;
    subtotalLabel: string;
    familyDiscountLabel: string;
    finalTotalLabel: string;
    whatsappSummaryBtn: string;
    confirmedFamilyTitle: string;
  };
  quickPayTip: {
    triggerBtn: string;
    modalBadge: string;
    modalTitle: string;
    modalSubtitle: string;
    selectBarberLabel: string;
    selectAmountLabel: string;
    customAmountPlaceholder: string;
    paymentMethodsHeading: string;
    copyBtn: string;
    copiedBtn: string;
    qrScanHint: string;
    direct1099Note: string;
    adminHandlesHeading: string;
    zelleLabel: string;
    cashAppLabel: string;
    venmoLabel: string;
    handlesSavedToast: string;
  };
  memberships: {
    triggerBtn: string;
    modalBadge: string;
    modalTitle: string;
    modalSubtitle: string;
    tabPasses: string;
    tabGiftCards: string;
    tabAdminEdit: string;
    perMonthLabel: string;
    cutsPerMonthLabel: string;
    subscribeBtn: string;
    activePassBadge: string;
    remainingCutsLabel: string;
    refillCreditsBtn: string;
    cancelPassBtn: string;
    coveredByPassBadge: string;
    coveredByPassDetail: string;
    giftCardHeading: string;
    giftCardSubtitle: string;
    selectGiftAmountLabel: string;
    recipientNameLabel: string;
    recipientNamePlaceholder: string;
    senderNameLabel: string;
    senderNamePlaceholder: string;
    dedicationLabel: string;
    dedicationPlaceholder: string;
    generateVoucherBtn: string;
    sendWhatsappGiftBtn: string;
    voucherTitle: string;
    voucherCodeLabel: string;
    voucherBalanceLabel: string;
    redeemSectionHeading: string;
    redeemInputPlaceholder: string;
    redeemValidateBtn: string;
    redeemAppliedBadge: string;
    redeemInvalidError: string;
    adminEditHeading: string;
    adminTierNameLabel: string;
    adminTierPriceLabel: string;
    adminTierCutsLabel: string;
    adminTierPerksLabel: string;
    adminSavedToast: string;
  };
  watchParty: {
    triggerBtn: string;
    cardBadge: string;
    cardTitle: string;
    cardSubtitle: string;
    rewardBadgePrefix: string;
    voteForBtn: string;
    yourPickBadge: string;
    totalVotesLabel: string;
    eventClosedBadge: string;
    eventOpenBadge: string;
    adminModalTitle: string;
    adminModalSubtitle: string;
    eventTitleLabel: string;
    eventCategoryLabel: string;
    teamALabel: string;
    teamBLabel: string;
    rewardPointsLabel: string;
    statusToggleLabel: string;
    declareWinnerLabel: string;
    winnerAwardedToast: string;
    presetBaseballBtn: string;
    presetMlbBtn: string;
    presetBoxingBtn: string;
    tvWidgetTitle: string;
    tvWidgetLiveBadge: string;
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
    tvSponsorSystem: {
      uploadImageLabel: 'Imagen del Patrocinador (Archivo o URL)',
      uploadFileBtn: 'Subir Foto (Base64)',
      imageUrlPlaceholder: 'O pega una URL de imagen (https://...)',
      imagePreviewLabel: 'Vista previa en miniatura',
      shortDescLabel: 'Descripción Breve Comercial (máx. 90 caracteres)',
      shortDescPlaceholder:
        'Ej. 20% de descuento en lavado completo presentando tu turno de barbería',
      showOnTvLabel: 'Proyectar en Pantalla TV',
      showOnTvHint: 'Activa o pausa su aparición en el televisor del local y mapa 2D',
      widgetBadge: 'MONITOR LED EN VIVO · CONTROL DE TRANSMISIÓN',
      widgetTitle: 'Widget de Control y Vista Previa de Pantalla TV',
      widgetSubtitle:
        'Supervisa en tiempo real la pauta comercial proyectada en el televisor del salón y en la Pantalla TV del Mapa 2D.',
      carouselModeBtn: 'Modo Carrusel Automático (6s)',
      pinnedModeBadge: 'FIJADO EN PANTALLA',
      carouselActiveBadge: 'ROTACIÓN AUTOMÁTICA 6S',
      noTvSponsorsMsg:
        'No hay patrocinadores activos para TV. Activa el interruptor "Proyectar en Pantalla TV" en cualquier patrocinador.',
      defaultTvScreenText: '📺 LA BARBERÍA TV · EN VIVO',
      pinToTvBtn: 'Fijar en TV',
      pinnedNowBtn: 'Fijado en TV ✓',
      tvPopupBadge: 'PUBLICIDAD EN PANTALLA TV · EN VIVO',
      tvPopupRedeemBtn: 'Ver oferta / Canjear',
      tvPopupCloseBtn: 'Cerrar',
      tvLiveBadge: 'TV EN VIVO',
      editWidgetBtn: '✏️ Editar',
      modalBadge: 'CONFIGURACIÓN DEL WIDGET TV · PATROCINADOR LOCAL',
      modalTitle: 'Personalizar Widget de Patrocinador en Pantalla TV',
      modalSubtitle:
        'Configura el patrocinador activo, sube o cambia su foto, ajusta el tiempo de rotación, estilo de tarjeta y dimensiones exactas en el lienzo TV.',
      selectSponsorLabel: '1. Selección y Carga de Patrocinador',
      autoRotationOption:
        '🔄 Rotación Automática (Carrusel entre patrocinadores activos)',
      sponsorNameLabel: 'Nombre del Patrocinador',
      visualAndTimingHeading: '2. Ajustes Visuales, Estilo y Tiempo',
      rotationIntervalLabel: 'Tiempo de rotación (segundos)',
      cardStyleLabel: 'Estilo de tarjeta en TV',
      cardStyleGlass: 'Cristal Oscuro (Glass)',
      cardStyleVipGold: 'Borde Dorado VIP',
      cardStyleFullOverlay: 'Imagen Completa con Texto Superpuesto',
      manualDimensionsHeading: '3. Dimensiones Manuales Finas en Lienzo TV',
      widthPercentLabel: 'Ancho (%)',
      heightPercentLabel: 'Alto (%)',
      modalSavedToast:
        'Configuración del Widget de Patrocinador TV guardada y actualizada en el lienzo.',
      doubleClickEditHint: 'Doble clic para editar patrocinador y estilo',
    },
    adminManual: {
      triggerButton: '📖 Manual Interactivo',
      modalBadge: 'ONBOARDING DIGITAL · GUÍA OFICIAL DE ADMINISTRACIÓN',
      modalTitle: 'Manual Instructivo e Interactivo del Panel Integral',
      modalSubtitle:
        'Domina las 6 herramientas operativas, arquitectónicas y comerciales de La Barbería RD sin curva de aprendizaje.',
      searchPlaceholder:
        'Buscar tema, ej. guías láser, descansos, TV, WhatsApp, AdSense...',
      closeButton: '✕ Cerrar',
      chaptersHeading: 'ÍNDICE DE LOS 6 CAPÍTULOS',
      checklistHeading: 'CHECKLIST DE CONFIGURACIÓN INICIAL',
      progressLabel: 'Completado',
      whatYouLearnHeading: 'QUÉ APRENDERÁS EN ESTE MÓDULO',
      keyControlsHeading: 'CONTROLES CLAVE Y FLUJO PASO A PASO',
      proTipBadge: 'CONSEJO PRO',
      interactiveSimHeading: 'SIMULACIÓN VISUAL INTERACTIVA',
      goToToolBtn: 'Ir a esta herramienta →',
      noSearchResults:
        'No se encontraron capítulos con ese término. Prueba con "sillas", "descanso", "TV" o "precios".',
    },
    jukebox: {
      triggerBtn: '🎵 La Rockola del Local',
      modalBadge: 'AMBIENTE MUSICAL COLABORATIVO · EN VIVO EN PANTALLA TV',
      modalTitle: 'La Rockola VIP · Música del Salón en Tiempo Real',
      modalSubtitle:
        'Vota por el próximo tema que sonará en la barbería o pide tu canción favorita. Conectado en directo con el Widget #8 de la Pantalla TV.',
      nowPlayingLabel: 'SONANDO AHORA EN EL SALÓN',
      requestedByLabel: 'Pedida por',
      votesLabel: 'votos',
      voteBtn: '🔥 Votar +1',
      votedBtn: '🔥 +1 Votado',
      allGenresTab: 'Todos',
      familySafeToggle: 'Modo Ambiente Familiar (Sin letras explícitas)',
      familySafeActiveBadge: 'AMBIENTE FAMILIAR ACTIVO',
      requestHeading: 'Pedir Canción para la Fila Musical',
      songTitlePlaceholder: 'Título de la canción (ej. Monotonía, Dakiti...)',
      artistPlaceholder: 'Artista (ej. Romeo Santos, Juan Luis Guerra...)',
      clientNamePlaceholder: 'Tu nombre o apodo (ej. Carlos Silla 2)',
      submitSongBtn: 'Agregar a La Rockola',
      cooldownNotice:
        'Límite anti-spam: Puedes pedir 1 canción cada 15 minutos. ¡Sigue votando tus favoritas con 🔥 Votar +1!',
      barberControlsHeading: 'Controles de Cabina (Barbero / Admin)',
      playNowBtn: '▶ Sonando ahora',
      playingNowBadge: 'SONANDO AHORA',
      skipTrackBtn: '⏭ Saltar pista',
      tvWidgetTitle: 'LA ROCKOLA VIP · SONANDO AHORA',
      tvWidgetLiveBadge: 'AUDIO EN VIVO',
      explicitFilteredNotice:
        'Modo Ambiente Familiar activo: ocultando temas marcados como explícitos.',
    },
    familyBooking: {
      modeIndividual: '👤 Reserva Individual (1 persona)',
      modeFamily: '👨‍👦 Reserva Familiar / Padre e Hijo (2+ personas)',
      familyBadge: 'COMBO FAMILIAR MULTI-SILLA',
      familyDiscountTag: '10% OFF en 2do+ cortes',
      scheduleModeSimultaneous: '⚡ Sillas Simultáneas (Misma Hora)',
      scheduleModeSimultaneousDesc:
        'Distintos barberos atendiendo al grupo al mismo tiempo para salir juntos.',
      scheduleModeConsecutive: '⏱ Turnos Consecutivos (Mismo Barbero)',
      scheduleModeConsecutiveDesc:
        'Un solo barbero de confianza atendiendo uno tras otro en bloques seguidos.',
      guestsHeading: 'Integrantes del Grupo (2 a 4 personas)',
      addGuestBtn: '+ Agregar Integrante (máx. 4)',
      removeGuestBtn: 'Quitar',
      guestPlaceholder: 'Nombre (ej. Padre - Roberto / Hijo - Mateo)',
      guestRoleFather: 'Padre / Titular',
      guestRoleSon: 'Hijo / Niño',
      guestRoleBrother: 'Hermano / Familiar',
      guestRoleFriend: 'Acompañante',
      subtotalLabel: 'Subtotal servicios',
      familyDiscountLabel: 'Descuento Combo Familiar (10% en 2do+ cortes)',
      finalTotalLabel: 'Total Grupo con Descuento',
      whatsappSummaryBtn: 'Enviar Resumen Familiar por WhatsApp',
      confirmedFamilyTitle: '¡Reserva Familiar Multi-Silla Confirmada!',
    },
    quickPayTip: {
      triggerBtn: '💸 Pagar / Dejar Propina al Barbero',
      modalBadge: 'PAGO RÁPIDO & PROPINA DIRECTA 100% AL BARBERO',
      modalTitle: 'Pago Directo y Propina Digital (Zelle · CashApp · Venmo)',
      modalSubtitle:
        'Elige el monto, copia el usuario del barbero con 1 toque o escanea su código QR directo sin comisiones.',
      selectBarberLabel: 'Barbero / Estación Destino',
      selectAmountLabel: 'Monto de Propina o Pago Rápido (USD)',
      customAmountPlaceholder: 'Otro monto $',
      paymentMethodsHeading: 'Cuentas Directas del Barbero (1 Toque para Copiar)',
      copyBtn: 'Copiar',
      copiedBtn: '¡Copiado! ✓',
      qrScanHint:
        'Escanea con la cámara de tu móvil para abrir la tarjeta de pago directo de',
      direct1099Note:
        'Modelo 1099: El 100% de tu propina o pago directo va íntegro a la cuenta personal de tu barbero.',
      adminHandlesHeading: 'Cuentas de Pago Directo & Propina (Zelle / CashApp / Venmo)',
      zelleLabel: 'Usuario / Teléfono o Email de Zelle',
      cashAppLabel: '$Cashtag (CashApp)',
      venmoLabel: '@usuario (Venmo)',
      handlesSavedToast:
        'Cuentas de Zelle, CashApp y Venmo del barbero guardadas y sincronizadas.',
    },
    memberships: {
      triggerBtn: '👑 Pase Siempre Fresco',
      modalBadge: 'CLUB VIP DE SUSCRIPCIÓN & GIFT CARDS · LA BARBERÍA RD',
      modalTitle: 'Pase Mensual "Siempre Fresco" & Tarjetas de Regalo Digitales',
      modalSubtitle:
        'Mantén tu corte impecable todo el mes con tarifa plana preferencial o envía un Voucher Digital Dorado por WhatsApp a un familiar o amigo.',
      tabPasses: '👑 Planes Siempre Fresco',
      tabGiftCards: '🎁 Tarjetas de Regalo (WhatsApp)',
      tabAdminEdit: '⚙️ Editar Planes (Admin)',
      perMonthLabel: '/mes',
      cutsPerMonthLabel: 'cortes/mes incluidos',
      subscribeBtn: 'Activar Pase VIP Ahora',
      activePassBadge: 'PASE VIP ACTIVO',
      remainingCutsLabel: 'Cortes disponibles este mes',
      refillCreditsBtn: 'Renovar Ciclo Mensual',
      cancelPassBtn: 'Pausar Suscripción',
      coveredByPassBadge: 'Cubierto por tu Pase VIP ($0 a pagar hoy)',
      coveredByPassDetail:
        'Se descontará 1 crédito de tu Pase Mensual "Siempre Fresco" al confirmar tu turno.',
      giftCardHeading: 'Crea y Envía una Tarjeta de Regalo Digital Dorada',
      giftCardSubtitle:
        'Genera un código único canjeable en Agenda tu Turno y envíalo al instante por WhatsApp.',
      selectGiftAmountLabel: '1. Selecciona el Monto del Regalo (USD)',
      recipientNameLabel: '2. Nombre del Destinatario (Quien recibe)',
      recipientNamePlaceholder: 'Ej. Mi hermano José / Papá Roberto',
      senderNameLabel: '3. De parte de (Tu nombre)',
      senderNamePlaceholder: 'Ej. Carlos Rodríguez',
      dedicationLabel: '4. Dedicatoria Especial',
      dedicationPlaceholder:
        'Ej. ¡Feliz cumpleaños hermano! Pasa por La Barbería RD por tu corte y ritual VIP.',
      generateVoucherBtn: 'Generar Voucher Digital Dorado',
      sendWhatsappGiftBtn: '📲 Enviar Regalo por WhatsApp',
      voucherTitle: 'VOUCHER OFICIAL DE REGALO VIP · LA BARBERÍA RD',
      voucherCodeLabel: 'CÓDIGO ÚNICO DE CANJE',
      voucherBalanceLabel: 'SALDO DISPONIBLE',
      redeemSectionHeading: '🎁 ¿Tienes un Código de Tarjeta de Regalo?',
      redeemInputPlaceholder: 'Ej. RD-GIFT-8492',
      redeemValidateBtn: 'Aplicar Código',
      redeemAppliedBadge: 'Gift Card Aplicada',
      redeemInvalidError: 'Código no encontrado o sin saldo disponible.',
      adminEditHeading: 'Configuración de los 3 Niveles del Pase "Siempre Fresco"',
      adminTierNameLabel: 'Nombre del Plan',
      adminTierPriceLabel: 'Precio Mensual ($ USD)',
      adminTierCutsLabel: 'Créditos de Corte / Mes',
      adminTierPerksLabel: 'Beneficios incluidos (separados por coma)',
      adminSavedToast:
        'Planes del Pase Mensual "Siempre Fresco" actualizados y sincronizados.',
    },
    watchParty: {
      triggerBtn: '🔥 Quiniela & Watch Party',
      cardBadge: 'WATCH PARTY EN VIVO · QUINIELA DEPORTIVA VIP',
      cardTitle: '🔥 Quiniela del Día',
      cardSubtitle:
        'Elige a tu favorito con 1 toque antes de que cierre el evento. Si aciertas, sumas Puntos VIP directo a tu Ficha Capilar.',
      rewardBadgePrefix: 'Premio:',
      voteForBtn: 'Apoyar a',
      yourPickBadge: 'TU PRONÓSTICO ACTIVO',
      totalVotesLabel: 'votos en la barbería',
      eventClosedBadge: 'PRONÓSTICOS CERRADOS',
      eventOpenBadge: 'VOTACIÓN ABIERTA EN SALA',
      adminModalTitle: 'Gestor de Watch Party & Quiniela Deportiva TV',
      adminModalSubtitle:
        'Configura el duelo deportivo del día en la Pantalla TV, define el premio en Puntos VIP y acredita a los ganadores.',
      eventTitleLabel: 'Título del Evento / Transmisión en TV',
      eventCategoryLabel: 'Liga / Categoría Deportiva',
      teamALabel: 'Equipo o Peleador A (Local / Esquina Dorada)',
      teamBLabel: 'Equipo o Peleador B (Visitante / Esquina Esmeralda)',
      rewardPointsLabel: 'Premio en Puntos VIP (ej. +250 pts)',
      statusToggleLabel: 'Pronósticos Abiertos para Clientes',
      declareWinnerLabel: 'Declarar Ganador y Acreditar Puntos VIP',
      winnerAwardedToast:
        'Evento actualizado y Puntos VIP acreditados a los clientes ganadores.',
      presetBaseballBtn: '⚾ Pelota Invernal: Licey vs Águilas',
      presetMlbBtn: '⚾ Serie Mundial: Yankees vs Dodgers',
      presetBoxingBtn: '🥊 Noche de Boxeo Título Mundial',
      tvWidgetTitle: 'WATCH PARTY & QUINIELA EN VIVO',
      tvWidgetLiveBadge: 'QUINIELA TV',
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
    tvSponsorSystem: {
      uploadImageLabel: 'Sponsor Image (Upload File or URL)',
      uploadFileBtn: 'Upload Photo (Base64)',
      imageUrlPlaceholder: 'Or paste an external image URL (https://...)',
      imagePreviewLabel: 'Thumbnail preview',
      shortDescLabel: 'Brief Commercial Description (max 90 chars)',
      shortDescPlaceholder:
        'E.g. 20% off full car wash when showing your barbershop appointment',
      showOnTvLabel: 'Project on TV Display',
      showOnTvHint: 'Enable or pause projection on the shop TV and 2D floor map',
      widgetBadge: 'LIVE LED MONITOR · BROADCAST CONTROLLER',
      widgetTitle: 'TV Display Preview & Broadcast Controller Widget',
      widgetSubtitle:
        'Monitor in real time the commercial ad projected on the barbershop TV and the 2D Floor Map TV screen.',
      carouselModeBtn: 'Auto Carousel Mode (6s)',
      pinnedModeBadge: 'PINNED ON SCREEN',
      carouselActiveBadge: 'AUTO ROTATION 6S',
      noTvSponsorsMsg:
        'No active TV sponsors. Toggle "Project on TV Display" on any sponsor below.',
      defaultTvScreenText: '📺 LA BARBERÍA TV · LIVE',
      pinToTvBtn: 'Pin to TV',
      pinnedNowBtn: 'Pinned on TV ✓',
      tvPopupBadge: 'LIVE TV DISPLAY SPONSOR',
      tvPopupRedeemBtn: 'View Offer / Redeem',
      tvPopupCloseBtn: 'Close',
      tvLiveBadge: 'LIVE TV',
      editWidgetBtn: '✏️ Edit',
      modalBadge: 'TV WIDGET SETTINGS · LOCAL SPONSOR',
      modalTitle: 'Customize Local Sponsor TV Widget',
      modalSubtitle:
        'Configure the active sponsor, upload or replace its photo, adjust rotation timing, card style, and exact dimensions on the TV canvas.',
      selectSponsorLabel: '1. Sponsor Selection & Media Upload',
      autoRotationOption:
        '🔄 Automatic Rotation (Carousel across active sponsors)',
      sponsorNameLabel: 'Sponsor Name',
      visualAndTimingHeading: '2. Visual, Style & Timing Settings',
      rotationIntervalLabel: 'Rotation interval (seconds)',
      cardStyleLabel: 'TV Card Style',
      cardStyleGlass: 'Dark Glass',
      cardStyleVipGold: 'VIP Gold Border',
      cardStyleFullOverlay: 'Full Image with Text Overlay',
      manualDimensionsHeading: '3. Fine Manual Dimensions on TV Canvas',
      widthPercentLabel: 'Width (%)',
      heightPercentLabel: 'Height (%)',
      modalSavedToast:
        'Sponsor TV Widget configuration saved and synced to the canvas.',
      doubleClickEditHint: 'Double-click to edit sponsor and style',
    },
    adminManual: {
      triggerButton: '📖 Interactive Manual',
      modalBadge: 'DIGITAL ONBOARDING · OFFICIAL ADMIN HANDBOOK',
      modalTitle: 'Interactive Control Panel & Operations Manual',
      modalSubtitle:
        'Master all 6 architectural, operational, and monetization modules of La Barbería RD with zero learning curve.',
      searchPlaceholder:
        'Search topic, e.g. laser guides, breaks, TV, WhatsApp, AdSense...',
      closeButton: '✕ Close',
      chaptersHeading: '6-CHAPTER INTERACTIVE INDEX',
      checklistHeading: 'INITIAL SETUP CHECKLIST',
      progressLabel: 'Completed',
      whatYouLearnHeading: 'WHAT YOU WILL LEARN IN THIS MODULE',
      keyControlsHeading: 'KEY CONTROLS & STEP-BY-STEP WORKFLOW',
      proTipBadge: 'PRO TIP',
      interactiveSimHeading: 'INTERACTIVE VISUAL SIMULATION',
      goToToolBtn: 'Go to this tool →',
      noSearchResults:
        'No chapters matched your search. Try "chairs", "break", "TV", or "pricing".',
    },
    jukebox: {
      triggerBtn: '🎵 Shop VIP Jukebox',
      modalBadge: 'COLLABORATIVE LATIN MUSIC · LIVE ON TV DISPLAY',
      modalTitle: 'La Rockola VIP · Live Barbershop Music Queue',
      modalSubtitle:
        'Vote for the next track playing in the shop or request your favorite Latin hit. Connected live to TV Widget #8.',
      nowPlayingLabel: 'NOW PLAYING IN THE SHOP',
      requestedByLabel: 'Requested by',
      votesLabel: 'votes',
      voteBtn: '🔥 Vote +1',
      votedBtn: '🔥 +1 Voted',
      allGenresTab: 'All Genres',
      familySafeToggle: 'Family-Friendly Mode (No explicit lyrics)',
      familySafeActiveBadge: 'FAMILY-SAFE MODE ACTIVE',
      requestHeading: 'Request a Song for the Queue',
      songTitlePlaceholder: 'Song title (e.g. Propuesta Indecente, Tití Me Preguntó...)',
      artistPlaceholder: 'Artist (e.g. Romeo Santos, Juan Luis Guerra...)',
      clientNamePlaceholder: 'Your name or chair (e.g. Carlos Chair 2)',
      submitSongBtn: 'Add to Jukebox Queue',
      cooldownNotice:
        'Anti-spam limit: You can request 1 song every 15 minutes. Keep voting for your favorites with 🔥 Vote +1!',
      barberControlsHeading: 'Booth Controls (Barber / Admin)',
      playNowBtn: '▶ Play Now',
      playingNowBadge: 'NOW PLAYING',
      skipTrackBtn: '⏭ Skip Track',
      tvWidgetTitle: 'VIP JUKEBOX · NOW PLAYING',
      tvWidgetLiveBadge: 'LIVE AUDIO',
      explicitFilteredNotice:
        'Family-Friendly Mode active: hiding tracks marked as explicit.',
    },
    familyBooking: {
      modeIndividual: '👤 Individual Booking (1 person)',
      modeFamily: '👨‍👦 Family / Father & Son Booking (2+ people)',
      familyBadge: 'MULTI-CHAIR FAMILY COMBO',
      familyDiscountTag: '10% OFF on 2nd+ cuts',
      scheduleModeSimultaneous: '⚡ Simultaneous Chairs (Same Time)',
      scheduleModeSimultaneousDesc:
        'Different barbers serving your group at the exact same time so you finish together.',
      scheduleModeConsecutive: '⏱ Consecutive Slots (Same Barber)',
      scheduleModeConsecutiveDesc:
        'One trusted barber serving your group back-to-back in sequential time slots.',
      guestsHeading: 'Group Members (2 to 4 people)',
      addGuestBtn: '+ Add Family Member (max 4)',
      removeGuestBtn: 'Remove',
      guestPlaceholder: 'Name (e.g. Father - Roberto / Son - Mateo)',
      guestRoleFather: 'Father / Primary',
      guestRoleSon: 'Son / Kid',
      guestRoleBrother: 'Brother / Relative',
      guestRoleFriend: 'Guest',
      subtotalLabel: 'Services Subtotal',
      familyDiscountLabel: 'Family Combo Discount (10% off 2nd+ cuts)',
      finalTotalLabel: 'Discounted Group Total',
      whatsappSummaryBtn: 'Send Consolidated Family Summary via WhatsApp',
      confirmedFamilyTitle: 'Multi-Chair Family Booking Confirmed!',
    },
    quickPayTip: {
      triggerBtn: '💸 Pay / Tip Your Barber',
      modalBadge: 'FAST PAY & 100% DIRECT BARBER TIP',
      modalTitle: 'Direct Payment & Digital Tip (Zelle · CashApp · Venmo)',
      modalSubtitle:
        'Choose an amount, copy your barber’s handle with 1 tap, or scan their direct QR code with zero fees.',
      selectBarberLabel: 'Target Barber / Workstation',
      selectAmountLabel: 'Quick Tip or Payment Amount (USD)',
      customAmountPlaceholder: 'Custom $',
      paymentMethodsHeading: 'Barber Direct Accounts (1-Tap Copy)',
      copyBtn: 'Copy',
      copiedBtn: 'Copied! ✓',
      qrScanHint:
        'Scan with your phone camera to open the direct payment card for',
      direct1099Note:
        '1099 Model: 100% of your tip or direct payment goes straight to your barber’s personal account.',
      adminHandlesHeading: 'Direct Pay & Tip Accounts (Zelle / CashApp / Venmo)',
      zelleLabel: 'Zelle Phone / Email / Handle',
      cashAppLabel: '$Cashtag (CashApp)',
      venmoLabel: '@username (Venmo)',
      handlesSavedToast:
        'Barber Zelle, CashApp, and Venmo accounts saved and synced.',
    },
    memberships: {
      triggerBtn: '👑 Siempre Fresco Pass',
      modalBadge: 'VIP SUBSCRIPTION CLUB & GIFT CARDS · LA BARBERÍA RD',
      modalTitle: '"Siempre Fresco" Monthly Pass & Digital Gift Cards',
      modalSubtitle:
        'Keep your fade sharp all month at a flat VIP rate or send a Golden Digital Voucher via WhatsApp to family or friends.',
      tabPasses: '👑 Siempre Fresco Plans',
      tabGiftCards: '🎁 Digital Gift Cards (WhatsApp)',
      tabAdminEdit: '⚙️ Edit Tiers (Admin)',
      perMonthLabel: '/mo',
      cutsPerMonthLabel: 'cuts/month included',
      subscribeBtn: 'Activate VIP Pass Now',
      activePassBadge: 'ACTIVE VIP PASS',
      remainingCutsLabel: 'Available cuts this month',
      refillCreditsBtn: 'Renew Monthly Cycle',
      cancelPassBtn: 'Pause Subscription',
      coveredByPassBadge: 'Covered by your VIP Pass ($0 due today)',
      coveredByPassDetail:
        '1 credit will be deducted from your "Siempre Fresco" Monthly Pass upon booking confirmation.',
      giftCardHeading: 'Create & Send a Golden Digital Gift Card',
      giftCardSubtitle:
        'Generate a unique redeemable voucher code for appointment booking and send it right away on WhatsApp.',
      selectGiftAmountLabel: '1. Select Gift Amount (USD)',
      recipientNameLabel: '2. Recipient Name',
      recipientNamePlaceholder: 'e.g. My brother Jose / Dad Roberto',
      senderNameLabel: '3. From (Your Name)',
      senderNamePlaceholder: 'e.g. Carlos Rodriguez',
      dedicationLabel: '4. Personal Dedication Message',
      dedicationPlaceholder:
        'e.g. Happy Birthday bro! Stop by La Barbería RD for your VIP haircut and hot towel ritual.',
      generateVoucherBtn: 'Generate Golden Digital Voucher',
      sendWhatsappGiftBtn: '📲 Send Gift via WhatsApp',
      voucherTitle: 'OFFICIAL VIP GIFT VOUCHER · LA BARBERÍA RD',
      voucherCodeLabel: 'UNIQUE REDEMPTION CODE',
      voucherBalanceLabel: 'AVAILABLE BALANCE',
      redeemSectionHeading: '🎁 Have a Gift Card Code?',
      redeemInputPlaceholder: 'e.g. RD-GIFT-8492',
      redeemValidateBtn: 'Apply Code',
      redeemAppliedBadge: 'Gift Card Applied',
      redeemInvalidError: 'Code not found or has no remaining balance.',
      adminEditHeading: 'Configure the 3 "Siempre Fresco" Pass Tiers',
      adminTierNameLabel: 'Plan Name',
      adminTierPriceLabel: 'Monthly Price ($ USD)',
      adminTierCutsLabel: 'Haircut Credits / Month',
      adminTierPerksLabel: 'Included perks (comma-separated)',
      adminSavedToast:
        '"Siempre Fresco" Monthly Pass tiers updated and synced.',
    },
    watchParty: {
      triggerBtn: '🔥 Watch Party & Sports Pick',
      cardBadge: 'LIVE WATCH PARTY · VIP SPORTS PICK’EM',
      cardTitle: '🔥 Pick’em of the Day',
      cardSubtitle:
        'Tap your favorite team or fighter before picks lock. Win bonus VIP Points credited straight to your profile.',
      rewardBadgePrefix: 'Prize:',
      voteForBtn: 'Back',
      yourPickBadge: 'YOUR ACTIVE PICK',
      totalVotesLabel: 'barbershop votes',
      eventClosedBadge: 'PICKS LOCKED',
      eventOpenBadge: 'LIVE VOTING OPEN',
      adminModalTitle: 'Watch Party & Live Sports Pick’em TV Manager',
      adminModalSubtitle:
        'Set today’s live sports matchup for the TV Display, define the VIP Points prize, and reward winners.',
      eventTitleLabel: 'Event Title / TV Broadcast',
      eventCategoryLabel: 'League / Sports Category',
      teamALabel: 'Team or Fighter A (Gold Corner)',
      teamBLabel: 'Team or Fighter B (Emerald Corner)',
      rewardPointsLabel: 'VIP Points Prize (e.g. +250 pts)',
      statusToggleLabel: 'Picks Open for Clients',
      declareWinnerLabel: 'Declare Winner & Award VIP Points',
      winnerAwardedToast:
        'Matchup updated and VIP Points awarded to winning clients.',
      presetBaseballBtn: '⚾ Winter League: Licey vs Águilas',
      presetMlbBtn: '⚾ World Series: Yankees vs Dodgers',
      presetBoxingBtn: '🥊 World Title Boxing Night',
      tvWidgetTitle: 'LIVE WATCH PARTY & PICK’EM',
      tvWidgetLiveBadge: 'TV PICK’EM',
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
    tvSponsorSystem: {
      uploadImageLabel: 'Image du Sponsor (Fichier ou URL)',
      uploadFileBtn: 'Télécharger Photo (Base64)',
      imageUrlPlaceholder: "Ou collez l'URL d'une image externe (https://...)",
      imagePreviewLabel: 'Aperçu miniature',
      shortDescLabel: 'Description Commerciale Courte (max. 90 caractères)',
      shortDescPlaceholder:
        'Ex. 20% de réduction sur le lavage complet sur présentation de votre rendez-vous',
      showOnTvLabel: "Projeter sur l'Écran TV",
      showOnTvHint:
        "Activer ou suspendre l'affichage sur le téléviseur du salon et la carte 2D",
      widgetBadge: 'MONITEUR LED EN DIRECT · CONTRÔLE TV',
      widgetTitle: "Widget de Contrôle et Aperçu de l'Écran TV",
      widgetSubtitle:
        "Supervisez en temps réel la publicité projetée sur le téléviseur du salon et sur l'Écran TV du Plan 2D.",
      carouselModeBtn: 'Mode Carrousel Automatique (6s)',
      pinnedModeBadge: "ÉPINGLÉ À L'ÉCRAN",
      carouselActiveBadge: 'ROTATION AUTO 6S',
      noTvSponsorsMsg:
        'Aucun sponsor TV actif. Activez « Projeter sur l’Écran TV » sur un sponsor.',
      defaultTvScreenText: '📺 LA BARBERÍA TV · EN DIRECT',
      pinToTvBtn: 'Épingler sur TV',
      pinnedNowBtn: 'Épinglé sur TV ✓',
      tvPopupBadge: 'PUBLICITÉ ÉCRAN TV · EN DIRECT',
      tvPopupRedeemBtn: "Voir l'offre / Profiter",
      tvPopupCloseBtn: 'Fermer',
      tvLiveBadge: 'TV DIRECT',
      editWidgetBtn: '✏️ Modifier',
      modalBadge: 'CONFIGURATION DU WIDGET TV · SPONSOR LOCAL',
      modalTitle: 'Personnaliser le Widget Sponsor sur l’Écran TV',
      modalSubtitle:
        'Configurez le sponsor actif, téléversez ou changez sa photo, ajustez le temps de rotation, le style de carte et les dimensions exactes sur le canevas TV.',
      selectSponsorLabel: '1. Sélection et Téléversement du Sponsor',
      autoRotationOption:
        '🔄 Rotation Automatique (Carrousel des sponsors actifs)',
      sponsorNameLabel: 'Nom du Sponsor',
      visualAndTimingHeading: '2. Réglages Visuels, Style et Durée',
      rotationIntervalLabel: 'Temps de rotation (secondes)',
      cardStyleLabel: 'Style de carte sur TV',
      cardStyleGlass: 'Verre Sombre (Glass)',
      cardStyleVipGold: 'Bordure Dorée VIP',
      cardStyleFullOverlay: 'Image Pleine avec Texte Superposé',
      manualDimensionsHeading: '3. Dimensions Manuelles Précises sur Canevas TV',
      widthPercentLabel: 'Largeur (%)',
      heightPercentLabel: 'Hauteur (%)',
      modalSavedToast:
        'Configuration du Widget Sponsor TV enregistrée et synchronisée sur le canevas.',
      doubleClickEditHint: 'Double-cliquez pour modifier le sponsor et le style',
    },
    adminManual: {
      triggerButton: '📖 Manuel Interactif',
      modalBadge: 'ONBOARDING NUMÉRIQUE · GUIDE OFFICIEL ADMIN',
      modalTitle: 'Manuel Instructif et Interactif du Panneau Intégral',
      modalSubtitle:
        'Maîtrisez les 6 outils opérationnels, architecturaux et commerciaux de La Barbería RD sans courbe d’apprentissage.',
      searchPlaceholder:
        'Rechercher un sujet, ex. guides laser, pauses, TV, WhatsApp, AdSense...',
      closeButton: '✕ Fermer',
      chaptersHeading: 'INDEX DES 6 CHAPITRES',
      checklistHeading: 'CHECKLIST DE CONFIGURATION INITIALE',
      progressLabel: 'Terminé',
      whatYouLearnHeading: 'CE QUE VOUS APPRENDREZ DANS CE MODULE',
      keyControlsHeading: 'COMMANDES CLÉS ET ÉTAPES PRATIQUES',
      proTipBadge: 'CONSEIL PRO',
      interactiveSimHeading: 'SIMULATION VISUELLE INTERACTIVE',
      goToToolBtn: 'Aller à cet outil →',
      noSearchResults:
        'Aucun chapitre trouvé. Essayez « fauteuils », « pause », « TV » ou « tarifs ».',
    },
    jukebox: {
      triggerBtn: '🎵 Le Jukebox du Salon',
      modalBadge: 'AMBIANCE MUSICALE COLLABORATIVE · EN DIRECT SUR TV',
      modalTitle: 'La Rockola VIP · Musique du Salon en Temps Réel',
      modalSubtitle:
        'Votez pour le prochain titre diffusé au salon ou demandez votre morceau préféré. Connecté en direct au Widget #8 de l’Écran TV.',
      nowPlayingLabel: 'EN COURS DE LECTURE AU SALON',
      requestedByLabel: 'Demandé par',
      votesLabel: 'votes',
      voteBtn: '🔥 Voter +1',
      votedBtn: '🔥 +1 Voté',
      allGenresTab: 'Tous',
      familySafeToggle: 'Mode Ambiance Familiale (Sans paroles explicites)',
      familySafeActiveBadge: 'AMBIANCE FAMILIALE ACTIVE',
      requestHeading: 'Demander une Chanson pour la File',
      songTitlePlaceholder: 'Titre de la chanson (ex. Obsesión, Danza Kuduro...)',
      artistPlaceholder: 'Artiste (ex. Romeo Santos, Juan Luis Guerra...)',
      clientNamePlaceholder: 'Votre prénom ou fauteuil (ex. Carlos Fauteuil 2)',
      submitSongBtn: 'Ajouter au Jukebox',
      cooldownNotice:
        'Limite anti-spam : Vous pouvez demander 1 chanson toutes les 15 minutes. Continuez à voter avec 🔥 Voter +1 !',
      barberControlsHeading: 'Commandes Cabine (Barbier / Admin)',
      playNowBtn: '▶ Lire maintenant',
      playingNowBadge: 'EN LECTURE',
      skipTrackBtn: '⏭ Piste suivante',
      tvWidgetTitle: 'LA ROCKOLA VIP · EN LECTURE',
      tvWidgetLiveBadge: 'AUDIO DIRECT',
      explicitFilteredNotice:
        'Mode Ambiance Familiale actif : titres explicites masqués.',
    },
    familyBooking: {
      modeIndividual: '👤 Réservation Individuelle (1 personne)',
      modeFamily: '👨‍👦 Réservation Famille / Père & Fils (2+ personnes)',
      familyBadge: 'COMBO FAMILLE MULTI-FAUTEUILS',
      familyDiscountTag: '-10% dès la 2e coupe',
      scheduleModeSimultaneous: '⚡ Fauteuils Simultanés (Même Heure)',
      scheduleModeSimultaneousDesc:
        'Différents barbiers coiffent le groupe en même temps pour finir ensemble.',
      scheduleModeConsecutive: '⏱ Créneaux Consécutifs (Même Barbier)',
      scheduleModeConsecutiveDesc:
        'Un seul barbier de confiance coiffe le groupe l’un après l’autre.',
      guestsHeading: 'Membres du Groupe (2 à 4 personnes)',
      addGuestBtn: '+ Ajouter un Membre (max. 4)',
      removeGuestBtn: 'Retirer',
      guestPlaceholder: 'Nom (ex. Père - Roberto / Fils - Mateo)',
      guestRoleFather: 'Père / Titulaire',
      guestRoleSon: 'Fils / Enfant',
      guestRoleBrother: 'Frère / Proche',
      guestRoleFriend: 'Accompagnant',
      subtotalLabel: 'Sous-total prestations',
      familyDiscountLabel: 'Remise Combo Famille (-10% dès la 2e coupe)',
      finalTotalLabel: 'Total Groupe avec Remise',
      whatsappSummaryBtn: 'Envoyer le Récapitulatif Famille sur WhatsApp',
      confirmedFamilyTitle: 'Réservation Famille Multi-Fauteuils Confirmée !',
    },
    quickPayTip: {
      triggerBtn: '💸 Payer / Laisser un Pourboire',
      modalBadge: 'PAIEMENT RAPIDE & POURBOIRE 100% DIRECT AU BARBIER',
      modalTitle: 'Paiement Direct et Pourboire Numérique (Zelle · CashApp · Venmo)',
      modalSubtitle:
        'Choisissez le montant, copiez le compte du barbier en 1 geste ou scannez son code QR direct sans frais.',
      selectBarberLabel: 'Barbier / Fauteuil Destinataire',
      selectAmountLabel: 'Montant du Pourboire ou Paiement (USD)',
      customAmountPlaceholder: 'Autre montant $',
      paymentMethodsHeading: 'Comptes Directs du Barbier (Copie en 1 clic)',
      copyBtn: 'Copier',
      copiedBtn: 'Copié ! ✓',
      qrScanHint:
        'Scannez avec l’appareil photo de votre téléphone pour ouvrir la carte de paiement de',
      direct1099Note:
        'Modèle 1099 : 100 % de votre pourboire ou paiement direct est versé sur le compte personnel de votre barbier.',
      adminHandlesHeading: 'Comptes de Paiement Direct & Pourboire (Zelle / CashApp / Venmo)',
      zelleLabel: 'Téléphone / Email / Compte Zelle',
      cashAppLabel: '$Cashtag (CashApp)',
      venmoLabel: '@utilisateur (Venmo)',
      handlesSavedToast:
        'Comptes Zelle, CashApp et Venmo du barbier enregistrés et synchronisés.',
    },
    memberships: {
      triggerBtn: '👑 Pass Siempre Fresco',
      modalBadge: 'CLUB D’ABONNEMENT VIP & CARTES CADEAUX · LA BARBERÍA RD',
      modalTitle: 'Pass Mensuel "Siempre Fresco" & Cartes Cadeaux Numériques',
      modalSubtitle:
        'Gardez une coupe impeccable tout le mois au tarif VIP ou envoyez un Bon Cadeau Doré par WhatsApp à un proche.',
      tabPasses: '👑 Formules Siempre Fresco',
      tabGiftCards: '🎁 Cartes Cadeaux (WhatsApp)',
      tabAdminEdit: '⚙️ Modifier Offres (Admin)',
      perMonthLabel: '/mois',
      cutsPerMonthLabel: 'coupes/mois incluses',
      subscribeBtn: 'Activer le Pass VIP',
      activePassBadge: 'PASS VIP ACTIF',
      remainingCutsLabel: 'Coupes disponibles ce mois-ci',
      refillCreditsBtn: 'Renouveler le Cycle Mensuel',
      cancelPassBtn: 'Suspendre l’Abonnement',
      coveredByPassBadge: 'Couvert par votre Pass VIP (0 $ à payer aujourd’hui)',
      coveredByPassDetail:
        '1 crédit sera déduit de votre Pass Mensuel "Siempre Fresco" lors de la confirmation.',
      giftCardHeading: 'Créez et Envoyez une Carte Cadeau Numérique Dorée',
      giftCardSubtitle:
        'Générez un code unique utilisable lors de la réservation et envoyez-le instantanément sur WhatsApp.',
      selectGiftAmountLabel: '1. Choisissez le Montant du Cadeau (USD)',
      recipientNameLabel: '2. Nom du Destinataire',
      recipientNamePlaceholder: 'Ex. Mon frère José / Papa Roberto',
      senderNameLabel: '3. De la part de (Votre nom)',
      senderNamePlaceholder: 'Ex. Carlos Rodríguez',
      dedicationLabel: '4. Dédicace Personnelle',
      dedicationPlaceholder:
        'Ex. Joyeux anniversaire ! Passe chez La Barbería RD pour ta coupe et ton rituel barbe VIP.',
      generateVoucherBtn: 'Générer le Bon Numérique Doré',
      sendWhatsappGiftBtn: '📲 Envoyer le Cadeau par WhatsApp',
      voucherTitle: 'BON CADEAU OFFICIEL VIP · LA BARBERÍA RD',
      voucherCodeLabel: 'CODE UNIQUE D’UTILISATION',
      voucherBalanceLabel: 'SOLDE DISPONIBLE',
      redeemSectionHeading: '🎁 Vous avez un Code Carte Cadeau ?',
      redeemInputPlaceholder: 'Ex. RD-GIFT-8492',
      redeemValidateBtn: 'Appliquer le Code',
      redeemAppliedBadge: 'Carte Cadeau Appliquée',
      redeemInvalidError: 'Code introuvable ou solde épuisé.',
      adminEditHeading: 'Configuration des 3 Niveaux du Pass "Siempre Fresco"',
      adminTierNameLabel: 'Nom de la Formule',
      adminTierPriceLabel: 'Prix Mensuel ($ USD)',
      adminTierCutsLabel: 'Crédits Coupe / Mois',
      adminTierPerksLabel: 'Avantages inclus (séparés par des virgules)',
      adminSavedToast:
        'Formules du Pass Mensuel "Siempre Fresco" mises à jour et synchronisées.',
    },
    watchParty: {
      triggerBtn: '🔥 Pronostics & Watch Party',
      cardBadge: 'WATCH PARTY EN DIRECT · PRONOSTICS SPORTIFS VIP',
      cardTitle: '🔥 Pronostic du Jour',
      cardSubtitle:
        'Choisissez votre favori en 1 clic avant la fermeture. Si vous gagnez, recevez des Points VIP sur votre fiche.',
      rewardBadgePrefix: 'Prix :',
      voteForBtn: 'Soutenir',
      yourPickBadge: 'VOTRE PRONOSTIC ACTIF',
      totalVotesLabel: 'votes au salon',
      eventClosedBadge: 'PRONOSTICS FERMÉS',
      eventOpenBadge: 'VOTE EN DIRECT OUVERT',
      adminModalTitle: 'Gestionnaire Watch Party & Pronostics Sportifs TV',
      adminModalSubtitle:
        'Configurez le duel sportif du jour sur l’Écran TV, définissez la récompense en Points VIP et créditez les gagnants.',
      eventTitleLabel: 'Titre de l’Événement / Diffusion TV',
      eventCategoryLabel: 'Ligue / Catégorie Sportive',
      teamALabel: 'Équipe ou Boxeur A (Coin Or)',
      teamBLabel: 'Équipe ou Boxeur B (Coin Émeraude)',
      rewardPointsLabel: 'Récompense en Points VIP (ex. +250 pts)',
      statusToggleLabel: 'Pronostics Ouverts aux Clients',
      declareWinnerLabel: 'Déclarer le Vainqueur & Créditer les Points VIP',
      winnerAwardedToast:
        'Événement mis à jour et Points VIP crédités aux clients gagnants.',
      presetBaseballBtn: '⚾ Ligue Hivernale : Licey vs Águilas',
      presetMlbBtn: '⚾ World Series : Yankees vs Dodgers',
      presetBoxingBtn: '🥊 Soirée Boxe Titre Mondial',
      tvWidgetTitle: 'WATCH PARTY & PRONOSTIC EN DIRECT',
      tvWidgetLiveBadge: 'PRONOSTIC TV',
    },
  },
};
