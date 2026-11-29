/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Bell, BellRing, Check, Sparkles, Volume2 } from 'lucide-react';
import { HairTryOnWizard } from './components/HairTryOnWizard';
import { BookingPayload } from './types/hairstyle';
import { BarberShopProvider } from './context/BarberShopContext';
import { BookingModule } from './components/BookingModule';
import { BarberScheduleBoard } from './components/BarberScheduleBoard';
import { AppShell } from './components/AppShell';
import {
  ChairPushAlert,
  registerPushServiceWorker,
  requestWebPushPermission,
  triggerChairFreedPushNotification,
  subscribeToCrossTabChairPush,
} from './services/pushNotificationService';

type ChairStatus = 'libre' | 'ocupado' | 'fuera';
type AppView = 'cliente' | 'tryon' | 'barbero' | 'admin' | 'tienda';
type VipTierName = 'Bronce' | 'Plata' | 'Oro';

interface VipTierInfo {
  name: VipTierName;
  minPoints: number;
  nextTierName: VipTierName | null;
  nextTierPoints: number | null;
  progressPct: number;
  discountRate: number;
  freeShippingAlways: boolean;
  colorHex: string;
  borderClass: string;
  textClass: string;
  perks: string[];
}

interface BarberChair {
  id: string;
  number: number;
  barberName: string;
  nickname: string;
  specialty: string;
  status: ChairStatus;
  x: number;
  y: number;
}

interface BarberService {
  id: string;
  name: string;
  price: number;
  duration: number;
  description: string;
}

interface Appointment {
  id: string;
  chairId: string;
  barberName: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  pointsEarned: number;
  tryOnImageUrl?: string;
}

interface WaitingClient {
  id: string;
  name: string;
  phone: string;
  preferredCut: string;
}

interface StoreProduct {
  id: string;
  code: string;
  name: string;
  presentation: string;
  price: number;
  description: string;
}

interface CartItem {
  productId: string;
  quantity: number;
}

interface LoyaltyHistoryEntry {
  id: string;
  date: string;
  description: string;
  pointsDelta: number;
  orderCode: string;
}

const BRAND_NAME = 'LA BARBERÍA RD · CABALLERO LAB';
const POINTS_PER_DOLLAR = 10;
const FREE_SHIPPING_THRESHOLD = 85;
const SHIPPING_COST = 9;

const WEEK_DAYS = [
  { date: '2026-11-24', dayLabel: 'Lun 24 Nov', shortDay: 'Lunes' },
  { date: '2026-11-25', dayLabel: 'Mar 25 Nov', shortDay: 'Martes' },
  { date: '2026-11-26', dayLabel: 'Mié 26 Nov', shortDay: 'Miércoles' },
  { date: '2026-11-27', dayLabel: 'Jue 27 Nov', shortDay: 'Jueves' },
  { date: '2026-11-28', dayLabel: 'Vie 28 Nov', shortDay: 'Viernes' },
  { date: '2026-11-29', dayLabel: 'Sáb 29 Nov', shortDay: 'Sábado' },
  { date: '2026-11-30', dayLabel: 'Dom 30 Nov', shortDay: 'Domingo' },
];

function calculateVipTier(points: number): VipTierInfo {
  if (points >= 1200) {
    return {
      name: 'Oro',
      minPoints: 1200,
      nextTierName: null,
      nextTierPoints: null,
      progressPct: 100,
      discountRate: 0.12,
      freeShippingAlways: true,
      colorHex: '#d4af37',
      borderClass: 'border-[#d4af37]',
      textClass: 'text-[#d4af37]',
      perks: [
        '12% de Descuento Extra Automático en carrito y reservas',
        'Envío Express 100% Gratis sin monto mínimo',
        'Mascarilla Negra de Carbón + Toalla de Ozono gratis en cada corte',
        'Prioridad de Silla VIP sin fila',
      ],
    };
  }
  if (points >= 600) {
    const pct = Math.min(100, Math.round(((points - 600) / (1200 - 600)) * 100));
    return {
      name: 'Plata',
      minPoints: 600,
      nextTierName: 'Oro',
      nextTierPoints: 1200,
      progressPct: pct,
      discountRate: 0.05,
      freeShippingAlways: false,
      colorHex: '#cbd5e1',
      borderClass: 'border-slate-300',
      textClass: 'text-slate-200',
      perks: [
        '5% de Descuento Automático en todas tus compras y turnos',
        'Bebida Premium o Café Espresso Doble de cortesía en silla',
        'Canje activo de 500 pts por $5.00 USD',
      ],
    };
  }
  const pct = Math.min(100, Math.round((points / 600) * 100));
  return {
    name: 'Bronce',
    minPoints: 0,
    nextTierName: 'Plata',
    nextTierPoints: 600,
    progressPct: pct,
    discountRate: 0,
    freeShippingAlways: false,
    colorHex: '#cd7f32',
    borderClass: 'border-amber-700',
    textClass: 'text-amber-500',
    perks: [
      'Acumula 10 Puntos VIP por cada $1 USD en servicios y tienda',
      'Canje de 500 pts por $5.00 USD de descuento directo',
    ],
  };
}

const INITIAL_CHAIRS: BarberChair[] = [
  {
    id: 'chair-1',
    number: 1,
    barberName: 'Kelvin "El Cirujano" Rosario',
    nickname: 'El Cirujano',
    specialty: 'Skin Fade & Cerquillo Quirúrgico a Navaja',
    status: 'libre',
    x: 20,
    y: 34,
  },
  {
    id: 'chair-2',
    number: 2,
    barberName: 'Starlin "La Mano" Almonte',
    nickname: 'La Mano',
    specialty: 'Taper Fade, Rizos & Textura Urbana',
    status: 'ocupado',
    x: 48,
    y: 34,
  },
  {
    id: 'chair-3',
    number: 3,
    barberName: 'Wilkin "El Patrón" Tavárez',
    nickname: 'El Patrón',
    specialty: 'Ritual de Barba Imperial & Vapor Caliente',
    status: 'libre',
    x: 76,
    y: 34,
  },
  {
    id: 'chair-4',
    number: 4,
    barberName: 'Jordy "Flow" Peralta',
    nickname: 'Flow RD',
    specialty: 'Corte Ejecutivo a Tijera & Cejas a Navaja',
    status: 'ocupado',
    x: 34,
    y: 68,
  },
  {
    id: 'chair-5',
    number: 5,
    barberName: 'Brailyn "Precisión" Guzmán',
    nickname: 'Precisión',
    specialty: 'Low Fade, Diseño & Pigmentación Natural',
    status: 'fuera',
    x: 64,
    y: 68,
  },
];

const INITIAL_SERVICES: BarberService[] = [
  {
    id: 'srv-1',
    name: 'Fade / Degradado + Cerquillo a Navaja',
    price: 30,
    duration: 45,
    description:
      'Degradado limpio sin líneas marcadas, pulido con shaver y cerquillo afilado a navaja libre con acabado de talco y aftershave frío.',
  },
  {
    id: 'srv-2',
    name: 'Taper Fade + Textura / Rizos',
    price: 35,
    duration: 45,
    description:
      'Desvanecido preciso en patillas y nuca conservando volumen superior definido con esponja o crema activadora y contorno quirúrgico.',
  },
  {
    id: 'srv-3',
    name: 'Ritual de Barba con Vapor y Toalla Caliente',
    price: 20,
    duration: 30,
    description:
      'Alineación mandibular a navaja con vaporizador de ozono, toalla caliente aromática, aceite de sándalo y masaje facial relajante.',
  },
  {
    id: 'srv-4',
    name: 'Combo El Patrón (Corte + Barba + Mascarilla Negra)',
    price: 50,
    duration: 70,
    description:
      'El servicio completo de la casa: Fade o corte a medida, ritual de barba a toalla caliente, extracción de impurezas con mascarilla de carbón y bebida.',
  },
  {
    id: 'srv-5',
    name: 'Corte Clásico a Tijera / Ejecutivo',
    price: 30,
    duration: 40,
    description:
      'Sastrería capilar a peine y tijera con caída natural, lavado revitalizante y peinado con pomada mate para lucir impecable en la oficina.',
  },
  {
    id: 'srv-6',
    name: 'Cejas y Perfilado Express',
    price: 10,
    duration: 15,
    description:
      'Limpieza rápida de cejas a navaja y retoque de cerquillo frontal y nuca para mantener el corte fresco entre semanas.',
  },
];

