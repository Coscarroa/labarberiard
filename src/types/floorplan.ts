/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tipos estrictos y catálogo predeterminado para el
 * EDITOR ARQUITECTÓNICO 2D · DRAG & DROP + GUÍAS LÁSER (±2%)
 * Sistema Porcentual Universal (0% a 100%).
 */

export type FloorElementType =
  | 'chair'
  | 'wash_station'
  | 'mirror'
  | 'sofa'
  | 'plant'
  | 'reception'
  | 'tv'
  | 'entrance'
  | 'coffee';

export type FloorLayoutShape = 'l_shape' | 'rectangular' | 'open_space';

export type FloorChairStatus = 'libre' | 'ocupado' | 'fuera';

export interface FloorBarberData {
  chairId: string;
  chairNumber: number;
  barberName: string;
  nickname: string;
  specialty: string;
  rating: number;
  status: FloorChairStatus;
  estimatedFreeTime?: string;
  appointmentsToday?: number;
  positionDescription?: string;
}

export interface FloorElement {
  id: string;
  type: FloorElementType;
  label: string;
  /** Coordenada X central en porcentaje relativo al contenedor (0 a 100) */
  xPercent: number;
  /** Coordenada Y central en porcentaje relativo al contenedor (0 a 100) */
  yPercent: number;
  /** Ancho relativo al contenedor en porcentaje (3 a 45) */
  widthPercent: number;
  /** Alto relativo al contenedor en porcentaje (3 a 45) */
  heightPercent: number;
  /** Rotación en grados (0, 90, 180, 270) */
  rotation: number;
  /** Metadatos en tiempo real cuando el elemento es una silla de barbero ('chair') */
  barber?: FloorBarberData;
}

export interface LaserGuide {
  id: string;
  axis: 'x' | 'y';
  percent: number;
  color: 'gold' | 'cyan';
  label: string;
}

export interface FloorCatalogItem {
  type: FloorElementType;
  category: 'workstation' | 'furniture';
  name: string;
  shortLabel: string;
  description: string;
  defaultWidthPercent: number;
  defaultHeightPercent: number;
  defaultRotation: number;
  badgeEmoji: string;
}

export const FLOOR_CATALOG_ITEMS: FloorCatalogItem[] = [
  // A. Estaciones de Trabajo (Interactivas)
  {
    type: 'chair',
    category: 'workstation',
    name: 'Silla de Barbero Clásica',
    shortLabel: 'Silla Barbero',
    description: 'Estación vinculada a barbero real con estado en vivo y tarjeta Hover.',
    defaultWidthPercent: 11.5,
    defaultHeightPercent: 16.5,
    defaultRotation: 0,
    badgeEmoji: '💺',
  },
  {
    type: 'wash_station',
    category: 'workstation',
    name: 'Estación de Lavado (Lavacabezas)',
    shortLabel: 'Lavacabezas',
    description: 'Sillón reclinable con cerámica para lavado y masaje capilar.',
    defaultWidthPercent: 11,
    defaultHeightPercent: 15,
    defaultRotation: 0,
    badgeEmoji: '🚿',
  },

  // B. Mobiliario, Decoración y Zonas del Local
  {
    type: 'mirror',
    category: 'furniture',
    name: 'Espejo con Luz LED / Tocador',
    shortLabel: 'Espejo LED',
    description: 'Barra frontal iluminada frente a cada silla de barbero.',
    defaultWidthPercent: 12,
    defaultHeightPercent: 4.5,
    defaultRotation: 0,
    badgeEmoji: '🪞',
  },
  {
    type: 'sofa',
    category: 'furniture',
    name: 'Sofá de Espera VIP (3 plazas)',
    shortLabel: 'Sofá VIP',
    description: 'Mueble acolchado de cuero oscuro para la sala de espera.',
    defaultWidthPercent: 21,
    defaultHeightPercent: 11,
    defaultRotation: 0,
    badgeEmoji: '🛋️',
  },
  {
    type: 'plant',
    category: 'furniture',
    name: 'Planta Decorativa / Maceta Moderna',
    shortLabel: 'Planta',
    description: 'Elemento botánico circular para esquinas o accesos.',
    defaultWidthPercent: 6.5,
    defaultHeightPercent: 9.5,
    defaultRotation: 0,
    badgeEmoji: '🪴',
  },
  {
    type: 'reception',
    category: 'furniture',
    name: 'Mostrador de Recepción / Caja',
    shortLabel: 'Recepción POS',
    description: 'Escritorio arquitectónico de entrada y terminal punto de cobro.',
    defaultWidthPercent: 10,
    defaultHeightPercent: 24,
    defaultRotation: 0,
    badgeEmoji: '🛎️',
  },
  {
    type: 'tv',
    category: 'furniture',
    name: 'Pantalla TV / Publicidad en Vivo',
    shortLabel: 'Pantalla TV',
    description: 'Panel Smart TV 4K para turnos en vivo y publicidad patrocinada.',
    defaultWidthPercent: 18,
    defaultHeightPercent: 10.5,
    defaultRotation: 0,
    badgeEmoji: '📺',
  },
  {
    type: 'entrance',
    category: 'furniture',
    name: 'Poste de Barbería & Puerta Entrada',
    shortLabel: 'Entrada & Pole',
    description: 'Barber Pole clásico iluminado y arco de acceso principal.',
    defaultWidthPercent: 11,
    defaultHeightPercent: 8.5,
    defaultRotation: 0,
    badgeEmoji: '💈',
  },
  {
    type: 'coffee',
    category: 'furniture',
    name: 'Barra de Café / Bebidas',
    shortLabel: 'Barra Café',
    description: 'Estación de café dominicano y bebidas de cortesía VIP.',
    defaultWidthPercent: 14,
    defaultHeightPercent: 9,
    defaultRotation: 0,
    badgeEmoji: '☕',
  },
];

