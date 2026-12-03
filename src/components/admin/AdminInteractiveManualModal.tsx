/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manual Instructivo e Interactivo (`AdminInteractiveManualModal.tsx`)
 * para la vista "PANEL DE CONTROL INTEGRAL · Administración & Configuración General".
 * - Soporte multilenguaje completo (ES / EN / FR).
 * - Buscador en tiempo real por capítulos, palabras clave y controles.
 * - Checklist Interactivo de Configuración Inicial con barra de progreso en localStorage.
 * - Simulador visual interactivo en cada uno de los 6 capítulos y botón de acción directa
 *   "Ir a esta herramienta →" que abre la pestaña exacta y hace scroll suave hacia ella.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  X,
  CheckCircle2,
  Circle,
  Sparkles,
  ArrowRight,
  MapPin,
  Users,
  Scissors,
  Tv,
  MessageSquare,
  TrendingUp,
  Save,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useLanguage, type Locale } from '../../context/LanguageContext';

export type AdminManualTargetTab =
  | 'clientes_crud'
  | 'usuarios'
  | 'mapa'
  | 'catalogo_horarios'
  | 'agenda_global'
  | 'fiscal_scranton'
  | 'pantalla_tv';

export interface AdminInteractiveManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToTool: (targetTab: AdminManualTargetTab, elementId?: string) => void;
}

interface ManualChapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  targetTab: AdminManualTargetTab;
  targetElementId: string;
  keywords: string[];
  whatYouWillLearn: string;
  steps: Array<{
    badge: string;
    heading: string;
    description: string;
  }>;
  proTip: string;
}

interface ChecklistItem {
  id: string;
  label: string;
  chapterId: string;
}

const CHECKLIST_STORAGE_KEY = 'barber_admin_manual_checklist_v1';

const MANUAL_CHECKLIST_BY_LOCALE: Record<Locale, ChecklistItem[]> = {
  es: [
    {
      id: 'chk-1',
      label: '1. Ubicar sillas en el mapa 2D y guardar plano',
      chapterId: 'ch-1',
    },
    {
      id: 'chk-2',
      label: '2. Configurar horarios y regla de descanso de barberos',
      chapterId: 'ch-2',
    },
    {
      id: 'chk-3',
      label: '3. Revisar catálogo de cortes, precios USD y duraciones',
      chapterId: 'ch-3',
    },
    {
      id: 'chk-4',
      label: '4. Cargar primer patrocinador en Pantalla TV',
      chapterId: 'ch-4',
    },
    {
      id: 'chk-5',
      label: '5. Probar fila virtual y recordatorios por WhatsApp',
      chapterId: 'ch-5',
    },
    {
      id: 'chk-6',
      label: '6. Auditar métricas de monetización y guardado seguro',
      chapterId: 'ch-6',
    },
  ],
  en: [
    {
      id: 'chk-1',
      label: '1. Position chairs on the 2D map and save floor plan',
      chapterId: 'ch-1',
    },
    {
      id: 'chk-2',
      label: '2. Configure barber schedules and break booking rules',
      chapterId: 'ch-2',
    },
    {
      id: 'chk-3',
      label: '3. Review haircut catalog, USD prices, and durations',
      chapterId: 'ch-3',
    },
    {
      id: 'chk-4',
      label: '4. Upload your first local sponsor on the TV Display',
      chapterId: 'ch-4',
    },
    {
      id: 'chk-5',
      label: '5. Test virtual walk-in queue and WhatsApp reminders',
      chapterId: 'ch-5',
    },
    {
      id: 'chk-6',
      label: '6. Audit monetization metrics and safe data persistence',
      chapterId: 'ch-6',
    },
  ],
  fr: [
    {
      id: 'chk-1',
      label: '1. Positionner les fauteuils sur le plan 2D et enregistrer',
      chapterId: 'ch-1',
    },
    {
      id: 'chk-2',
      label: '2. Configurer les horaires et règles de pause des barbiers',
      chapterId: 'ch-2',
    },
    {
      id: 'chk-3',
      label: '3. Vérifier le catalogue de coupes, prix USD et durées',
      chapterId: 'ch-3',
    },
    {
      id: 'chk-4',
      label: '4. Charger le premier sponsor sur l’Écran TV',
      chapterId: 'ch-4',
    },
    {
      id: 'chk-5',
      label: '5. Tester la file virtuelle et les rappels WhatsApp',
      chapterId: 'ch-5',
    },
    {
      id: 'chk-6',
      label: '6. Auditer les métriques de monétisation et la sauvegarde',
      chapterId: 'ch-6',
    },
  ],
};