const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-101',
    chairId: 'chair-1',
    barberName: 'Kelvin "El Cirujano" Rosario',
    serviceId: 'srv-4',
    serviceName: 'Combo El Patrón (Corte + Barba + Mascarilla Negra)',
    servicePrice: 50,
    serviceDuration: 70,
    date: '2026-11-29',
    time: '16:00',
    clientName: 'Emmanuel Polanco',
    clientPhone: '18095550192',
    pointsEarned: 500,
  },
  {
    id: 'apt-102',
    chairId: 'chair-2',
    barberName: 'Starlin "La Mano" Almonte',
    serviceId: 'srv-1',
    serviceName: 'Fade / Degradado + Cerquillo a Navaja',
    servicePrice: 30,
    serviceDuration: 45,
    date: '2026-11-29',
    time: '17:00',
    clientName: 'Carlos Manuel Jiménez',
    clientPhone: '18295550411',
    pointsEarned: 300,
  },
  {
    id: 'apt-103',
    chairId: 'chair-3',
    barberName: 'Wilkin "El Patrón" Tavárez',
    serviceId: 'srv-3',
    serviceName: 'Ritual de Barba con Vapor y Toalla Caliente',
    servicePrice: 20,
    serviceDuration: 30,
    date: '2026-11-27',
    time: '15:00',
    clientName: 'Miguel Ángel Tejada',
    clientPhone: '18095550774',
    pointsEarned: 200,
  },
  {
    id: 'apt-104',
    chairId: 'chair-1',
    barberName: 'Kelvin "El Cirujano" Rosario',
    serviceId: 'srv-2',
    serviceName: 'Taper Fade + Textura / Rizos',
    servicePrice: 35,
    serviceDuration: 45,
    date: '2026-11-28',
    time: '11:00',
    clientName: 'Dariel Encarnación',
    clientPhone: '18495550299',
    pointsEarned: 350,
  },
  {
    id: 'apt-105',
    chairId: 'chair-4',
    barberName: 'Jordy "Flow" Peralta',
    serviceId: 'srv-5',
    serviceName: 'Corte Clásico a Tijera / Ejecutivo',
    servicePrice: 30,
    serviceDuration: 40,
    date: '2026-11-25',
    time: '14:00',
    clientName: 'Héctor Luis Báez',
    clientPhone: '18095550615',
    pointsEarned: 300,
  },
  {
    id: 'apt-106',
    chairId: 'chair-2',
    barberName: 'Starlin "La Mano" Almonte',
    serviceId: 'srv-4',
    serviceName: 'Combo El Patrón (Corte + Barba + Mascarilla Negra)',
    servicePrice: 50,
    serviceDuration: 70,
    date: '2026-11-30',
    time: '12:00',
    clientName: 'Yandel Rosario',
    clientPhone: '18295550844',
    pointsEarned: 500,
  },
];

const WAITING_CLIENTS: WaitingClient[] = [
  { id: 'w-1', name: 'Junior Alcántara', phone: '18095550821', preferredCut: 'Fade + Cerquillo' },
  { id: 'w-2', name: 'Wander Mateo', phone: '18295550334', preferredCut: 'Combo El Patrón' },
  { id: 'w-3', name: 'Luisito Encarnación', phone: '18495550918', preferredCut: 'Taper Fade' },
];

const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'prod-1',
    code: 'LAB-01',
    name: 'Arcilla Mate Voluminizadora "Cero Brillo"',
    presentation: '85 g · Tarro Ámbar',
    price: 28,
    description: 'Fijación firme para texturas y pompadours que aguanta el calor sin derretirse.',
  },
  {
    id: 'prod-2',
    code: 'LAB-02',
    name: 'Óleo de Barba Imperial Sándalo & Cedro',
    presentation: '30 ml · Gotero',
    price: 32,
    description: 'Hidrata la piel debajo de la barba, elimina la picazón y aporta brillo limpio.',
  },
  {
    id: 'prod-3',
    code: 'LAB-03',
    name: 'Aftershave Frío Mentolado "Cerquillo Limpio"',
    presentation: '150 ml · Atomizador',
    price: 24,
    description: 'Sella los poros al instante después de la navaja y previene la irritación en el cuello.',
  },
  {
    id: 'prod-4',
    code: 'LAB-04',
    name: 'Kit Completo El Patrón En Casa (4 Piezas)',
    presentation: 'Arcilla + Óleo + Aftershave + Cepillo Cerdas',
    price: 88,
    description: 'Todo el arsenal para mantener el flow recién salido de la silla. Envío Gratis incluido.',
  },
];