export const ARCHITECTURAL_FLOORPLAN_STORAGE_KEY = 'rd_architectural_floorplan_v2';
export const ARCHITECTURAL_LAYOUT_SHAPE_STORAGE_KEY = 'rd_architectural_shape_v2';

export const DEFAULT_DOMINICAN_FLOORPLAN_ELEMENTS: FloorElement[] = [
  // Espejos LED frontales
  {
    id: 'el-mirror-1',
    type: 'mirror',
    label: 'Espejo LED #01',
    xPercent: 8.5,
    yPercent: 34,
    widthPercent: 4.2,
    heightPercent: 16,
    rotation: 90,
  },
  {
    id: 'el-mirror-2',
    type: 'mirror',
    label: 'Espejo LED #02',
    xPercent: 8.5,
    yPercent: 66,
    widthPercent: 4.2,
    heightPercent: 16,
    rotation: 90,
  },
  {
    id: 'el-mirror-3',
    type: 'mirror',
    label: 'Espejo LED #03',
    xPercent: 46,
    yPercent: 9.5,
    widthPercent: 13,
    heightPercent: 4.5,
    rotation: 0,
  },
  {
    id: 'el-mirror-4',
    type: 'mirror',
    label: 'Espejo LED #04',
    xPercent: 72,
    yPercent: 9.5,
    widthPercent: 13,
    heightPercent: 4.5,
    rotation: 0,
  },
  {
    id: 'el-mirror-5',
    type: 'mirror',
    label: 'Espejo LED #05',
    xPercent: 52,
    yPercent: 46,
    widthPercent: 12,
    heightPercent: 4.2,
    rotation: 0,
  },

  // 5 Sillas de Barbero Interactivas (Sincronizadas con las sillas del sistema)
  {
    id: 'chair-1',
    type: 'chair',
    label: 'Silla #01',
    xPercent: 20,
    yPercent: 34,
    widthPercent: 11.5,
    heightPercent: 16.5,
    rotation: 270,
    barber: {
      chairId: 'chair-1',
      chairNumber: 1,
      barberName: 'Wilmer "El Patrón" Gómez',
      nickname: 'El Patrón',
      specialty: 'Skin Fade & Cerquillo a Navaja',
      rating: 4.9,
      status: 'libre',
      estimatedFreeTime: 'Disponible',
      appointmentsToday: 7,
      positionDescription: 'Ala Izquierda Norte • Frente a Espejo LED #01',
    },
  },
  {
    id: 'chair-2',
    type: 'chair',
    label: 'Silla #02',
    xPercent: 20,
    yPercent: 66,
    widthPercent: 11.5,
    heightPercent: 16.5,
    rotation: 270,
    barber: {
      chairId: 'chair-2',
      chairNumber: 2,
      barberName: 'Kelvin "La Máquina" Santos',
      nickname: 'La Máquina',
      specialty: 'Taper Fade & Barba Imperial',
      rating: 4.9,
      status: 'ocupado',
      estimatedFreeTime: '2:30 PM',
      appointmentsToday: 9,
      positionDescription: 'Ala Izquierda Sur • Frente a Espejo LED #02',
    },
  },
  {
    id: 'chair-3',
    type: 'chair',
    label: 'Silla #03',
    xPercent: 46,
    yPercent: 24,
    widthPercent: 11.5,
    heightPercent: 16.5,
    rotation: 0,
    barber: {
      chairId: 'chair-3',
      chairNumber: 3,
      barberName: 'Dariel "Flow RD" Rosario',
      nickname: 'Flow RD',
      specialty: 'Burst Fade, Freestyles & Color',
      rating: 4.8,
      status: 'libre',
      estimatedFreeTime: 'Disponible',
      appointmentsToday: 6,
      positionDescription: 'Muro Central Superior • Frente a Espejo LED #03',
    },
  },
  {
    id: 'chair-4',
    type: 'chair',
    label: 'Silla #04',
    xPercent: 72,
    yPercent: 24,
    widthPercent: 11.5,
    heightPercent: 16.5,
    rotation: 0,
    barber: {
      chairId: 'chair-4',
      chairNumber: 4,
      barberName: 'Junior "Navaja de Oro" Pérez',
      nickname: 'Navaja Oro',
      specialty: 'Toalla Caliente & Corte Ejecutivo',
      rating: 5.0,
      status: 'ocupado',
      estimatedFreeTime: '2:45 PM',
      appointmentsToday: 8,
      positionDescription: 'Muro Este Superior • Frente a Espejo LED #04',
    },
  },
  {
    id: 'chair-5',
    type: 'chair',
    label: 'Silla #05',
    xPercent: 52,
    yPercent: 60,
    widthPercent: 11.5,
    heightPercent: 16.5,
    rotation: 0,
    barber: {
      chairId: 'chair-5',
      chairNumber: 5,
      barberName: 'Yandel "El Clásico" Tavárez',
      nickname: 'El Clásico',
      specialty: 'Scissor Cut, Pompadour & Vip Grooming',
      rating: 4.9,
      status: 'fuera',
      estimatedFreeTime: '3:15 PM',
      appointmentsToday: 5,
      positionDescription: 'Isla Central VIP • Frente a Espejo LED #05',
    },
  },

  // Estación de Lavado (Lavacabezas)
  {
    id: 'el-wash-1',
    type: 'wash_station',
    label: 'Lavacabezas VIP',
    xPercent: 20,
    yPercent: 88,
    widthPercent: 12,
    heightPercent: 13.5,
    rotation: 0,
  },

  // Mostrador de Recepción / Caja
  {
    id: 'el-reception-1',
    type: 'reception',
    label: 'Recepción & Caja POS',
    xPercent: 90,
    yPercent: 42,
    widthPercent: 9.5,
    heightPercent: 25,
    rotation: 0,
  },

  // Sofá de Espera VIP
  {
    id: 'el-sofa-1',
    type: 'sofa',
    label: 'Sofá Lounge VIP',
    xPercent: 53,
    yPercent: 87,
    widthPercent: 22,
    heightPercent: 11.5,
    rotation: 0,
  },

  // Pantalla TV / Publicidad en Vivo
  {
    id: 'el-tv-1',
    type: 'tv',
    label: 'Pantalla TV Publicidad & Turnos',
    xPercent: 53,
    yPercent: 74,
    widthPercent: 18,
    heightPercent: 10.5,
    rotation: 0,
  },

  // Barra de Café / Bebidas
  {
    id: 'el-coffee-1',
    type: 'coffee',
    label: 'Barra Café Dominicano',
    xPercent: 82,
    yPercent: 86,
    widthPercent: 15,
    heightPercent: 10,
    rotation: 0,
  },

  // Poste de Barbería & Puerta de Entrada
  {
    id: 'el-entrance-1',
    type: 'entrance',
    label: 'Entrada Principal',
    xPercent: 90,
    yPercent: 68,
    widthPercent: 11,
    heightPercent: 9,
    rotation: 0,
  },

  // Plantas Decorativas
  {
    id: 'el-plant-1',
    type: 'plant',
    label: 'Planta Esquina Norte',
    xPercent: 9,
    yPercent: 11,
    widthPercent: 6.5,
    heightPercent: 9.5,
    rotation: 0,
  },
  {
    id: 'el-plant-2',
    type: 'plant',
    label: 'Planta Acceso VIP',
    xPercent: 91,
    yPercent: 12,
    widthPercent: 6.5,
    heightPercent: 9.5,
    rotation: 0,
  },
  {
    id: 'el-plant-3',
    type: 'plant',
    label: 'Planta Lounge Sur',
    xPercent: 36,
    yPercent: 88,
    widthPercent: 6.5,
    heightPercent: 9.5,
    rotation: 0,
  },
];