const MANUAL_CHAPTERS_BY_LOCALE: Record<Locale, ManualChapter[]> = {
  es: [
    {
      id: 'ch-1',
      number: 1,
      title: 'Capítulo 1: Editor Arquitectónico 2D (Mapa de Sillas y Mobiliario)',
      subtitle: 'Guías láser (±2%), tirador de esquina (↘) y botón "Igualar Sillas"',
      targetTab: 'mapa',
      targetElementId: 'admin-section-mapa',
      keywords: [
        'mapa',
        'plano',
        'sillas',
        'guias laser',
        'guías láser',
        'igualar sillas',
        'mobiliario',
        'espejos',
        'sofa',
        'redimensionar',
      ],
      whatYouWillLearn:
        'Aprenderás a activar el modo "Editar Distribución", arrastrar sillas, espejos LED, sofás, plantas y Pantalla TV por el salón, y aprovechar las Guías Láser (±2%) para alinear estaciones automáticamente con precisión milimétrica.',
      steps: [
        {
          badge: 'PASO 1',
          heading: 'Activar Edición y Arrastrar con Guías Láser (±2%)',
          description:
            'Dentro de "Config. Mapa", arrastra cualquier silla o mueble. Cuando te acerques al eje de otra estación (±2%), aparecerán líneas láser verdes que encajan el elemento automáticamente.',
        },
        {
          badge: 'PASO 2',
          heading: 'Tirador de Esquina (↘) y Botón "Igualar Sillas"',
          description:
            'Usa el controlador de la esquina inferior derecha (↘) para cambiar el tamaño de cualquier elemento, o pulsa "Igualar Sillas" para que todas las estaciones tengan dimensiones idénticas en móvil, tablet y laptop.',
        },
        {
          badge: 'PASO 3',
          heading: 'Confirmación con "💾 Guardar Plano"',
          description:
            'Finaliza pulsando el botón dorado "💾 Guardar Plano" para persistir las coordenadas porcentuales en localStorage y actualizar el Mapa Visual de Estaciones de los clientes.',
        },
      ],
      proTip:
        'Usa siempre "Igualar Sillas" después de agregar una nueva estación para garantizar una simetría visual perfecta en pantallas móviles y monitores 4K.',
    },
    {
      id: 'ch-2',
      number: 2,
      title: 'Capítulo 2: Directorio de Usuarios & Permisos de Descanso',
      subtitle: 'Perfiles de barberos, estados en vivo y regla de reserva en descanso',
      targetTab: 'usuarios',
      targetElementId: 'admin-section-usuarios',
      keywords: [
        'usuarios',
        'barberos',
        'descanso',
        'permisos',
        'silla',
        'estado',
        'disponible',
        'en corte',
        'rbac',
      ],
      whatYouWillLearn:
        'Cómo gestionar perfiles de barberos, especialidades, comisiones/renta 1099 y estados en vivo (Disponible, En Corte, Descanso), controlando quién puede recibir citas mientras está en pausa.',
      steps: [
        {
          badge: 'CONTROL 1',
          heading: 'Estados en Tiempo Real (Disponible · En Corte · Descanso)',
          description:
            'Cada cambio de estado en el Directorio de Usuarios actualiza al instante el color del anillo LED de la silla en el Mapa 2D y en la Pantalla TV de la sala de espera.',
        },
        {
          badge: 'CONTROL 2',
          heading: 'Interruptor "Permitir reservas durante mi hora de descanso"',
          description:
            'En la fila de cada barbero encontrarás este interruptor. Cuando está ACTIVO, el barbero sigue visible en el Paso 2 de "Agenda tu Turno" con la etiqueta "Disponible bajo solicitud en descanso". Cuando está APAGADO, se oculta automáticamente mientras esté en descanso.',
        },
        {
          badge: 'CONTROL 3',
          heading: 'Guardado Sincronizado de Perfiles',
          description:
            'Al editar el apodo, especialidad o estado de un barbero, pulsa "💾 Guardar Cambios" para sincronizar su ficha con toda la plataforma.',
        },
      ],
      proTip:
        'Activa "Permitir reservas durante mi hora de descanso" en tus barberos más solicitados para no perder reservas de clientes VIP para horas posteriores del día.',
    },
    {
      id: 'ch-3',
      number: 3,
      title: 'Capítulo 3: Gestor de Catálogo de Servicios & Precios',
      subtitle: 'Fades, ritual de barba, precios en USD y bloqueo exacto por minutos',
      targetTab: 'catalogo_horarios',
      targetElementId: 'admin-section-catalogo',
      keywords: [
        'catalogo',
        'catálogo',
        'servicios',
        'precios',
        'fade',
        'taper',
        'barba',
        'duracion',
        'minutos',
        'horario',
      ],
      whatYouWillLearn:
        'Cómo crear, editar o eliminar cortes (Fade, Taper, Ritual de Barba, Combos VIP), ajustar precios en USD y definir la duración exacta en minutos para que el calendario bloquee los bloques horarios sin choques.',
      steps: [
        {
          badge: 'PASO 1',
          heading: 'Crear o Editar Cortes y Combos VIP',
          description:
            'Define el nombre comercial del servicio, su categoría, descripción detallada y los puntos VIP que suma al cliente en cada visita.',
        },
        {
          badge: 'PASO 2',
          heading: 'Precio en USD y Duración Exacta en Minutos',
          description:
            'Asigna la tarifa en dólares (USD) y los minutos reales del servicio (ej. 35 min o 50 min). El motor de agenda usa esta duración para calcular la fila virtual y evitar solapamientos.',
        },
        {
          badge: 'PASO 3',
          heading: 'Publicación Inmediata con "💾 Guardar Servicio"',
          description:
            'Al guardar, el servicio se actualiza en tiempo real tanto en la pestaña pública "Catálogo & Grooming" como en el Paso 1 de reserva.',
        },
      ],
      proTip:
        'Configura duraciones realistas (incluyendo 5 minutos de limpieza de estación) para que el tiempo estimado de la Fila Virtual en la Pantalla TV sea 100% exacto.',
    },
    {
      id: 'ch-4',
      number: 4,
      title: 'Capítulo 4: Pantalla TV & Editor Visual Drag & Drop de Widgets',
      subtitle: 'Publicidad patrocinada, redimensionado libre (Ancho/Alto) y botón ✏️ Editar',
      targetTab: 'pantalla_tv',
      targetElementId: 'admin-section-tv',
      keywords: [
        'tv',
        'pantalla',
        'widgets',
        'patrocinador',
        'anuncio',
        'carrusel',
        'ancho',
        'alto',
        'visibilidad',
        'calibracion',
      ],
      whatYouWillLearn:
        'Cómo subir fotografías y descripciones de Patrocinadores Locales, activar su proyección en TV y usar el Editor Visual de Widgets TV para mover y cambiar libremente el ancho y alto del anuncio.',
      steps: [
        {
          badge: 'PASO 1',
          heading: 'Redimensionamiento Libre (Bordes y Esquina ↘)',
          description:
            'En el Editor Visual Drag & Drop de Widgets TV, selecciona el bloque "Patrocinador TV" y arrastra sus tiradores de borde derecho (ancho), borde inferior (alto) o esquina (↘). El diseño interno se adapta automáticamente según su proporción.',
        },
        {
          badge: 'PASO 2',
          heading: 'Visibilidad de los 7 Widgets y Botón "✏️ Editar"',
          description:
            'En la lista "Visibilidad de los 7 Widgets", usa el interruptor de ojo para mostrar/ocultar bloques y pulsa "✏️ Editar" junto a Patrocinador Local TV (o haz doble clic sobre el widget en el lienzo).',
        },
        {
          badge: 'PASO 3',
          heading: 'Ventana Emergente de Foto, Rotación y Estilo',
          description:
            'Desde el modal podrás subir la foto del patrocinador en Base64, editar su descripción (máx. 90 caracteres), elegir el tiempo de rotación (5s, 10s, 15s, 30s) y el estilo visual (Glass, Borde Dorado VIP o Imagen Completa).',
        },
      ],
      proTip:
        'Alterna entre "Modo TV 4K (16:9)" y "Modo Vertical (9:16)" en la barra superior del lienzo para previsualizar cómo luce tu pauta publicitaria en televisores horizontales o tótems verticales.',
    },
    {
      id: 'ch-5',
      number: 5,
      title: 'Capítulo 5: Fila Virtual, Reservas & Notificaciones WhatsApp',
      subtitle: 'Detección automática de clientes VIP, llamadas y avisos con un clic',
      targetTab: 'agenda_global',
      targetElementId: 'admin-section-agenda',
      keywords: [
        'fila',
        'reservas',
        'whatsapp',
        'telefono',
        'teléfono',
        'otp',
        'mi ficha',
        'recordatorio',
        'agenda',
      ],
      whatYouWillLearn:
        'Cómo funciona la detección automática de clientes registrados (redirección a Mi Ficha si el teléfono ya existe), el registro rápido de llamadas telefónicas y el envío de recordatorios pre-turno con un clic vía WhatsApp.',
      steps: [
        {
          badge: 'FLUJO 1',
          heading: 'Detección Inteligente de Clientes Existentes',
          description:
            'Si un cliente ingresa en "Agenda tu Turno" un número telefónico que ya posee ficha VIP, el sistema muestra un aviso amigable y lo redirige automáticamente a "Mi Ficha" con su teléfono prellenado.',
        },
        {
          badge: 'FLUJO 2',
          heading: 'Recepción Telefónica y Walk-In QR',
          description:
            'Registra en segundos a clientes que llaman por teléfono o escanean el código QR en recepción, asignándoles ticket y barbero en tiempo real.',
        },
        {
          badge: 'FLUJO 3',
          heading: 'Recordatorios y Confirmación Directa por WhatsApp',
          description:
            'Desde la Agenda Global o la Fila Virtual, pulsa el botón de WhatsApp junto a cualquier cliente para enviarle su confirmación o aviso de "¡Tu silla está lista!" con un solo clic.',
        },
      ],
      proTip:
        'Usa el botón verde "Quick Scan QR" en la esquina superior del panel para hacer check-in instantáneo cuando el cliente llega al local con su código VIP.',
    },
    {
      id: 'ch-6',
      number: 6,
      title: 'Capítulo 6: Monetización, Métricas & Respaldo de Datos',
      subtitle: 'Impresiones verificadas, CTR, ingresos por patrocinios y guardado seguro',
      targetTab: 'agenda_global',
      targetElementId: 'admin-section-monetizacion',
      keywords: [
        'monetizacion',
        'monetización',
        'metricas',
        'métricas',
        'ctr',
        'impresiones',
        'clics',
        'adsense',
        'guardar',
        'respaldo',
        '1099',
      ],
      whatYouWillLearn:
        'Cómo leer las impresiones verificadas, el CTR y los ingresos estimados de patrocinadores locales o Google AdSense, además de la importancia de pulsar "💾 Guardar" antes de cerrar cualquier ventana.',
      steps: [
        {
          badge: 'MÉTRICA 1',
          heading: 'Impresiones Verificadas, Clics y CTR en Tiempo Real',
          description:
            'Cada vez que un cliente visualiza o interactúa con la Pantalla TV del Mapa 2D o la vitrina de patrocinadores, el contador auditable registra impresiones, clics e ingresos por CPM/CPC.',
        },
        {
          badge: 'MÉTRICA 2',
          heading: 'Control Fiscal 1099 (Scranton, PA) y Contratos PDF',
          description:
            'Consulta el desglose de Booth Rent de cada barbero independiente y exporta contratos o reportes listos para contabilidad.',
        },
        {
          badge: 'REGLA DE ORO',
          heading: 'Protección contra Pérdida de Datos ("💾 Guardar")',
          description:
            'Todos los formularios cuentan con detección de cambios sin guardar (Dirty State). Pulsa siempre el botón dorado "💾 Guardar" y espera la confirmación verde "¡Guardado! ✓" antes de cerrar.',
        },
      ],
      proTip:
        'Revisa semanalmente qué patrocinador local tiene el CTR más alto en la Pantalla TV del Mapa 2D para ofrecerle paquetes destacados en horario pico.',
    },
  ],
  en: [
    {
      id: 'ch-1',
      number: 1,
      title: 'Chapter 1: 2D Architectural Editor (Chair & Furniture Map)',
      subtitle: 'Laser guides (±2%), corner resize handle (↘), and "Equalize Chairs"',
      targetTab: 'mapa',
      targetElementId: 'admin-section-mapa',
      keywords: [
        'map',
        'floor',
        'chairs',
        'laser guides',
        'equalize',
        'furniture',
        'mirrors',
        'resize',
      ],
      whatYouWillLearn:
        'Learn how to activate "Edit Layout" mode, drag barber chairs, LED mirrors, sofas, and plants, and leverage Laser Guides (±2%) to align workstations automatically.',
      steps: [
        {
          badge: 'STEP 1',
          heading: 'Enable Layout Editing & Snap with Laser Guides (±2%)',
          description:
            'In "Map Config", drag any workstation or furniture item. When aligned within ±2% of another station, green laser guides snap it cleanly into place.',
        },
        {
          badge: 'STEP 2',
          heading: 'Corner Handle (↘) & "Equalize Chairs" Button',
          description:
            'Drag the bottom-right corner handle (↘) to resize elements, or click "Equalize Chairs" so every workstation shares uniform dimensions across mobile, tablet, and desktop.',
        },
        {
          badge: 'STEP 3',
          heading: 'Persist with "💾 Save Floor Plan"',
          description:
            'Click the gold "💾 Save Floor Plan" button to persist percentage coordinates in localStorage and update the live client station map.',
        },
      ],
      proTip:
        'Always click "Equalize Chairs" after adding a new workstation to keep crisp visual symmetry across phones and 4K displays.',
    },
    {
      id: 'ch-2',
      number: 2,
      title: 'Chapter 2: User Directory & Break Booking Permissions',
      subtitle: 'Barber profiles, live chair statuses, and break booking toggle',
      targetTab: 'usuarios',
      targetElementId: 'admin-section-usuarios',
      keywords: [
        'users',
        'barbers',
        'break',
        'permissions',
        'status',
        'available',
        'in cut',
      ],
      whatYouWillLearn:
        'How to manage barber profiles, specialties, and live statuses (Available, In Cut, On Break), plus the visual rule for allowing bookings during break hours.',
      steps: [
        {
          badge: 'CONTROL 1',
          heading: 'Live Statuses (Available · In Cut · On Break)',
          description:
            'Changing a barber status immediately updates the LED ring color on the 2D Floor Map and the waiting room TV Display.',
        },
        {
          badge: 'CONTROL 2',
          heading: '"Allow bookings during my break time" Toggle',
          description:
            'When ACTIVE, the barber remains selectable in Step 2 of "Book Your Appointment" even while on break. When OFF, the barber is automatically hidden during their break.',
        },
        {
          badge: 'CONTROL 3',
          heading: 'Instant Profile Sync',
          description:
            'After editing a barber specialty or break permission, click "💾 Save Changes" to sync across all views.',
        },
      ],
      proTip:
        'Enable "Allow bookings during my break time" for high-demand barbers so VIP clients can still book later slots while the barber takes a break.',
    },
    {
      id: 'ch-3',
      number: 3,
      title: 'Chapter 3: Service Catalog & Pricing Manager',
      subtitle: 'Fades, beard rituals, USD pricing, and exact minute duration blocking',
      targetTab: 'catalogo_horarios',
      targetElementId: 'admin-section-catalogo',
      keywords: [
        'catalog',
        'services',
        'pricing',
        'fade',
        'taper',
        'beard',
        'duration',
        'minutes',
      ],
      whatYouWillLearn:
        'How to create, edit, or delete haircuts (Fade, Taper, Beard Ritual, VIP Combos), adjust USD prices, and set exact durations in minutes so the calendar blocks slots without conflicts.',
      steps: [
        {
          badge: 'STEP 1',
          heading: 'Create or Edit Haircuts & VIP Combos',
          description:
            'Set the service title, category, description, and VIP loyalty points awarded per completed visit.',
        },
        {
          badge: 'STEP 2',
          heading: 'USD Price & Exact Duration in Minutes',
          description:
            'Define the price in USD and exact duration in minutes (e.g. 35m or 50m). The booking engine uses this duration to prevent overlapping appointments.',
        },
        {
          badge: 'STEP 3',
          heading: 'Publish with "💾 Save Service"',
          description:
            'Saving immediately updates both the public "Catalog & Grooming" tab and Step 1 of the booking wizard.',
        },
      ],
      proTip:
        'Include 5 minutes of station sanitization in each service duration so the TV walk-in wait time estimates remain 100% accurate.',
    },
    {
      id: 'ch-4',
      number: 4,
      title: 'Chapter 4: TV Display & Visual Drag & Drop Widget Editor',
      subtitle: 'Local sponsor ads, independent width/height resize, and ✏️ Edit modal',
      targetTab: 'pantalla_tv',
      targetElementId: 'admin-section-tv',
      keywords: [
        'tv',
        'display',
        'widgets',
        'sponsor',
        'ad',
        'carousel',
        'width',
        'height',
        'visibility',
      ],
      whatYouWillLearn:
        'How to upload local sponsor photos and descriptions, enable TV projection, and use the Visual TV Widget Editor to freely move and resize the ad width and height.',
      steps: [
        {
          badge: 'STEP 1',
          heading: 'Free Resizing (Right Edge, Bottom Edge & Corner ↘)',
          description:
            'Select the "Sponsor TV" widget on the canvas and drag its right edge (width), bottom edge (height), or corner handle (↘). Its layout adapts automatically to wide or vertical aspect ratios.',
        },
        {
          badge: 'STEP 2',
          heading: '7-Widget Visibility List & "✏️ Edit" Button',
          description:
            'Toggle any widget on or off from "Widget Visibility" and click "✏️ Edit" next to Local Sponsor TV (or double-click the widget on the canvas).',
        },
        {
          badge: 'STEP 3',
          heading: 'Sponsor Modal: Photo, Rotation Time & Card Style',
          description:
            'Upload a Base64 photo, edit the 90-character commercial description, choose rotation timing (5s, 10s, 15s, 30s), and pick between Dark Glass, VIP Gold Border, or Full Image Overlay.',
        },
      ],
      proTip:
        'Switch between "4K TV Mode (16:9)" and "Vertical Mode (9:16)" above the canvas to preview your layout on both horizontal TVs and vertical entrance totems.',
    },
    {
      id: 'ch-5',
      number: 5,
      title: 'Chapter 5: Virtual Queue, Bookings & WhatsApp Notifications',
      subtitle: 'Automatic existing-client detection, phone call logging, and 1-click alerts',
      targetTab: 'agenda_global',
      targetElementId: 'admin-section-agenda',
      keywords: [
        'queue',
        'bookings',
        'whatsapp',
        'phone',
        'otp',
        'profile',
        'reminder',
        'schedule',
      ],
      whatYouWillLearn:
        'How automatic registered-client detection works (redirecting to My Profile if the phone number already exists), quick phone call logging, and 1-click pre-appointment WhatsApp reminders.',
      steps: [
        {
          badge: 'FLOW 1',
          heading: 'Smart Existing-Client Detection',
          description:
            'If a client enters a phone number in "Book Your Appointment" that already has a VIP record, the app notifies them and redirects to "My Profile" with their phone pre-filled.',
        },
        {
          badge: 'FLOW 2',
          heading: 'Phone Call Logging & QR Walk-In Queue',
          description:
            'Quickly register clients who call the shop or scan the waiting room QR code, assigning them a live ticket and barber.',
        },
        {
          badge: 'FLOW 3',
          heading: '1-Click WhatsApp Reminders & Confirmations',
          description:
            'From the Global Schedule or Walk-In Queue, click the WhatsApp button on any ticket to send an instant confirmation or "Your chair is ready!" alert.',
        },
      ],
      proTip:
        'Use the green "Quick Scan QR" button at the top of the Admin Panel to check in VIP clients in one second when they arrive.',
    },
    {
      id: 'ch-6',
      number: 6,
      title: 'Chapter 6: Monetization, Metrics & Safe Data Persistence',
      subtitle: 'Verified impressions, CTR, sponsor revenue, and "💾 Save" protection',
      targetTab: 'agenda_global',
      targetElementId: 'admin-section-monetizacion',
      keywords: [
        'monetization',
        'metrics',
        'ctr',
        'impressions',
        'clicks',
        'adsense',
        'save',
        'backup',
        '1099',
      ],
      whatYouWillLearn:
        'How to read verified impressions, CTR, and estimated revenue from local sponsors or Google AdSense, plus why clicking "💾 Save" before closing any modal protects your data.',
      steps: [
        {
          badge: 'METRIC 1',
          heading: 'Verified Impressions, Clicks & Live CTR',
          description:
            'Every view or click on the 2D Floor Map TV screen or sponsor strip automatically updates auditable CPM/CPC revenue metrics.',
        },
        {
          badge: 'METRIC 2',
          heading: 'Scranton 1099 Tax Compliance & PDF Contracts',
          description:
            'Track independent barber Booth Rent payments and generate ready-to-sign 1099 PDF agreements.',
        },
        {
          badge: 'GOLDEN RULE',
          heading: 'Dirty-State Protection ("💾 Save")',
          description:
            'Every editor detects unsaved changes. Always click the gold "💾 Save" button and wait for the green "Saved! ✓" state before closing.',
        },
      ],
      proTip:
        'Check weekly which local sponsor achieves the highest CTR on the 2D Map TV screen to upsell premium weekend placements.',
    },
  ],
  fr: [
    {
      id: 'ch-1',
      number: 1,
      title: 'Chapitre 1 : Éditeur Architectural 2D (Plan des Fauteuils)',
      subtitle: 'Guides laser (±2%), poignée de coin (↘) et bouton « Égaliser Fauteuils »',
      targetTab: 'mapa',
      targetElementId: 'admin-section-mapa',
      keywords: [
        'plan',
        'carte',
        'fauteuils',
        'guides laser',
        'egaliser',
        'mobilier',
        'redimensionner',
      ],
      whatYouWillLearn:
        'Comment activer le mode « Modifier la Distribution », déplacer les fauteuils, miroirs LED, canapés et plantes, et utiliser les Guides Laser (±2%) pour aligner les postes automatiquement.',
      steps: [
        {
          badge: 'ÉTAPE 1',
          heading: 'Activer l’Édition et Aligner avec les Guides Laser (±2%)',
          description:
            'Dans « Config. Plan », faites glisser un fauteuil ou meuble. À ±2% d’un autre poste, des guides laser verts l’alignent automatiquement.',
        },
        {
          badge: 'ÉTAPE 2',
          heading: 'Poignée de Coin (↘) et Bouton « Égaliser Fauteuils »',
          description:
            'Utilisez la poignée inférieure droite (↘) pour redimensionner librement, ou cliquez sur « Égaliser Fauteuils » pour uniformiser tous les postes sur mobile, tablette et ordinateur.',
        },
        {
          badge: 'ÉTAPE 3',
          heading: 'Sauvegarder avec « 💾 Enregistrer le Plan »',
          description:
            'Cliquez sur le bouton doré « 💾 Enregistrer le Plan » pour sauvegarder la disposition dans localStorage et mettre à jour la carte publique.',
        },
      ],
      proTip:
        'Cliquez toujours sur « Égaliser Fauteuils » après l’ajout d’un poste afin de garantir une symétrie parfaite sur tous les écrans.',
    },
    {
      id: 'ch-2',
      number: 2,
      title: 'Chapitre 2 : Répertoire des Utilisateurs & Pauses',
      subtitle: 'Profils des barbiers, statuts en direct et règle de réservation en pause',
      targetTab: 'usuarios',
      targetElementId: 'admin-section-usuarios',
      keywords: [
        'utilisateurs',
        'barbiers',
        'pause',
        'permissions',
        'statut',
        'disponible',
      ],
      whatYouWillLearn:
        'Comment gérer les profils des barbiers, leurs spécialités et statuts en direct (Disponible, En Coupe, En Pause), ainsi que l’interrupteur autorisant les réservations pendant la pause.',
      steps: [
        {
          badge: 'CONTRÔLE 1',
          heading: 'Statuts en Temps Réel (Disponible · En Coupe · Pause)',
          description:
            'Chaque changement de statut met immédiatement à jour l’anneau LED du fauteuil sur le Plan 2D et sur l’Écran TV.',
        },
        {
          badge: 'CONTRÔLE 2',
          heading: 'Interrupteur « Autoriser les réservations pendant ma pause »',
          description:
            'Lorsqu’il est ACTIF, le barbier reste visible à l’Étape 2 de « Réserver » même en pause. Lorsqu’il est DÉSACTIVÉ, il est masqué automatiquement pendant sa pause.',
        },
        {
          badge: 'CONTRÔLE 3',
          heading: 'Synchronisation Immédiate',
          description:
            'Après modification d’un profil ou d’une permission, cliquez sur « 💾 Enregistrer » pour synchroniser toute la plateforme.',
        },
      ],
      proTip:
        'Activez l’option de réservation en pause pour vos barbiers vedettes afin de ne manquer aucun rendez-vous VIP pour la fin de journée.',
    },
    {
      id: 'ch-3',
      number: 3,
      title: 'Chapitre 3 : Gestionnaire du Catalogue & Tarifs',
      subtitle: 'Fades, rituel barbe, tarifs en USD et blocage horaire par minutes',
      targetTab: 'catalogo_horarios',
      targetElementId: 'admin-section-catalogo',
      keywords: [
        'catalogue',
        'services',
        'tarifs',
        'prix',
        'fade',
        'barbe',
        'duree',
        'minutes',
      ],
      whatYouWillLearn:
        'Comment créer, modifier ou supprimer des coupes (Fade, Taper, Rituel Barbe, Combos VIP), ajuster les prix en USD et définir la durée exacte en minutes pour éviter tout chevauchement.',
      steps: [
        {
          badge: 'ÉTAPE 1',
          heading: 'Créer ou Modifier des Coupes et Combos VIP',
          description:
            'Définissez le nom du service, sa catégorie, sa description et les points de fidélité VIP attribués.',
        },
        {
          badge: 'ÉTAPE 2',
          heading: 'Prix en USD et Durée Exacte en Minutes',
          description:
            'Indiquez le tarif en USD et la durée réelle en minutes (ex. 35 min). Le calendrier bloque automatiquement le créneau correspondant.',
        },
        {
          badge: 'ÉTAPE 3',
          heading: 'Publication avec « 💾 Enregistrer le Service »',
          description:
            'L’enregistrement met à jour instantanément l’onglet public « Catalogue & Grooming » et le sélecteur de rendez-vous.',
        },
      ],
      proTip:
        'Ajoutez 5 minutes de désinfection du poste dans la durée de chaque service pour que le temps d’attente estimé sur l’Écran TV soit ultra-précis.',
    },
    {
      id: 'ch-4',
      number: 4,
      title: 'Chapitre 4 : Écran TV & Éditeur Visuel Drag & Drop de Widgets',
      subtitle: 'Publicité sponsorisée, redimensionnement libre (Largeur/Hauteur) et ✏️ Modifier',
      targetTab: 'pantalla_tv',
      targetElementId: 'admin-section-tv',
      keywords: [
        'tv',
        'ecran',
        'widgets',
        'sponsor',
        'publicite',
        'largeur',
        'hauteur',
        'visibilite',
      ],
      whatYouWillLearn:
        'Comment téléverser les photos et descriptions des Sponsors Locaux, activer leur projection TV et utiliser l’Éditeur Visuel de Widgets TV pour déplacer et redimensionner librement l’annonce.',
      steps: [
        {
          badge: 'ÉTAPE 1',
          heading: 'Redimensionnement Libre (Bords et Coin ↘)',
          description:
            'Sélectionnez le widget « Patrocinador TV » et faites glisser son bord droit (largeur), son bord inférieur (hauteur) ou son coin (↘). La mise en page s’adapte automatiquement.',
        },
        {
          badge: 'ÉTAPE 2',
          heading: 'Visibilité des 7 Widgets et Bouton « ✏️ Modifier »',
          description:
            'Activez ou masquez chaque bloc depuis « Visibilité des Widgets » et cliquez sur « ✏️ Modifier » à côté du sponsor TV (ou double-cliquez sur le widget).',
        },
        {
          badge: 'ÉTAPE 3',
          heading: 'Fenêtre Modale : Photo, Rotation et Style de Carte',
          description:
            'Téléversez une photo Base64, modifiez la description courte (max. 90 caractères), choisissez la durée de rotation (5s à 30s) et le style visuel (Verre Sombre, Bordure Dorée VIP ou Image Pleine).',
        },
      ],
      proTip:
        'Basculez entre « Mode TV 4K (16:9) » et « Mode Vertical (9:16) » pour prévisualiser l’affichage sur téléviseur mural ou totem vertical.',
    },
    {
      id: 'ch-5',
      number: 5,
      title: 'Chapitre 5 : File Virtuelle, Réservations & Alertes WhatsApp',
      subtitle: 'Détection automatique des clients inscrits, appels et rappels en un clic',
      targetTab: 'agenda_global',
      targetElementId: 'admin-section-agenda',
      keywords: [
        'file',
        'reservations',
        'whatsapp',
        'telephone',
        'otp',
        'fiche',
        'rappel',
      ],
      whatYouWillLearn:
        'Comment fonctionne la détection automatique des clients enregistrés (redirection vers Ma Fiche si le numéro existe déjà), la saisie rapide des appels et l’envoi de rappels WhatsApp en un clic.',
      steps: [
        {
          badge: 'FLUX 1',
          heading: 'Détection Intelligente des Clients Existants',
          description:
            'Si un client saisit un numéro déjà enregistré lors de la réservation, le système l’informe et le redirige automatiquement vers « Ma Fiche » avec son numéro pré-rempli.',
        },
        {
          badge: 'FLUX 2',
          heading: 'Saisie des Appels Téléphoniques & QR File d’Attente',
          description:
            'Inscrivez en quelques secondes les clients qui appellent ou scannent le QR code à l’accueil.',
        },
        {
          badge: 'FLUX 3',
          heading: 'Rappels et Confirmations WhatsApp en Un Clic',
          description:
            'Depuis l’Agenda Global ou la File Virtuelle, cliquez sur le bouton WhatsApp pour envoyer une confirmation ou une alerte « Votre fauteuil est prêt ! ».',
        },
      ],
      proTip:
        'Utilisez le bouton vert « Quick Scan QR » en haut du panneau pour enregistrer l’arrivée d’un client VIP en une seconde.',
    },
    {
      id: 'ch-6',
      number: 6,
      title: 'Chapitre 6 : Monétisation, Métriques & Sauvegarde des Données',
      subtitle: 'Impressions vérifiées, CTR, revenus sponsors et protection « 💾 Enregistrer »',
      targetTab: 'agenda_global',
      targetElementId: 'admin-section-monetizacion',
      keywords: [
        'monetisation',
        'metriques',
        'ctr',
        'impressions',
        'clics',
        'adsense',
        'enregistrer',
        '1099',
      ],
      whatYouWillLearn:
        'Comment lire les impressions vérifiées, le CTR et les revenus estimés des sponsors locaux ou Google AdSense, ainsi que l’importance de cliquer sur « 💾 Enregistrer » avant de fermer.',
      steps: [
        {
          badge: 'MÉTRIQUE 1',
          heading: 'Impressions Vérifiées, Clics et CTR en Direct',
          description:
            'Chaque vue ou clic sur l’Écran TV du Plan 2D ou la vitrine des sponsors met à jour les compteurs CPM/CPC en temps réel.',
        },
        {
          badge: 'MÉTRIQUE 2',
          heading: 'Conformité Fiscale 1099 (Scranton, PA) & Contrats PDF',
          description:
            'Suivez les loyers de fauteuil (Booth Rent) et générez des contrats PDF prêts à signer.',
        },
        {
          badge: 'RÈGLE D’OR',
          heading: 'Protection contre la Perte de Données (« 💾 Enregistrer »)',
          description:
            'Tous les éditeurs détectent les modifications non sauvegardées. Cliquez toujours sur le bouton doré « 💾 Enregistrer » jusqu’à l’état vert « Enregistré ! ✓ ».',
        },
      ],
      proTip:
        'Analysez chaque semaine quel sponsor local obtient le meilleur CTR sur l’Écran TV du Plan 2D pour lui proposer un emplacement premium.',
    },
  ],
};