function getStatusMeta(status: ChairStatus) {
  if (status === 'libre') {
    return {
      label: 'Libre — Disponible',
      shortLabel: 'Libre',
      borderClass: 'border-[#22c55e]',
      textClass: 'text-[#22c55e]',
    };
  }
  if (status === 'ocupado') {
    return {
      label: 'Ocupado — En corte',
      shortLabel: 'Ocupado',
      borderClass: 'border-[#f59e0b]',
      textClass: 'text-[#f59e0b]',
    };
  }
  return {
    label: 'Fuera de turno',
    shortLabel: 'Fuera',
    borderClass: 'border-[#ef4444]',
    textClass: 'text-[#ef4444]',
  };
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('cliente');

  // Chairs state
  const [chairs, setChairs] = useState<BarberChair[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_chairs_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_CHAIRS;
  });

  const [isMapEditMode, setIsMapEditMode] = useState(false);
  const [draggingChairId, setDraggingChairId] = useState<string | null>(null);
  const floorPlanRef = useRef<HTMLDivElement | null>(null);

  // Web Push Notifications & Real-Time Chair Alert State
  const [swRegistered, setSwRegistered] = useState(false);
  const [pushPermission, setPushPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  // Subscribed / watched chairs for 'ocupado' -> 'libre' alerts
  const [watchedChairIds, setWatchedChairIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_watched_chairs_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return ['chair-2', 'chair-4']; // Both initially occupied chairs are watched by default
  });

  const [livePushAlerts, setLivePushAlerts] = useState<ChairPushAlert[]>([]);
  const [pushAlertHistory, setPushAlertHistory] = useState<ChairPushAlert[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_push_history_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [pushHistoryModalOpen, setPushHistoryModalOpen] = useState(false);

  // Services Catalog CRUD
  const [services, setServices] = useState<BarberService[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_services_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_SERVICES;
  });

  // Appointments
  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_appointments_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_APPOINTMENTS;
  });

  const [calendarBarberFilter, setCalendarBarberFilter] = useState<string>('todos');

  // Loyalty Points & VIP Tiers
  const [loyaltyPoints, setLoyaltyPoints] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_points_v4');
      if (saved !== null) return Number(saved);
    } catch {}
    return 750;
  });

  const vipTier = calculateVipTier(loyaltyPoints);

  const [loyaltyHistory, setLoyaltyHistory] = useState<LoyaltyHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_points_history_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'lh-1',
        date: '2026-11-15',
        description: 'Bono de Apertura Club El Patrón VIP',
        pointsDelta: 750,
        orderCode: 'VIP-INIT',
      },
    ];
  });

  // Cart State
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_cart_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [{ productId: 'prod-1', quantity: 1 }];
  });

  const [redeemPointsApplied, setRedeemPointsApplied] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [loyaltyModalOpen, setLoyaltyModalOpen] = useState(false);

  // Virtual Hair Try-On Booking Attachment State
  const [attachedTryOnBooking, setAttachedTryOnBooking] = useState<{
    imageUrl: string;
    styleName: string;
  } | null>(null);

  // Booking Form State (defaults to chair-2 so user immediately sees the Push Alert subscription on an occupied chair)
  const [bookingForm, setBookingForm] = useState({
    chairId: 'chair-2',
    serviceId: INITIAL_SERVICES[0].id,
    date: '2026-11-29',
    time: '18:00',
    clientName: '',
    clientPhone: '',
  });
  const [bookingFeedback, setBookingFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  // Reward Confirmation Modal
  const [rewardConfirmationModal, setRewardConfirmationModal] = useState<{
    type: 'pedido' | 'reserva';
    code: string;
    customerName: string;
    summaryTitle: string;
    totalPaid: number;
    vipDiscountSaved: number;
    vipTierName: VipTierName;
    pointsEarned: number;
    pointsRedeemed: number;
    newTotalBalance: number;
    newTierName: VipTierName;
    whatsappUrl?: string;
  } | null>(null);

  const [selectedWaitingPhone, setSelectedWaitingPhone] = useState<string>(
    WAITING_CLIENTS[0].phone
  );

  // Admin Service CRUD
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceForm, setServiceForm] = useState({
    name: '',
    price: '30',
    duration: '45',
    description: '',
  });
  const [newBarberName, setNewBarberName] = useState('');
  const [newBarberSpecialty] = useState('Fade + Cerquillo a Navaja');

  // Store Checkout inside Cart Drawer
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'shipping'>('cart');
  const [shippingData, setShippingData] = useState({
    name: '',
    phone: '',
    address: '',
  });
  const [shippingError, setShippingError] = useState('');

  // Initialize Service Worker & Cross-Tab Push Listener on mount
  useEffect(() => {
    registerPushServiceWorker().then((reg) => {
      if (reg) setSwRegistered(true);
    });

    const unsubscribeCrossTab = subscribeToCrossTabChairPush((incomingAlert) => {
      setLivePushAlerts((prev) => [incomingAlert, ...prev.slice(0, 3)]);
      setPushAlertHistory((prev) => [incomingAlert, ...prev]);
    });

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NOTIFICATION_CHAIR_CLICKED' && event.data.chairId) {
        setBookingForm((prev) => ({ ...prev, chairId: event.data.chairId }));
        setActiveView('cliente');
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    // Listen to localStorage changes from other open browser tabs
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === 'rd_barber_chairs_v4' && e.newValue) {
        try {
          setChairs(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageSync);

    return () => {
      unsubscribeCrossTab();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('rd_barber_chairs_v4', JSON.stringify(chairs));
    } catch {}
  }, [chairs]);

  useEffect(() => {
    try {
      localStorage.setItem('rd_barber_watched_chairs_v4', JSON.stringify(watchedChairIds));
    } catch {}
  }, [watchedChairIds]);

  useEffect(() => {
    try {
      localStorage.setItem('rd_barber_push_history_v4', JSON.stringify(pushAlertHistory));
    } catch {}
  }, [pushAlertHistory]);

  useEffect(() => {
    try {
      localStorage.setItem('rd_barber_services_v4', JSON.stringify(services));
    } catch {}
  }, [services]);

  useEffect(() => {
    try {
      localStorage.setItem('rd_barber_appointments_v4', JSON.stringify(appointments));
    } catch {}
  }, [appointments]);

  useEffect(() => {
    try {
      localStorage.setItem('rd_barber_points_v4', String(loyaltyPoints));
    } catch {}
  }, [loyaltyPoints]);

  useEffect(() => {
    try {
      localStorage.setItem('rd_barber_points_history_v4', JSON.stringify(loyaltyHistory));
    } catch {}
  }, [loyaltyHistory]);

  useEffect(() => {
    try {
      localStorage.setItem('rd_barber_cart_v4', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  // Enable Browser Push Permission
  const handleEnableWebPushPermission = async () => {
    const result = await requestWebPushPermission();
    setPushPermission(result);
  };

  // Toggle Push Subscription for a specific chair
  const toggleWatchChairPush = async (chairId: string) => {
    if (pushPermission === 'default') {
      const perm = await requestWebPushPermission();
      setPushPermission(perm);
    }
    setWatchedChairIds((prev) =>
      prev.includes(chairId) ? prev.filter((id) => id !== chairId) : [...prev, chairId]
    );
  };

  /**
   * Core Real-Time Status Updater + Push API Dispatcher when transitioning 'ocupado' -> 'libre'
   */
  const handleUpdateChairStatus = async (chairId: string, nextStatus: ChairStatus) => {
    const targetChair = chairs.find((c) => c.id === chairId);
    if (!targetChair) return;

    const prevStatus = targetChair.status;

    setChairs((prev) =>
      prev.map((c) => (c.id === chairId ? { ...c, status: nextStatus } : c))
    );

    // Check if the chair transitioned from 'ocupado' to 'libre'
    const isWatchedOrSelected =
      watchedChairIds.includes(chairId) || bookingForm.chairId === chairId;

    if (prevStatus === 'ocupado' && nextStatus === 'libre' && isWatchedOrSelected) {
      const alertObj = await triggerChairFreedPushNotification({
        chairId: targetChair.id,
        chairNumber: targetChair.number,
        barberName: targetChair.barberName,
        specialty: targetChair.specialty,
      });

      setLivePushAlerts((prev) => [alertObj, ...prev.slice(0, 3)]);
      setPushAlertHistory((prev) => [alertObj, ...prev]);
    }
  };

  /**
   * 1-Click Live Simulator to test 'ocupado' -> 'libre' Web Push Notification immediately
   */
  const handleSimulateOccupiedToFreePush = async () => {
    if (pushPermission === 'default') {
      const perm = await requestWebPushPermission();
      setPushPermission(perm);
    }

    // Find an occupied chair (preferring the currently selected chair or any watched chair)
    const selectedChair = chairs.find((c) => c.id === bookingForm.chairId);
    let chairToFree =
      selectedChair && selectedChair.status === 'ocupado'
        ? selectedChair
        : chairs.find((c) => c.status === 'ocupado' && watchedChairIds.includes(c.id)) ||
          chairs.find((c) => c.status === 'ocupado');

    if (!chairToFree) {
      // If all chairs are currently free, set the selected chair to 'ocupado' briefly and then transition it to 'libre'
      const fallbackChair = selectedChair || chairs[0];
      setChairs((prev) =>
        prev.map((c) => (c.id === fallbackChair.id ? { ...c, status: 'ocupado' } : c))
      );
      if (!watchedChairIds.includes(fallbackChair.id)) {
        setWatchedChairIds((prev) => [...prev, fallbackChair.id]);
      }
      setTimeout(async () => {
        setChairs((prev) =>
          prev.map((c) => (c.id === fallbackChair.id ? { ...c, status: 'libre' } : c))
        );
        const alertObj = await triggerChairFreedPushNotification({
          chairId: fallbackChair.id,
          chairNumber: fallbackChair.number,
          barberName: fallbackChair.barberName,
          specialty: fallbackChair.specialty,
        });
        setLivePushAlerts((prev) => [alertObj, ...prev.slice(0, 3)]);
        setPushAlertHistory((prev) => [alertObj, ...prev]);
      }, 450);
      return;
    }

    if (!watchedChairIds.includes(chairToFree.id)) {
      setWatchedChairIds((prev) => [...prev, chairToFree!.id]);
    }
    await handleUpdateChairStatus(chairToFree.id, 'libre');
  };

  // Floor Plan Drag & Drop
  const handleChairPointerDown = (e: React.PointerEvent, chairId: string) => {
    if (!isMapEditMode) {
      setBookingForm((prev) => ({ ...prev, chairId }));
      setBookingFeedback(null);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingChairId(chairId);
  };

  const handleFloorPointerMove = (e: React.PointerEvent) => {
    if (!isMapEditMode || !draggingChairId || !floorPlanRef.current) return;
    const rect = floorPlanRef.current.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(10, Math.min(90, Math.round(rawX)));
    const clampedY = Math.max(16, Math.min(84, Math.round(rawY)));

    setChairs((prev) =>
      prev.map((c) => (c.id === draggingChairId ? { ...c, x: clampedX, y: clampedY } : c))
    );
  };

  const handleFloorPointerUp = () => {
    if (draggingChairId) setDraggingChairId(null);
  };

  const handleAddChair = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newBarberName.trim() || `Barbero #${chairs.length + 1}`;
    const nextNum = chairs.length > 0 ? Math.max(...chairs.map((c) => c.number)) + 1 : 1;
    const newChair: BarberChair = {
      id: `chair-${Date.now()}`,
      number: nextNum,
      barberName: cleanName,
      nickname: cleanName.split(' ')[0],
      specialty: newBarberSpecialty.trim() || 'Degradado & Cerquillo a Navaja',
      status: 'libre',
      x: 50,
      y: 52,
    };
    setChairs((prev) => [...prev, newChair]);
    setNewBarberName('');
  };

  // Callback when a booking is confirmed inside Step 04 of HairTryOnWizard
  const handleWizardBookingConfirmed = (payload: BookingPayload) => {
    setAttachedTryOnBooking({
      imageUrl: payload.previewImageUrl,
      styleName: payload.selectedStyle.name,
    });

    const targetChair =
      chairs.find((c) => c.id === payload.chairId) || chairs[0];

    const earnedPts = payload.selectedStyle.priceUsd * POINTS_PER_DOLLAR;

    const newAppointment: Appointment = {
      id: `apt-${Date.now()}`,
      chairId: targetChair.id,
      barberName: targetChair.barberName,
      serviceId: payload.selectedStyle.id,
      serviceName: `${payload.selectedStyle.name} (IA Try-On)`,
      servicePrice: payload.selectedStyle.priceUsd,
      serviceDuration: payload.selectedStyle.durationMinutes,
      date: payload.preferredDate,
      time: payload.preferredTime,
      clientName: payload.clientName,
      clientPhone: payload.clientPhone,
      pointsEarned: earnedPts,
      tryOnImageUrl: payload.previewImageUrl,
    };

    setAppointments((prev) => [newAppointment, ...prev]);

    const updatedBalance = loyaltyPoints + earnedPts;
    setLoyaltyPoints(updatedBalance);
    setLoyaltyHistory((prev) => [
      {
        id: `lh-${Date.now()}`,
        date: payload.preferredDate,
        description: `Reserva IA Try-On: ${payload.selectedStyle.name}`,
        pointsDelta: earnedPts,
        orderCode: newAppointment.id.slice(-6).toUpperCase(),
      },
      ...prev,
    ]);
  };

  // Client Booking Submit
  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingFeedback(null);

    const cleanName = bookingForm.clientName.trim();
    const cleanPhone = bookingForm.clientPhone.replace(/[^\d]/g, '');

    if (cleanName.length < 2) {
      setBookingFeedback({
        type: 'error',
        message: 'Escribe tu nombre completo para anotarte en la silla.',
      });
      return;
    }

    if (cleanPhone.length < 8) {
      setBookingFeedback({
        type: 'error',
        message: 'Ingresa un número de WhatsApp válido (mínimo 8 dígitos).',
      });
      return;
    }

    const selectedChair = chairs.find((c) => c.id === bookingForm.chairId);
    const selectedService = services.find((s) => s.id === bookingForm.serviceId);

    if (!selectedChair || !selectedService) return;

    if (selectedChair.status === 'fuera') {
      setBookingFeedback({
        type: 'error',
        message: `${selectedChair.barberName} está fuera de turno. Elige otra silla activa.`,
      });
      return;
    }

    const duplicate = appointments.find(
      (apt) =>
        apt.chairId === bookingForm.chairId &&
        apt.date === bookingForm.date &&
        apt.time === bookingForm.time
    );

    if (duplicate) {
      setBookingFeedback({
        type: 'error',
        message: `¡Turno ocupado! ${selectedChair.barberName} ya tiene cita el ${bookingForm.date} a las ${bookingForm.time}.`,
      });
      return;
    }

    const vipDiscountAmount = Number(
      (selectedService.price * vipTier.discountRate).toFixed(2)
    );
    const finalServicePrice = Number(
      (selectedService.price - vipDiscountAmount).toFixed(2)
    );
    const earnedPts = Math.round(finalServicePrice * POINTS_PER_DOLLAR);

    const newApt: Appointment = {
      id: `apt-${Date.now()}`,
      chairId: selectedChair.id,
      barberName: selectedChair.barberName,
      serviceId: selectedService.id,
      serviceName: attachedTryOnBooking
        ? `${selectedService.name} (IA Try-On: ${attachedTryOnBooking.styleName})`
        : selectedService.name,
      servicePrice: finalServicePrice,
      serviceDuration: selectedService.duration,
      date: bookingForm.date,
      time: bookingForm.time,
      clientName: cleanName,
      clientPhone: cleanPhone,
      pointsEarned: earnedPts,
      tryOnImageUrl: attachedTryOnBooking?.imageUrl,
    };

    const updatedBalance = loyaltyPoints + earnedPts;
    const newTier = calculateVipTier(updatedBalance);

    setAppointments((prev) => [newApt, ...prev]);
    setLoyaltyPoints(updatedBalance);
    setLoyaltyHistory((prev) => [
      {
        id: `lh-${Date.now()}`,
        date: bookingForm.date,
        description: `Reserva (${vipTier.name} VIP): ${selectedService.name}`,
        pointsDelta: earnedPts,
        orderCode: `TURNO-${newApt.id.slice(-4)}`,
      },
      ...prev,
    ]);

    const waText = encodeURIComponent(
      `¡Qué lo qué ${cleanName}! Tu turno en ${BRAND_NAME} con ${selectedChair.barberName} para tu ${newApt.serviceName} empieza pronto a las ${bookingForm.time} (${bookingForm.date}). Nivel VIP: ${vipTier.name}. ¡Te esperamos en la silla!`
    );

    setRewardConfirmationModal({
      type: 'reserva',
      code: `TURNO-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: cleanName,
      summaryTitle: `${newApt.serviceName} · Silla #0${selectedChair.number}`,
      totalPaid: finalServicePrice,
      vipDiscountSaved: vipDiscountAmount,
      vipTierName: vipTier.name,
      pointsEarned: earnedPts,
      pointsRedeemed: 0,
      newTotalBalance: updatedBalance,
      newTierName: newTier.name,
      whatsappUrl: `https://wa.me/${cleanPhone}?text=${waText}`,
    });

    setBookingForm((prev) => ({ ...prev, clientName: '', clientPhone: '' }));
    setAttachedTryOnBooking(null);
  };

  const buildAppointmentWhatsAppUrl = (apt: Appointment) => {
    const cleanPhone = apt.clientPhone.replace(/[^\d]/g, '');
    const message = `¡Qué lo qué ${apt.clientName}! Tu turno en ${BRAND_NAME} con ${apt.barberName} para tu ${apt.serviceName} empieza pronto a las ${apt.time}. ¡Te esperamos en la silla!`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  };

  const buildBarberFreeChairWhatsAppUrl = (chair: BarberChair, phone: string) => {
    const cleanPhone = phone.replace(/[^\d]/g, '');
    const message = `¡Activo! ${chair.barberName} (Silla #0${chair.number}) ya tiene la silla libre en ${BRAND_NAME}. Escribe o entra al link para agarrar tu turno ahora.`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  };

  // Service Catalog CRUD
  const handleServiceFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = serviceForm.name.trim();
    const numPrice = Math.max(1, Number(serviceForm.price) || 25);
    const numDuration = Math.max(5, Number(serviceForm.duration) || 30);
    const cleanDesc =
      serviceForm.description.trim() ||
      'Ejecución impecable con cerquillo a navaja, toalla caliente y productos de la casa.';

    if (!cleanName) return;

    if (editingServiceId) {
      setServices((prev) =>
        prev.map((s) =>
          s.id === editingServiceId
            ? { ...s, name: cleanName, price: numPrice, duration: numDuration, description: cleanDesc }
            : s
        )
      );
      setEditingServiceId(null);
    } else {
      setServices((prev) => [
        ...prev,
        {
          id: `srv-${Date.now()}`,
          name: cleanName,
          price: numPrice,
          duration: numDuration,
          description: cleanDesc,
        },
      ]);
    }
    setServiceForm({ name: '', price: '30', duration: '45', description: '' });
  };

  const startEditService = (srv: BarberService) => {
    setEditingServiceId(srv.id);
    setServiceForm({
      name: srv.name,
      price: String(srv.price),
      duration: String(srv.duration),
      description: srv.description,
    });
  };

  const handleDeleteService = (serviceId: string) => {
    if (services.length <= 1) return;
    setServices((prev) => prev.filter((s) => s.id !== serviceId));
  };

  // Cart & VIP Tier Automatic Extra Discount Calculations
  const detailedCart = cart
    .map((item) => {
      const prod = STORE_PRODUCTS.find((p) => p.id === item.productId);
      if (!prod) return null;
      return {
        ...prod,
        quantity: item.quantity,
        lineTotal: prod.price * item.quantity,
      };
    })
    .filter((i): i is NonNullable<typeof i> => i !== null);

  const cartItemsCount = detailedCart.reduce((acc, i) => acc + i.quantity, 0);
  const cartSubtotal = detailedCart.reduce((acc, i) => acc + i.lineTotal, 0);
  const vipAutoDiscount = Number((cartSubtotal * vipTier.discountRate).toFixed(2));
  const subtotalAfterVip = Math.max(0, cartSubtotal - vipAutoDiscount);

  const canRedeem500 = loyaltyPoints >= 500 && subtotalAfterVip >= 15;
  const discountFromPoints = redeemPointsApplied && canRedeem500 ? 5 : 0;
  const pointsUsed = redeemPointsApplied && canRedeem500 ? 500 : 0;
  const discountedSubtotal = Math.max(0, subtotalAfterVip - discountFromPoints);

  const freeShippingUnlocked =
    vipTier.freeShippingAlways || discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee =
    discountedSubtotal === 0 ? 0 : freeShippingUnlocked ? 0 : SHIPPING_COST;
  const cartFinalTotal = Number((discountedSubtotal + shippingFee).toFixed(2));
  const pointsToEarnInCart = Math.round(discountedSubtotal * POINTS_PER_DOLLAR);

  const addProductToCart = (productId: string) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
    setCheckoutStep('cart');
    setCartDrawerOpen(true);
  };

  const changeCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleStoreCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (shippingData.name.trim().length < 2 || shippingData.address.trim().length < 5) {
      setShippingError('Completa tu nombre y dirección de entrega.');
      return;
    }
    setShippingError('');

    const orderCode = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const newBalance = loyaltyPoints - pointsUsed + pointsToEarnInCart;
    const newTier = calculateVipTier(newBalance);

    setLoyaltyPoints(newBalance);
    setLoyaltyHistory((prev) => [
      {
        id: `lh-${Date.now()}`,
        date: '2026-11-29',
        description: `Compra Tienda (${vipTier.name} VIP)${pointsUsed ? ' · Canje 500 pts' : ''}`,
        pointsDelta: pointsToEarnInCart - pointsUsed,
        orderCode,
      },
      ...prev,
    ]);

    setCart([]);
    setRedeemPointsApplied(false);
    setCartDrawerOpen(false);
    setCheckoutStep('cart');

    setRewardConfirmationModal({
      type: 'pedido',
      code: orderCode,
      customerName: shippingData.name.trim(),
      summaryTitle: detailedCart.map((i) => `${i.quantity}x ${i.name}`).join(' + '),
      totalPaid: cartFinalTotal,
      vipDiscountSaved: vipAutoDiscount,
      vipTierName: vipTier.name,
      pointsEarned: pointsToEarnInCart,
      pointsRedeemed: pointsUsed,
      newTotalBalance: newBalance,
      newTierName: newTier.name,
    });
  };

  const selectedChairObj = chairs.find((c) => c.id === bookingForm.chairId) || chairs[0];
  const selectedServiceObj = services.find((s) => s.id === bookingForm.serviceId) || services[0];
  const serviceVipDiscount = Number(
    (selectedServiceObj.price * vipTier.discountRate).toFixed(2)
  );
  const serviceFinalPrice = Number(
    (selectedServiceObj.price - serviceVipDiscount).toFixed(2)
  );
  const isSelectedChairWatched = watchedChairIds.includes(selectedChairObj.id);

  return (
    <BarberShopProvider
      onAppointmentCreatedCallback={(createdApt) => {
        setAppointments((prev) => [
          {
            id: createdApt.id,
            chairId: createdApt.barberId,
            barberName: createdApt.barberName,
            serviceId: createdApt.serviceId,
            serviceName: createdApt.serviceName,
            servicePrice: createdApt.servicePriceUsd,
            serviceDuration: createdApt.serviceDurationMinutes,
            date: createdApt.date,
            time: createdApt.time,
            clientName: createdApt.clientName,
            clientPhone: createdApt.clientPhone,
            pointsEarned: createdApt.pointsEarned,
            tryOnImageUrl: createdApt.attachedHaircut?.previewImageUrl,
          },
          ...prev,
        ]);
        setLoyaltyPoints((prev) => prev + createdApt.pointsEarned);
        setLoyaltyHistory((prev) => [
          {
            id: `lh-${Date.now()}`,
            date: createdApt.date,
            description: `Reserva (${createdApt.source === 'phone' ? 'Llamada' : 'Online'}): ${createdApt.serviceName}`,
            pointsDelta: createdApt.pointsEarned,
            orderCode: createdApt.bookingCode,
          },
          ...prev,
        ]);
      }}
      onBarberStatusChangedCallback={(barberId, newStatus) => {
        const mappedChairStatus: ChairStatus =
          newStatus === 'disponible'
            ? 'libre'
            : newStatus === 'en_corte'
            ? 'ocupado'
            : 'fuera';
        handleUpdateChairStatus(barberId, mappedChairStatus);
      }}
    >
      <AppShell
        brandName="LA BARBERÍA RD"
        activeView={activeView}
        onSelectView={(v) => setActiveView(v)}
        freeChairsCount={chairs.filter((c) => c.status === 'libre').length}
        totalChairsCount={chairs.length}
        loyaltyPoints={loyaltyPoints}
        vipTierName={vipTier.name}
        cartTotalQty={cartItemsCount}
        watchedChairsCount={watchedChairIds.length}
        pushHistoryCount={pushAlertHistory.length}
        onOpenLoyaltyModal={() => setLoyaltyModalOpen(true)}
        onOpenCartDrawer={() => setCartDrawerOpen(true)}
        onOpenPushHistoryModal={() => setPushHistoryModalOpen(true)}
        onSimulatePushNow={handleSimulateOccupiedToFreePush}
        onJumpToBookingSection={() =>
          window.scrollTo({ top: 180, behavior: 'smooth' })
        }
        floatingAlerts={
          livePushAlerts.length > 0 ? (
            <div
              aria-live="assertive"
              className="fixed top-20 right-4 left-4 sm:left-auto z-50 sm:w-full sm:max-w-sm space-y-3 pointer-events-none"
            >
              {livePushAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="pointer-events-auto bg-[#16161A] border-2 border-[#22C55E] rounded-2xl p-4 shadow-2xl space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#22C55E]">
                      <BellRing className="w-4 h-4 shrink-0" />
                      <span>PUSH API · {alert.timestamp}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setLivePushAlerts((prev) =>
                          prev.filter((item) => item.id !== alert.id)
                        )
                      }
                      className="min-h-[36px] min-w-[36px] text-xs text-[#9ca3af] hover:text-[#f4f4f6] cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="font-display text-xl font-bold text-[#f4f4f6]">
                    {alert.title}
                  </div>
                  <p className="text-xs text-[#9ca3af] leading-relaxed">
                    {alert.body}
                  </p>

                  <div className="pt-2 border-t border-[#2a2a35] flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-tabular text-[#D9A05B]">
                      Vía: {alert.deliveredVia}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingForm((prev) => ({
                          ...prev,
                          chairId: alert.chairId,
                        }));
                        setActiveView('cliente');
                        setLivePushAlerts((prev) =>
                          prev.filter((item) => item.id !== alert.id)
                        );
                        window.scrollTo({ top: 320, behavior: 'smooth' });
                      }}
                      className="min-h-[42px] px-3.5 py-2 text-xs font-semibold bg-[#22C55E] text-[#0B0B0D] rounded-xl hover:bg-[#16a34a] cursor-pointer"
                    >
                      Reservar Silla #0{alert.chairNumber} Ahora →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null
        }
      >
        {/* =========================================================
            VISTA 1: CLIENTE (PUSH API + MAPA EN VIVO + RESERVA)
           ========================================================= */}
        {activeView === 'cliente' && (
          <div className="space-y-10">
            {/* WEB PUSH API REAL-TIME MONITOR & SIMULATOR BAR */}
            <section className="bg-[#18181d] border-2 border-[#d4af37]/70 rounded-xl p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#d4af37]">
                    <BellRing className="w-4 h-4 text-[#22c55e]" />
                    <span>SERVICIO WEB PUSH API EN TIEMPO REAL</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Service Worker: {swRegistered ? 'Activo (/sw-push.js)' : 'Modo Stream Local'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Permiso Navegador:{' '}
                      {pushPermission === 'granted'
                        ? 'Concedido'
                        : pushPermission === 'denied'
                        ? 'Bloqueado en navegador (Toast + Audio Activo)'
                        : 'Listo para activar'}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#f4f4f6]">
                    Alerta instantánea cuando tu silla seleccionada pase de Ocupado a Libre
                  </h2>
                  <p className="text-xs md:text-sm text-[#9ca3af] max-w-3xl">
                    Selecciona cualquier silla <strong className="text-[#f59e0b]">Ocupada</strong> en el mapa (como la Silla #02 de Starlin o Silla #04 de Jordy) para suscribirte. En cuanto el barbero termine el corte y cambie su estado a <strong className="text-[#22c55e]">Libre</strong>, recibirás una notificación Web Push con alerta sonora.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {pushPermission !== 'granted' && (
                    <button
                      type="button"
                      onClick={handleEnableWebPushPermission}
                      className="min-h-[44px] px-4 py-2.5 text-xs font-semibold bg-[#0d0d10] border border-[#d4af37] text-[#d4af37] rounded-lg hover:bg-[#202027] flex items-center gap-2 cursor-pointer"
                    >
                      <Bell className="w-4 h-4" />
                      <span>Activar Permiso Push del Navegador</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSimulateOccupiedToFreePush}
                    className="min-h-[44px] px-5 py-2.5 text-xs font-semibold bg-[#22c55e] text-[#0d0d10] rounded-lg hover:bg-[#16a34a] transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Probar Push Ahora (Pasar Silla Ocupada → Libre)</span>
                  </button>
                </div>
              </div>
            </section>

            {/* MÓDULO INTEGRAL DE RESERVAS (DOBLE FLUJO: RESERVA ONLINE + RECEPCIÓN POR LLAMADA < 15s) */}
            <BookingModule onOpenTryOnWizard={() => setActiveView('tryon')} />

            {/* MAPA EN VIVO + FORMULARIO DE RESERVA RÁPIDO DE SILLA */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left 7 Cols: Interactive Floor Map */}
              <div className="lg:col-span-7 bg-[#18181d] border border-[#2a2a35] rounded-lg p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-5 border-b border-[#2a2a35]">
                  <div>
                    <div className="text-xs text-[#d4af37] mb-0.5">Módulo 1 · Plano en Vivo</div>
                    <h2 className="font-display text-2xl font-semibold text-[#f4f4f6]">
                      Mapa Interactivo de Sillas
                    </h2>
                    <p className="text-xs text-[#9ca3af]">
                      {isMapEditMode
                        ? 'MODO EDICIÓN ACTIVO: Arrastra cada silla con el mouse o pantalla táctil.'
                        : 'Toca una silla para seleccionarla o activar la vigilancia Push cuando esté ocupada.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsMapEditMode((prev) => !prev)}
                    className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isMapEditMode
                        ? 'bg-[#d4af37] text-[#0d0d10] border-[#d4af37]'
                        : 'bg-[#0d0d10] text-[#f4f4f6] border-[#2a2a35] hover:border-[#d4af37]'
                    }`}
                  >
                    {isMapEditMode ? 'Guardar Plano' : 'Modo Edición (Mover Sillas)'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#9ca3af] mb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[#22c55e] font-medium">[Verde: Libre]</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#f59e0b] font-medium">[Ámbar: Ocupado en corte]</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#ef4444] font-medium">[Rojo: Fuera de turno]</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('tryon')}
                    className="text-xs font-semibold text-[#d4af37] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Abrir Prueba Virtual de Corte IA →</span>
                  </button>
                </div>

                <div
                  ref={floorPlanRef}
                  onPointerMove={handleFloorPointerMove}
                  onPointerUp={handleFloorPointerUp}
                  className="barber-floor-canvas bg-[#0B0B0D] border border-[#26262E] rounded-2xl"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
                    backgroundSize: '36px 36px',
                  }}
                >
                  <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#16161A]/90 border border-[#26262E] rounded-lg text-[10px] sm:text-[11px] text-[#A1A1AA]">
                    Entrada / Recepción &amp; Caja
                  </div>
                  <div className="absolute top-3 right-3 px-2.5 py-1 bg-[#16161A]/90 border border-[#26262E] rounded-lg text-[10px] sm:text-[11px] text-[#A1A1AA]">
                    Zona de Lavado &amp; Vapor
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 px-3.5 py-1.5 bg-[#16161A]/90 border border-[#26262E] rounded-lg flex items-center justify-between text-[10px] sm:text-[11px] text-[#A1A1AA]">
                    <span className="truncate">Sala de Espera VIP · Café Dominicano &amp; Alertas Push</span>
                    <span className="font-mono-tabular shrink-0 ml-2">Espejos LED</span>
                  </div>

                  {chairs.map((chair) => {
                    const meta = getStatusMeta(chair.status);
                    const isSelected = bookingForm.chairId === chair.id;
                    const isWatched = watchedChairIds.includes(chair.id);

                    return (
                      <div
                        key={chair.id}
                        onPointerDown={(e) => handleChairPointerDown(e, chair.id)}
                        style={{
                          left: `${chair.x}%`,
                          top: `${chair.y}%`,
                        }}
                        className={`barber-chair-node p-2.5 rounded-xl bg-[#16161A] border-2 ${
                          meta.borderClass
                        } ${
                          isMapEditMode
                            ? 'cursor-grab active:cursor-grabbing ring-2 ring-[#D9A05B]/50'
                            : 'cursor-pointer hover:bg-[#202027]'
                        } ${isSelected && !isMapEditMode ? 'ring-2 ring-[#D9A05B]' : ''}`}
                      >
                        <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono-tabular mb-1">
                          <span className="font-bold text-[#F4F4F6]">SILLA #0{chair.number}</span>
                          <span className={`font-semibold ${meta.textClass}`}>{meta.shortLabel}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#F4F4F6] truncate">
                          {chair.barberName}
                        </div>
                        <div className="text-[10px] text-[#A1A1AA] truncate mb-1.5">
                          {chair.specialty}
                        </div>

                        {/* Quick Push Alert Watch Button directly on Occupied Chairs */}
                        {!isMapEditMode && chair.status === 'ocupado' && (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWatchChairPush(chair.id);
                            }}
                            className={`w-full min-h-[34px] py-1 px-2 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              isWatched
                                ? 'bg-[#D9A05B] text-[#0B0B0D]'
                                : 'bg-[#0B0B0D] text-[#D9A05B] border border-[#D9A05B]/60'
                            }`}
                          >
                            <BellRing className="w-3 h-3 shrink-0" />
                            <span className="truncate">{isWatched ? 'Push Activo' : 'Avisar al liberar'}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 Cols: Client Booking Form + Chair Push Subscription */}
              <div className="lg:col-span-5 bg-[#18181d] border border-[#2a2a35] rounded-lg p-6">
                <div className="pb-4 mb-4 border-b border-[#2a2a35]">
                  <div className="text-xs text-[#d4af37] mb-0.5">
                    Módulo 2 · Reserva con Beneficio Nivel {vipTier.name}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#f4f4f6]">
                    Agenda tu Silla Ahora
                  </h2>
                  <p className="text-xs text-[#9ca3af]">
                    {vipTier.discountRate > 0 ? (
                      <>
                        Precio con tu <strong className="text-[#22c55e]">{Math.round(vipTier.discountRate * 100)}% Descuento Nivel {vipTier.name}</strong>:{' '}
                        <strong className="text-[#d4af37] font-mono-tabular">${serviceFinalPrice} USD</strong>{' '}
                        <span className="line-through">${selectedServiceObj.price}</span>
                      </>
                    ) : (
                      <>
                        Acumulas <strong className="text-[#d4af37] font-mono-tabular">+{selectedServiceObj.price * POINTS_PER_DOLLAR} Puntos VIP</strong> al agendar.
                      </>
                    )}
                  </p>
                </div>

                {/* Real-Time Chair Push Subscription Box when selected chair is 'ocupado' */}
                {selectedChairObj.status === 'ocupado' && (
                  <div className="mb-4 p-3.5 bg-[#0d0d10] border border-[#f59e0b] rounded-lg space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-mono-tabular text-[#f59e0b]">
                          SILLA #0{selectedChairObj.number} ACTUALMENTE EN CORTE (OCUPADA)
                        </div>
                        <p className="text-xs text-[#f4f4f6] mt-0.5">
                          ¿Esperas a <strong>{selectedChairObj.nickname}</strong>? Activa la alerta Push para recibir un aviso apenas pase a <strong>Libre</strong>.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleWatchChairPush(selectedChairObj.id)}
                        className={`flex-1 py-2 px-3 rounded text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                          isSelectedChairWatched
                            ? 'bg-[#22c55e] text-[#0d0d10]'
                            : 'bg-[#d4af37] text-[#0d0d10]'
                        }`}
                      >
                        {isSelectedChairWatched ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Alerta Push Activada para Silla #0{selectedChairObj.number}</span>
                          </>
                        ) : (
                          <>
                            <BellRing className="w-3.5 h-3.5" />
                            <span>Notificarme cuando pase a Libre</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUpdateChairStatus(selectedChairObj.id, 'libre')}
                        className="py-2 px-3 rounded text-xs font-semibold bg-[#18181d] border border-[#2a2a35] hover:border-[#22c55e] text-[#22c55e] cursor-pointer"
                      >
                        Simular Liberación
                      </button>
                    </div>
                  </div>
                )}

                {attachedTryOnBooking && (
                  <div className="mb-4 p-3.5 bg-[#0d0d10] border border-[#22c55e] rounded-lg flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={attachedTryOnBooking.imageUrl}
                        alt="Resultado Prueba Virtual adjunto"
                        className="w-14 h-14 rounded object-cover border border-[#d4af37]"
                      />
                      <div>
                        <div className="text-[11px] font-mono-tabular text-[#22c55e]">
                          PRUEBA VIRTUAL IA ADJUNTA
                        </div>
                        <div className="text-xs font-semibold text-[#f4f4f6]">
                          Estilo: {attachedTryOnBooking.styleName}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachedTryOnBooking(null)}
                      className="text-xs text-[#9ca3af] hover:text-[#ef4444] cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                )}

                <form onSubmit={handleBookingSubmit} className="space-y-4" noValidate>
                  <div>
                    <label htmlFor="bookChair" className="block text-xs font-medium text-[#f4f4f6] mb-1.5">
                      1. Silla y Barbero Seleccionado *
                    </label>
                    <select
                      id="bookChair"
                      value={bookingForm.chairId}
                      onChange={(e) => setBookingForm({ ...bookingForm, chairId: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                    >
                      {chairs.map((c) => (
                        <option key={c.id} value={c.id}>
                          Silla #0{c.number} — {c.barberName} [{getStatusMeta(c.status).shortLabel}]
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="bookService" className="block text-xs font-medium text-[#f4f4f6] mb-1.5">
                      2. Servicio del Catálogo *
                    </label>
                    <select
                      id="bookService"
                      value={bookingForm.serviceId}
                      onChange={(e) => setBookingForm({ ...bookingForm, serviceId: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                    >
                      {services.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {srv.name} — ${srv.price} USD ({srv.duration} min)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="bookDate" className="block text-xs font-medium text-[#f4f4f6] mb-1.5">
                        3. Fecha *
                      </label>
                      <input
                        id="bookDate"
                        type="date"
                        value={bookingForm.date}
                        onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                        className="w-full px-3 py-2.5 text-sm font-mono-tabular bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                      />
                    </div>
                    <div>
                      <label htmlFor="bookTime" className="block text-xs font-medium text-[#f4f4f6] mb-1.5">
                        4. Hora Exacta *
                      </label>
                      <select
                        id="bookTime"
                        value={bookingForm.time}
                        onChange={(e) => setBookingForm({ ...bookingForm, time: e.target.value })}
                        className="w-full px-3 py-2.5 text-sm font-mono-tabular bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                      >
                        {['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'].map((t) => (
                          <option key={t} value={t}>
                            {t} h
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="clientName" className="block text-xs font-medium text-[#f4f4f6] mb-1.5">
                      5. Tu Nombre *
                    </label>
                    <input
                      id="clientName"
                      type="text"
                      placeholder="Ej. Kelvin Almonte"
                      value={bookingForm.clientName}
                      onChange={(e) => setBookingForm({ ...bookingForm, clientName: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                    />
                  </div>

                  <div>
                    <label htmlFor="clientPhone" className="block text-xs font-medium text-[#f4f4f6] mb-1.5">
                      6. Teléfono WhatsApp *
                    </label>
                    <input
                      id="clientPhone"
                      type="tel"
                      placeholder="Ej. 18095551234"
                      value={bookingForm.clientPhone}
                      onChange={(e) => setBookingForm({ ...bookingForm, clientPhone: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                    />
                  </div>

                  {bookingFeedback && (
                    <div
                      role="alert"
                      className="p-3 rounded text-xs border bg-[#ef4444]/10 border-[#ef4444] text-[#f4f4f6]"
                    >
                      {bookingFeedback.message}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="min-h-[48px] w-full py-3.5 px-5 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded hover:bg-[#e5c349] transition-colors cursor-pointer"
                  >
                    Confirmar Turno (${serviceFinalPrice} USD · +{Math.round(serviceFinalPrice * POINTS_PER_DOLLAR)} pts)
                  </button>
                </form>
              </div>
            </section>

            {/* TURNOS AGENDADOS CON WHATSAPP PRE-TURNO */}
            <section className="pt-8 border-t border-[#2a2a35]">
              <h2 className="font-display text-2xl font-semibold text-[#f4f4f6] mb-4">
                Turnos Agendados &amp; Recordatorio Directo por WhatsApp
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {appointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="bg-[#18181d] border border-[#2a2a35] rounded-lg p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono-tabular text-[#d4af37] mb-1">
                          {apt.date} · {apt.time} h · ${apt.servicePrice} USD (+{apt.pointsEarned} pts)
                        </div>
                        <div className="font-display text-xl font-semibold text-[#f4f4f6]">
                          Cliente: {apt.clientName}
                        </div>
                        <div className="text-xs text-[#9ca3af] mt-1">
                          {apt.serviceName} · Barbero: <strong className="text-[#f4f4f6]">{apt.barberName}</strong>
                        </div>
                      </div>
                      {apt.tryOnImageUrl && (
                        <img
                          src={apt.tryOnImageUrl}
                          alt="Referencia IA Try-On"
                          className="w-14 h-14 rounded object-cover border border-[#d4af37] shrink-0"
                        />
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#2a2a35] flex items-center justify-between gap-3">
                      <span className="text-xs font-mono-tabular text-[#9ca3af]">
                        +{apt.clientPhone}
                      </span>
                      <a
                        href={buildAppointmentWhatsAppUrl(apt)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 text-xs font-semibold bg-[#22c55e] text-[#0d0d10] rounded hover:bg-[#16a34a]"
                      >
                        Enviar recordatorio WhatsApp
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* =========================================================
            VISTA 2: PRUEBA VIRTUAL DE CORTE DE CABELLO (IA)
           ========================================================= */}
        {activeView === 'tryon' && (
          <HairTryOnWizard
            brandName="LA BARBERÍA RD · CABALLERO LAB"
            availableBarbers={chairs.map((c) => ({
              id: c.id,
              number: c.number,
              barberName: c.barberName,
              specialty: c.specialty,
            }))}
            onBookingConfirmed={handleWizardBookingConfirmed}
          />
        )}

        {/* =========================================================
            VISTA 3: BARBERO (OPERACIÓN EN VIVO + DISPARADOR PUSH API)
           ========================================================= */}
        {activeView === 'barbero' && (
          <div className="space-y-10">
            {/* TABLERO OPERATIVO DE AGENDA DIARIA, DISPONIBILIDAD 1-CLIC Y RECORDATORIO PRE-TURNO WHATSAPP */}
            <BarberScheduleBoard />

            <div className="pb-6 border-b border-[#2a2a35] flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="text-xs text-[#d4af37] mb-1">
                  Módulo 3 · Operación de Piso &amp; Disparador Web Push API
                </div>
                <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#f4f4f6]">
                  Panel de Control para Barberos
                </h1>
                <p className="text-xs text-[#9ca3af] mt-1">
                  Al cambiar cualquier silla de <strong className="text-[#f59e0b]">Ocupado</strong> a <strong className="text-[#22c55e]">Libre</strong>, el sistema dispara automáticamente una notificación <strong className="text-[#d4af37]">Web Push API</strong> a los clientes suscritos.
                </p>
              </div>

              <div className="bg-[#18181d] border border-[#2a2a35] rounded-lg p-3.5">
                <label htmlFor="waitSelect" className="block text-[11px] text-[#9ca3af] mb-1">
                  Destinatario para aviso de "Silla Libre" por WhatsApp:
                </label>
                <select
                  id="waitSelect"
                  value={selectedWaitingPhone}
                  onChange={(e) => setSelectedWaitingPhone(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                >
                  {WAITING_CLIENTS.map((wc) => (
                    <option key={wc.id} value={wc.phone}>
                      {wc.name} (+{wc.phone}) — {wc.preferredCut}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {chairs.map((chair) => {
                const meta = getStatusMeta(chair.status);
                const isWatched = watchedChairIds.includes(chair.id);

                return (
                  <article
                    key={chair.id}
                    className={`bg-[#18181d] border-2 ${meta.borderClass} rounded-lg p-6 flex flex-col justify-between gap-6`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono-tabular pb-3 mb-4 border-b border-[#2a2a35]">
                        <span className="font-bold">ESTACIÓN #0{chair.number}</span>
                        <span className={`font-semibold ${meta.textClass}`}>{meta.label}</span>
                      </div>
                      <h2 className="font-display text-2xl font-semibold text-[#f4f4f6]">
                        {chair.barberName}
                      </h2>
                      <p className="text-xs text-[#9ca3af] mt-0.5 mb-3">{chair.specialty}</p>

                      <div className="text-[11px] font-mono-tabular text-[#d4af37] mb-4">
                        {isWatched
                          ? '🔔 Clientes suscritos a Push API en esta silla'
                          : 'Sin suscripciones Push activas'}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateChairStatus(chair.id, 'libre')}
                          className={`py-2 px-2 text-xs font-semibold rounded border cursor-pointer ${
                            chair.status === 'libre'
                              ? 'bg-[#22c55e] text-[#0d0d10] border-[#22c55e]'
                              : 'bg-[#0d0d10] text-[#9ca3af] border-[#2a2a35] hover:border-[#22c55e]'
                          }`}
                        >
                          Libre (Push)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateChairStatus(chair.id, 'ocupado')}
                          className={`py-2 px-2 text-xs font-semibold rounded border cursor-pointer ${
                            chair.status === 'ocupado'
                              ? 'bg-[#f59e0b] text-[#0d0d10] border-[#f59e0b]'
                              : 'bg-[#0d0d10] text-[#9ca3af] border-[#2a2a35]'
                          }`}
                        >
                          Ocupado
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateChairStatus(chair.id, 'fuera')}
                          className={`py-2 px-2 text-xs font-semibold rounded border cursor-pointer ${
                            chair.status === 'fuera'
                              ? 'bg-[#ef4444] text-[#f4f4f6] border-[#ef4444]'
                              : 'bg-[#0d0d10] text-[#9ca3af] border-[#2a2a35]'
                          }`}
                        >
                          Descanso
                        </button>
                      </div>
                    </div>

                    <a
                      href={buildBarberFreeChairWhatsAppUrl(chair, selectedWaitingPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleUpdateChairStatus(chair.id, 'libre')}
                      className="w-full py-3 px-4 text-center text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded hover:bg-[#e5c349]"
                    >
                      Avisar silla libre por WhatsApp + Push
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* =========================================================
            VISTA 4: ADMIN + CALENDARIO SEMANAL + CRUD
           ========================================================= */}
        {activeView === 'admin' && (
          <div className="space-y-12">
            <div className="pb-6 border-b border-[#2a2a35]">
              <div className="text-xs text-[#d4af37] mb-1">
                Administración · Calendario Semanal de Carga de Trabajo &amp; CRUD
              </div>
              <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#f4f4f6]">
                Calendario Semanal por Día y por Barbero
              </h1>
            </div>

            <section className="bg-[#18181d] border border-[#2a2a35] rounded-lg p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#2a2a35]">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#f4f4f6]">
                    Semana del 24 al 30 de Noviembre 2026
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0d0d10] border border-[#2a2a35] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setCalendarBarberFilter('todos')}
                    className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                      calendarBarberFilter === 'todos'
                        ? 'bg-[#d4af37] text-[#0d0d10] font-semibold'
                        : 'text-[#9ca3af]'
                    }`}
                  >
                    Todos ({appointments.length})
                  </button>
                  {chairs.map((c) => {
                    const count = appointments.filter((a) => a.chairId === c.id).length;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCalendarBarberFilter(c.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                          calendarBarberFilter === c.id
                            ? 'bg-[#d4af37] text-[#0d0d10] font-semibold'
                            : 'text-[#9ca3af]'
                        }`}
                      >
                        Silla #0{c.number} {c.nickname} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 7-Day Weekly Calendar Matrix */}
              <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                {WEEK_DAYS.map((day) => {
                  const dayAppointments = appointments
                    .filter(
                      (a) =>
                        a.date === day.date &&
                        (calendarBarberFilter === 'todos' || a.chairId === calendarBarberFilter)
                    )
                    .sort((a, b) => a.time.localeCompare(b.time));

                  const dayMinutes = dayAppointments.reduce(
                    (acc, a) => acc + a.serviceDuration,
                    0
                  );

                  return (
                    <div
                      key={day.date}
                      className="bg-[#0d0d10] border border-[#2a2a35] rounded-lg p-3 flex flex-col justify-between min-h-[240px]"
                    >
                      <div>
                        <div className="pb-2 mb-3 border-b border-[#2a2a35]">
                          <div className="text-xs font-semibold text-[#f4f4f6]">{day.dayLabel}</div>
                          <div className="text-[10px] font-mono-tabular text-[#9ca3af]">
                            {dayAppointments.length} turnos · {dayMinutes} min
                          </div>
                        </div>

                        {dayAppointments.length === 0 ? (
                          <div className="py-8 text-center text-[11px] text-[#9ca3af]/60">
                            Sin turnos
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {dayAppointments.map((apt) => {
                              const chairNum =
                                chairs.find((c) => c.id === apt.chairId)?.number || 1;
                              return (
                                <div
                                  key={apt.id}
                                  className="p-2.5 bg-[#18181d] border border-[#2a2a35] rounded text-[11px] space-y-1"
                                >
                                  <div className="flex items-center justify-between font-mono-tabular text-[#d4af37]">
                                    <strong>{apt.time} h</strong>
                                    <span>Silla #0{chairNum}</span>
                                  </div>
                                  <div className="font-semibold text-[#f4f4f6] truncate">
                                    {apt.clientName}
                                  </div>
                                  <div className="text-[#9ca3af] truncate">{apt.serviceName}</div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setBookingForm((prev) => ({ ...prev, date: day.date }));
                          setActiveView('cliente');
                        }}
                        className="mt-3 w-full py-1.5 text-[10px] font-semibold text-[#9ca3af] hover:text-[#d4af37] bg-[#18181d] border border-[#2a2a35] rounded cursor-pointer"
                      >
                        + Agendar {day.shortDay}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* CRUD DE SERVICIOS */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 bg-[#18181d] border border-[#2a2a35] rounded-lg p-6">
                <h2 className="font-display text-2xl font-semibold text-[#f4f4f6] mb-3">
                  {editingServiceId ? 'Editar Servicio' : 'Agregar Servicio al Catálogo'}
                </h2>
                <form onSubmit={handleServiceFormSubmit} className="space-y-4">
                  <input
                    type="text"
                    required
                    placeholder="Nombre del Servicio"
                    value={serviceForm.name}
                    onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min="1"
                      required
                      value={serviceForm.price}
                      onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                    />
                    <input
                      type="number"
                      min="5"
                      required
                      value={serviceForm.duration}
                      onChange={(e) => setServiceForm({ ...serviceForm, duration: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 px-4 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded cursor-pointer"
                  >
                    {editingServiceId ? 'Guardar Cambios' : '+ Guardar en Catálogo'}
                  </button>
                </form>

                <form onSubmit={handleAddChair} className="mt-6 pt-6 border-t border-[#2a2a35] space-y-3">
                  <div className="text-xs font-semibold text-[#f4f4f6]">Añadir Nueva Silla al Plano</div>
                  <input
                    type="text"
                    placeholder="Nombre del Barbero"
                    value={newBarberName}
                    onChange={(e) => setNewBarberName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 text-xs font-semibold bg-[#0d0d10] border border-[#d4af37] text-[#d4af37] rounded cursor-pointer"
                  >
                    + Añadir Estación
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-[#18181d] border border-[#2a2a35] rounded-lg p-6">
                <h2 className="font-display text-2xl font-semibold text-[#f4f4f6] mb-4">
                  Catálogo Activo ({services.length} Servicios)
                </h2>
                <div className="space-y-3">
                  {services.map((srv) => (
                    <div
                      key={srv.id}
                      className="p-4 bg-[#0d0d10] border border-[#2a2a35] rounded-lg flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#f4f4f6]">{srv.name}</div>
                        <div className="text-xs font-mono-tabular text-[#d4af37]">
                          ${srv.price} USD · {srv.duration} min
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => startEditService(srv)}
                          className="px-3 py-1.5 text-xs bg-[#18181d] border border-[#2a2a35] rounded cursor-pointer"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteService(srv.id)}
                          className="px-3 py-1.5 text-xs bg-[#18181d] border border-[#2a2a35] text-[#ef4444] rounded cursor-pointer"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* =========================================================
            VISTA 5: TIENDA & SISTEMA DE NIVELES VIP
           ========================================================= */}
        {activeView === 'tienda' && (
          <div className="space-y-10">
            <div className="bg-[#18181d] border border-[#d4af37]/60 rounded-lg p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#2a2a35]">
                <div>
                  <div className="text-xs font-mono-tabular text-[#d4af37] mb-1">
                    SISTEMA DE NIVELES VIP · CLUB EL PATRÓN
                  </div>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#f4f4f6]">
                    Tu Nivel Actual: {vipTier.name.toUpperCase()} ({loyaltyPoints} Puntos)
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#9ca3af]">Simular Nivel:</span>
                  <button
                    type="button"
                    onClick={() => setLoyaltyPoints(350)}
                    className="px-3 py-1.5 text-xs bg-[#0d0d10] border border-[#2a2a35] rounded cursor-pointer"
                  >
                    Bronce (350 pts)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoyaltyPoints(750)}
                    className="px-3 py-1.5 text-xs bg-[#0d0d10] border border-[#2a2a35] rounded cursor-pointer"
                  >
                    Plata (750 pts)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoyaltyPoints(1350)}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded cursor-pointer"
                  >
                    Activar Nivel ORO (1,350 pts)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {STORE_PRODUCTS.map((prod) => {
                  const discountedPrice = Number(
                    (prod.price * (1 - vipTier.discountRate)).toFixed(2)
                  );
                  return (
                    <article
                      key={prod.id}
                      className="bg-[#0d0d10] border border-[#2a2a35] rounded-lg p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-xs font-mono-tabular text-[#9ca3af] mb-2">
                          {prod.code} · {prod.presentation}
                        </div>
                        <h2 className="font-display text-xl font-semibold text-[#f4f4f6] mb-2">
                          {prod.name}
                        </h2>
                        <p className="text-xs text-[#9ca3af] mb-4">{prod.description}</p>
                      </div>
                      <div className="pt-3 border-t border-[#2a2a35] space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tabular text-lg font-bold text-[#f4f4f6]">
                            ${discountedPrice} USD
                          </span>
                          <span className="text-xs font-mono-tabular text-[#d4af37]">
                            +{Math.round(discountedPrice * POINTS_PER_DOLLAR)} pts
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => addProductToCart(prod.id)}
                          className="w-full py-2.5 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded cursor-pointer"
                        >
                          Agregar al Carrito
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      {/* MODAL DE HISTORIAL DE NOTIFICACIONES WEB PUSH */}
      {pushHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#18181d] border border-[#22c55e] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[#2a2a35]">
              <div>
                <div className="text-xs font-mono-tabular text-[#22c55e]">
                  REGISTRO DE EVENTOS WEB PUSH API (OCUPADO → LIBRE)
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#f4f4f6]">
                  Notificaciones de Sillas Liberadas
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPushHistoryModalOpen(false)}
                className="w-8 h-8 rounded border border-[#2a2a35] text-[#9ca3af] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {pushAlertHistory.length === 0 ? (
                <p className="text-xs text-[#9ca3af] py-6 text-center">
                  Aún no se han disparado alertas Push en esta sesión. Haz clic en "Probar Push Ahora" para simular la liberación de una silla.
                </p>
              ) : (
                pushAlertHistory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 bg-[#0d0d10] border border-[#2a2a35] rounded-lg space-y-1 text-xs"
                  >
                    <div className="flex justify-between font-mono-tabular text-[#22c55e]">
                      <strong>{item.title}</strong>
                      <span>{item.timestamp}</span>
                    </div>
                    <p className="text-[#9ca3af]">{item.body}</p>
                    <div className="text-[10px] font-mono-tabular text-[#d4af37]">
                      Canal: {item.deliveredVia}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setPushHistoryModalOpen(false);
                  handleSimulateOccupiedToFreePush();
                }}
                className="px-4 py-2 text-xs font-semibold bg-[#22c55e] text-[#0d0d10] rounded cursor-pointer"
              >
                Disparar Notificación Push de Prueba
              </button>
              <button
                type="button"
                onClick={() => setPushHistoryModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CART DRAWER */}
      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-full max-w-md bg-[#18181d] border-l border-[#2a2a35] h-full flex flex-col justify-between">
            <div className="p-6 border-b border-[#2a2a35] flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#f4f4f6]">
                  Carrito VIP ({cartItemsCount})
                </h2>
                <div className="text-xs font-mono-tabular text-[#d4af37]">
                  Estatus: Nivel {vipTier.name.toUpperCase()} ({loyaltyPoints} pts)
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="w-9 h-9 rounded border border-[#2a2a35] text-[#9ca3af] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {checkoutStep === 'cart' ? (
                <div className="space-y-4">
                  {detailedCart.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-[#0d0d10] border border-[#2a2a35] rounded-lg space-y-2"
                    >
                      <div className="flex justify-between">
                        <div className="font-display text-lg font-semibold text-[#f4f4f6]">
                          {item.name}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setCart((prev) => prev.filter((i) => i.productId !== item.id))
                          }
                          className="text-xs text-[#9ca3af] cursor-pointer"
                        >
                          Quitar
                        </button>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#2a2a35]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => changeCartQty(item.id, -1)}
                            className="w-7 h-7 rounded bg-[#18181d] border border-[#2a2a35] cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-6 text-center font-mono-tabular text-xs">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeCartQty(item.id, 1)}
                            className="w-7 h-7 rounded bg-[#18181d] border border-[#2a2a35] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-mono-tabular text-sm font-semibold text-[#d4af37]">
                          ${item.lineTotal.toFixed(2)} USD
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <form id="storeCheckoutForm" onSubmit={handleStoreCheckout} className="space-y-4">
                  <input
                    type="text"
                    required
                    placeholder="Nombre Completo"
                    value={shippingData.name}
                    onChange={(e) => setShippingData({ ...shippingData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Dirección de Entrega"
                    value={shippingData.address}
                    onChange={(e) => setShippingData({ ...shippingData, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0d0d10] border border-[#2a2a35] rounded text-[#f4f4f6]"
                  />
                  {shippingError && <p className="text-xs text-[#ef4444]">{shippingError}</p>}
                </form>
              )}
            </div>

            {detailedCart.length > 0 && (
              <div className="p-6 bg-[#0d0d10] border-t border-[#2a2a35] space-y-2.5 text-xs">
                <div className="flex justify-between text-base font-bold text-[#f4f4f6]">
                  <span>Total Final</span>
                  <span className="font-mono-tabular text-[#d4af37]">${cartFinalTotal.toFixed(2)} USD</span>
                </div>
                {checkoutStep === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => setCheckoutStep('shipping')}
                    className="w-full py-3.5 px-5 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded cursor-pointer"
                  >
                    Continuar al Envío (+{pointsToEarnInCart} pts) →
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="storeCheckoutForm"
                    className="w-full py-3.5 px-5 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded cursor-pointer"
                  >
                    Confirmar Compra (+{pointsToEarnInCart} pts)
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* REWARD CONFIRMATION MODAL */}
      {rewardConfirmationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#18181d] border-2 border-[#d4af37] rounded-lg p-7 space-y-5">
            <div className="flex items-start justify-between border-b border-[#2a2a35] pb-4">
              <div>
                <div className="text-xs font-mono-tabular text-[#22c55e]">
                  {rewardConfirmationModal.type.toUpperCase()} CONFIRMADO · #{rewardConfirmationModal.code}
                </div>
                <h2 className="font-display text-3xl font-bold text-[#f4f4f6]">
                  ¡Cero fallos, {rewardConfirmationModal.customerName}!
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRewardConfirmationModal(null)}
                className="w-8 h-8 rounded border border-[#2a2a35] text-[#9ca3af] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 bg-[#0d0d10] border border-[#d4af37] rounded-lg space-y-2">
              <div className="font-mono-tabular text-3xl font-bold text-[#22c55e]">
                +{rewardConfirmationModal.pointsEarned} Puntos VIP
              </div>
              <div className="text-xs font-mono-tabular text-[#d4af37]">
                Nuevo Saldo: {rewardConfirmationModal.newTotalBalance} pts (Nivel {rewardConfirmationModal.newTierName})
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setRewardConfirmationModal(null)}
                className="px-5 py-2.5 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOYALTY PROFILE MODAL */}
      {loyaltyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#18181d] border border-[#d4af37] rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[#2a2a35]">
              <div>
                <div className="text-xs font-mono-tabular text-[#d4af37]">
                  NIVEL {vipTier.name.toUpperCase()} VIP
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#f4f4f6]">
                  Saldo Total: {loyaltyPoints} Puntos Patrón
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLoyaltyModalOpen(false)}
                className="w-8 h-8 rounded border border-[#2a2a35] text-[#9ca3af] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <ul className="text-xs text-[#9ca3af] space-y-1.5">
              {vipTier.perks.map((p, i) => (
                <li key={i}>· {p}</li>
              ))}
            </ul>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLoyaltyModalOpen(false)}
                className="min-h-[48px] px-5 py-2.5 text-xs font-semibold bg-[#d4af37] text-[#0d0d10] rounded-xl cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      </AppShell>
    </BarberShopProvider>
  );
}