function loadSavedChecklist(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {}
  return {
    'chk-1': true,
  };
}

function saveChecklistState(state: Record<string, boolean>): void {
  try {
    localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export const AdminInteractiveManualModal: React.FC<
  AdminInteractiveManualModalProps
> = ({ isOpen, onClose, onNavigateToTool }) => {
  const { locale, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChapterId, setActiveChapterId] = useState<string>('ch-1');
  const [checklistState, setChecklistState] = useState<Record<string, boolean>>(
    () => loadSavedChecklist()
  );

  // Estados interactivos de las mini-simulaciones didácticas en la columna derecha
  const [simBreakAllowed, setSimBreakAllowed] = useState<boolean>(true);
  const [simSponsorWide, setSimSponsorWide] = useState<boolean>(true);
  const [simSavedDemo, setSimSavedDemo] = useState<boolean>(false);

  const chapters = MANUAL_CHAPTERS_BY_LOCALE[locale] || MANUAL_CHAPTERS_BY_LOCALE.es;
  const checklistItems =
    MANUAL_CHECKLIST_BY_LOCALE[locale] || MANUAL_CHECKLIST_BY_LOCALE.es;

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return chapters;
    return chapters.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        ch.subtitle.toLowerCase().includes(q) ||
        ch.whatYouWillLearn.toLowerCase().includes(q) ||
        ch.proTip.toLowerCase().includes(q) ||
        ch.keywords.some((k) => k.toLowerCase().includes(q)) ||
        ch.steps.some(
          (s) =>
            s.heading.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q)
        )
    );
  }, [chapters, searchQuery]);

  const currentChapter = useMemo(() => {
    const inFiltered = filteredChapters.find((c) => c.id === activeChapterId);
    return inFiltered || filteredChapters[0] || chapters[0];
  }, [filteredChapters, activeChapterId, chapters]);

  // Soporte tecla ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleChecklistItem = (id: string, chapterId: string) => {
    setChecklistState((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      saveChecklistState(next);
      return next;
    });
    setActiveChapterId(chapterId);
  };

  const completedCount = checklistItems.filter(
    (item) => checklistState[item.id]
  ).length;
  const progressPercent = Math.round(
    (completedCount / checklistItems.length) * 100
  );

  const getChapterIcon = (num: number) => {
    switch (num) {
      case 1:
        return MapPin;
      case 2:
        return Users;
      case 3:
        return Scissors;
      case 4:
        return Tv;
      case 5:
        return MessageSquare;
      default:
        return TrendingUp;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-interactive-manual-title"
      className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="max-w-5xl w-full bg-[#0F1118] border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ===================================================================
            CABECERA FIJA + BUSCADOR EN TIEMPO REAL + BOTÓN CERRAR
           =================================================================== */}
        <div className="p-5 sm:p-6 bg-[#13151F] border-b border-zinc-800 space-y-4 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-widest text-amber-400 font-bold">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                <span>{t.adminManual.modalBadge}</span>
              </div>
              <h2
                id="admin-interactive-manual-title"
                className="font-display text-xl sm:text-2xl font-bold text-white"
              >
                {t.adminManual.modalTitle}
              </h2>
              <p className="text-xs text-zinc-400">
                {t.adminManual.modalSubtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 hover:text-white flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-4 h-4 text-amber-400" />
              <span>{t.adminManual.closeButton.replace('✕ ', '')}</span>
            </button>
          </div>

          {/* Barra de búsqueda en tiempo real */}
          <div className="relative">
            <Search className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.adminManual.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-2xl bg-[#090A0F] border border-zinc-800 focus:border-amber-400 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        {/* ===================================================================
            LAYOUT DIVIDIDO EN 2 COLUMNAS (ÍNDICE + CHECKLIST / GUÍA VISUAL)
           =================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Columna Izquierda (5 cols): Índice de los 6 Capítulos + Checklist con Progreso */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-zinc-800 p-4 sm:p-5 space-y-5 lg:overflow-y-auto bg-[#0B0C12]">
            {/* Índice Navegable de los 6 Capítulos */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-zinc-400 font-bold">
                {t.adminManual.chaptersHeading}
              </div>

              {filteredChapters.length === 0 ? (
                <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 text-xs text-zinc-400">
                  {t.adminManual.noSearchResults}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredChapters.map((ch) => {
                    const Icon = getChapterIcon(ch.number);
                    const isSelected = currentChapter?.id === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setActiveChapterId(ch.id)}
                        className={`w-full p-3 rounded-2xl border text-left flex items-start gap-3 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)]'
                            : 'bg-[#12141E] border-zinc-800/90 hover:border-zinc-700'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-mono-tabular text-xs font-bold ${
                            isSelected
                              ? 'bg-amber-400 text-zinc-950'
                              : 'bg-zinc-900 text-amber-400 border border-zinc-800'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-bold leading-snug ${
                              isSelected ? 'text-amber-300' : 'text-zinc-100'
                            }`}
                          >
                            {ch.title}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                            {ch.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Checklist Interactivo de Configuración Inicial persistido en localStorage */}
            <div className="p-4 rounded-2xl bg-[#12141E] border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-amber-400 font-bold">
                  {t.adminManual.checklistHeading}
                </span>
                <span className="text-xs font-mono-tabular font-bold text-emerald-400">
                  {completedCount}/{checklistItems.length} ({progressPercent}%)
                </span>
              </div>

              {/* Barra de Progreso */}
              <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden border border-zinc-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="space-y-1.5 pt-1">
                {checklistItems.map((item) => {
                  const done = Boolean(checklistState[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        toggleChecklistItem(item.id, item.chapterId)
                      }
                      className={`w-full p-2 rounded-xl text-left text-xs flex items-center gap-2.5 cursor-pointer transition-colors ${
                        done
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                          : 'bg-zinc-900/70 text-zinc-300 hover:text-white border border-zinc-800/80'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-500 shrink-0" />
                      )}
                      <span className={done ? 'line-through opacity-85' : ''}>
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Columna Derecha (7 cols): Guía Visual Paso a Paso + Simulador + Acción Directa */}
          {currentChapter && (
            <div className="lg:col-span-7 p-5 sm:p-7 space-y-6 lg:overflow-y-auto">
              {/* Encabezado del Capítulo Activo */}
              <div className="space-y-2 pb-4 border-b border-zinc-800">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono-tabular text-[11px] font-bold">
                  <span>0{currentChapter.number} / 06</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                  {currentChapter.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400">
                  {currentChapter.subtitle}
                </p>
              </div>

              {/* Qué aprenderás */}
              <div className="p-4 rounded-2xl bg-[#141722] border border-zinc-800 space-y-1.5">
                <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-amber-400 font-bold">
                  {t.adminManual.whatYouLearnHeading}
                </div>
                <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                  {currentChapter.whatYouWillLearn}
                </p>
              </div>

              {/* Pasos y Controles Clave */}
              <div className="space-y-3">
                <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-zinc-400 font-bold">
                  {t.adminManual.keyControlsHeading}
                </div>
                <div className="space-y-2.5">
                  {currentChapter.steps.map((step) => (
                    <div
                      key={step.badge}
                      className="p-4 rounded-2xl bg-[#12141E] border border-zinc-800/90 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-amber-400 text-zinc-950 font-mono-tabular text-[10px] font-extrabold">
                          {step.badge}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-white">
                          {step.heading}
                        </h4>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed pl-1">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Diagrama / Simulación Visual Interactiva según el capítulo */}
              <div className="p-4 rounded-2xl bg-[#090A0F] border border-indigo-500/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-indigo-300 font-bold">
                    {t.adminManual.interactiveSimHeading}
                  </span>
                  <span className="text-[10px] font-mono-tabular text-zinc-400">
                    DEMO EN VIVO
                  </span>
                </div>

                {currentChapter.number === 1 && (
                  <div className="p-3 rounded-xl bg-[#12141E] border border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative w-14 h-14 rounded-xl bg-emerald-500/15 border-2 border-emerald-400 flex flex-col items-center justify-center">
                        <span className="text-[9px] font-mono-tabular text-emerald-300 font-bold">
                          SILLA #1
                        </span>
                        <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-xs bg-amber-400 text-zinc-950 text-[8px] font-bold flex items-center justify-center">
                          ↘
                        </span>
                      </div>
                      <div className="text-xs text-zinc-300 space-y-0.5">
                        <div className="font-bold text-emerald-400">
                          Guía Láser Activa (±2% Alineado)
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          Tirador (↘) + Botón &quot;Igualar Sillas&quot; + 💾 Guardar Plano
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/50 text-[11px] font-mono-tabular font-bold text-amber-300">
                      12.5% × 14%
                    </span>
                  </div>
                )}

                {currentChapter.number === 2 && (
                  <div className="p-3 rounded-xl bg-[#12141E] border border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-white">
                        {t.bookingSection.allowBookingOnBreakLabel}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {simBreakAllowed
                          ? `✓ Visible en Paso 2 (${t.bookingSection.availableOnBreakTag})`
                          : '✕ Oculto en Paso 2 mientras el barbero está en descanso'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSimBreakAllowed((v) => !v)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
                        simBreakAllowed
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      {simBreakAllowed ? (
                        <ToggleRight className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-4 h-4" />
                      )}
                      <span>{simBreakAllowed ? 'ACTIVO' : 'APAGADO'}</span>
                    </button>
                  </div>
                )}

                {currentChapter.number === 3 && (
                  <div className="p-3 rounded-xl bg-[#12141E] border border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-white">
                        Skin Fade Imperial + Ritual de Barba
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Bloqueo automático de calendario sin solapamientos
                      </div>
                    </div>
                    <div className="flex items-center gap-2 font-mono-tabular text-xs font-bold">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        $45 USD
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/40">
                        45 min
                      </span>
                    </div>
                  </div>
                )}

                {currentChapter.number === 4 && (
                  <div className="p-3 rounded-xl bg-[#12141E] border border-zinc-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        Widget #7: Patrocinador Local TV (Diseño Adaptativo)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSimSponsorWide((w) => !w)}
                        className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/40 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer"
                      >
                        {simSponsorWide
                          ? 'Probar Formato Vertical ↕'
                          : 'Probar Banner Ancho ↔'}
                      </button>
                    </div>
                    <div
                      className={`p-2.5 rounded-xl bg-zinc-950 border border-indigo-500/50 flex ${
                        simSponsorWide
                          ? 'flex-row items-center gap-3'
                          : 'flex-col gap-2 max-w-[220px] mx-auto'
                      }`}
                    >
                      <div
                        className={`rounded-lg bg-gradient-to-br from-amber-500/30 to-indigo-600/30 border border-amber-400/40 flex items-center justify-center text-[10px] font-mono-tabular font-bold text-amber-300 shrink-0 ${
                          simSponsorWide ? 'w-20 h-12' : 'w-full h-16'
                        }`}
                      >
                        FOTO TV
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-mono-tabular font-bold text-amber-400">
                          ★ PATROCINADOR LOCAL ·{' '}
                          {simSponsorWide
                            ? 'Ancho: 48% · Alto: 17%'
                            : 'Ancho: 28% · Alto: 38%'}
                        </div>
                        <div className="text-xs text-zinc-200 truncate">
                          20% OFF presentando tu turno de barbería
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {currentChapter.number === 5 && (
                  <div className="p-3 rounded-xl bg-[#12141E] border border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-zinc-200">
                      <span className="font-bold text-amber-400">
                        Teléfono detectado (+1 570-555-0199):
                      </span>{' '}
                      Redirección automática a <strong>Mi Ficha VIP</strong> + Aviso WhatsApp 1-Clic
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-[11px] font-bold text-emerald-300">
                      WhatsApp Listo ✓
                    </span>
                  </div>
                )}

                {currentChapter.number === 6 && (
                  <div className="p-3 rounded-xl bg-[#12141E] border border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-zinc-300">
                      Simulador de persistencia segura en{' '}
                      <code className="text-amber-300">localStorage</code>:
                    </div>
                    <button
                      type="button"
                      onClick={() => setSimSavedDemo((v) => !v)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        simSavedDemo
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
                      }`}
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {simSavedDemo ? t.saveSystem.saved : t.saveSystem.save}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* Tarjeta Consejo Pro */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent border border-amber-500/40 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-amber-400 font-extrabold">
                    {t.adminManual.proTipBadge}
                  </div>
                  <p className="text-xs text-zinc-200 leading-relaxed">
                    {currentChapter.proTip}
                  </p>
                </div>
              </div>

              {/* Botón de Acción Directa: "Ir a esta herramienta →" */}
              <div className="pt-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onNavigateToTool(
                      currentChapter.targetTab,
                      currentChapter.targetElementId
                    )
                  }
                  className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-[0_0_25px_rgba(245,158,11,0.35)] transition-all"
                >
                  <span>{t.adminManual.goToToolBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
