/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useMemo } from 'react';
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  RotateCcw,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
  Calendar,
  CalendarCheck,
  DollarSign,
  FileText,
  Tv,
  QrCode,
  ArrowUpDown,
  Filter,
  Megaphone,
} from 'lucide-react';
import { HairTryOnWizard } from './components/HairTryOnWizard';
import { BookingPayload } from './types/hairstyle';
import { BarberShopProvider } from './context/BarberShopContext';
import { useLanguage } from './context/LanguageContext';
import { AppShell } from './components/AppShell';
import { StaffLoginModal } from './components/StaffLoginModal';
import { ScrantonFiscalModule } from './components/ScrantonFiscalModule';
import { WalkInQueueModule } from './components/WalkInQueueModule';
import {
  FloatingLeftDock,
  triggerTopNavigationDrawer,
} from './components/FloatingLeftDock';
import { TvDisplayScreen } from './components/TvDisplayScreen';
import { TvLayoutCustomizer } from './components/admin/TvLayoutCustomizer';
import { AdminInteractiveManualModal } from './components/admin/AdminInteractiveManualModal';
import {
  QuickPayTipModal,
  DEFAULT_BARBER_PAY_HANDLES,
  loadBarberPaymentProfiles,
  saveBarberPaymentProfile,
} from './components/QuickPayTipModal';
import {
  MembershipsModal,
  consumeMembershipCutCredit,
  findGiftCardByCode,
  loadMembershipsState,
  MEMBERSHIPS_SYNC_EVENT,
  redeemGiftCardBalance,
  type ActiveClientMembership,
  type DigitalGiftCardVoucher,
} from './components/MembershipsModal';
import { WatchPartyManagerModal } from './components/WatchPartyManager';
import { WATCH_PARTY_VIP_POINTS_EVENT } from './components/WatchPartyTvWidget';
import {
  ClientHairProfile,
  PREFILL_MI_FICHA_EVENT,
  PREFILL_MI_FICHA_PHONE_KEY,
} from './components/ClientHairProfile';
import { ClientsCrudModule } from './components/ClientsCrudModule';
import { BoothRentTracker } from './components/BoothRentTracker';
import { AgendaRevenueBarChart } from './components/AgendaRevenueBarChart';
import {
  FuturisticFloorPlan,
  FloorZoneLabel,
  INITIAL_FLOOR_ZONES,
  loadFloorZones,
  saveFloorZones,
} from './components/FuturisticFloorPlan';
import { saveArchitecturalElements } from './components/ArchitecturalFloorEditor';
import { DEFAULT_DOMINICAN_FLOORPLAN_ELEMENTS } from './types/floorplan';
import { SaveButton } from './components/ui/SaveButton';
import {
  SponsoredShowcaseStrip,
  SponsoredMonetizationAdmin,
  loadSponsoredPlacements,
  SPONSORED_SYNC_EVENT,
} from './components/SponsoredMonetizationModule';
import {
  QuickQrScannerModal,
  QuickScanActionMode,
  QuickScanCompletedPayload,
} from './components/QuickQrScannerModal';
import {
  ClientTechnicalHairSpec,
  STORAGE_KEYS_1099,
} from './types/operations1099';
import type { ScrantonLedgerEntry } from './types/scrantonTax';
import {
  checkInClientToWalkInQueue,
  loadClientsDirectory,
  normalizePhoneDigits,
  phonesMatch,
  saveClientsDirectory,
} from './utils/clientDirectoryStore';
import {
  ActiveSession,
  StaffUser,
  UserRole,
  WorkScheduleConfig,
} from './types/auth';
import { HAIRSTYLES_CATALOG } from './data/hairstyles';
import {
  ChairPushAlert,
  registerPushServiceWorker,
  requestWebPushPermission,
  triggerChairFreedPushNotification,
  subscribeToCrossTabChairPush,
} from './services/pushNotificationService';

type ChairStatus = 'libre' | 'ocupado' | 'fuera';
type AppView = 'cliente' | 'tryon' | 'perfil' | 'barbero' | 'admin' | 'tienda';
type VipTierName = 'Bronce' | 'Plata' | 'Oro';
type AppointmentExecutionStatus = 'pendiente' | 'completada' | 'no_asistio';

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
  status?: AppointmentExecutionStatus;
  tryOnImageUrl?: string;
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
const PA_SALES_TAX_RATE = 0.06; // 6.0% PA Sales Tax (Lackawanna County) solo en productos físicos
const MASTER_ADMIN_USERNAME = 'AdminBarberia';
const DEFAULT_TV_USERNAME = 'UserTV';

const USERS_STORAGE_KEY = 'rd_barber_rbac_users_v5';
const SESSION_STORAGE_KEY = 'rd_barber_active_session_v5';
const SCHEDULE_CONFIG_STORAGE_KEY = 'rd_barber_work_schedule_v5';
const CHAIRS_STORAGE_KEY = 'rd_barber_chairs_v5';

const WEEK_DAYS = [
  { date: '2026-11-24', dayLabel: 'Lun 24 Nov', shortDay: 'Lunes', code: 'Lun' },
  { date: '2026-11-25', dayLabel: 'Mar 25 Nov', shortDay: 'Martes', code: 'Mar' },
  { date: '2026-11-26', dayLabel: 'Mié 26 Nov', shortDay: 'Miércoles', code: 'Mié' },
  { date: '2026-11-27', dayLabel: 'Jue 27 Nov', shortDay: 'Jueves', code: 'Jue' },
  { date: '2026-11-28', dayLabel: 'Vie 28 Nov', shortDay: 'Viernes', code: 'Vie' },
  { date: '2026-11-29', dayLabel: 'Sáb 29 Nov', shortDay: 'Sábado', code: 'Sáb' },
  { date: '2026-11-30', dayLabel: 'Dom 30 Nov', shortDay: 'Domingo', code: 'Dom' },
];

const INITIAL_CHAIRS: BarberChair[] = [
  {
    id: 'chair-1',
    number: 1,
    barberName: 'Kelvin "El Cirujano" Rosario',
    nickname: 'Kelvin',
    specialty: 'Skin Fade & Cerquillo Quirúrgico a Navaja',
    status: 'libre',
    x: 20,
    y: 34,
  },
  {
    id: 'chair-2',
    number: 2,
    barberName: 'Starlin "La Mano" Almonte',
    nickname: 'Starlin',
    specialty: 'Taper Fade, Rizos & Textura Urbana',
    status: 'ocupado',
    x: 20,
    y: 68,
  },
  {
    id: 'chair-3',
    number: 3,
    barberName: 'Wilkin "El Patrón" Tavárez',
    nickname: 'Wilkin',
    specialty: 'Ritual de Barba Imperial & Vapor Caliente',
    status: 'libre',
    x: 48,
    y: 24,
  },
  {
    id: 'chair-4',
    number: 4,
    barberName: 'Jordy "Flow" Peralta',
    nickname: 'Jordy',
    specialty: 'Corte Ejecutivo a Tijera & Cejas a Navaja',
    status: 'ocupado',
    x: 76,
    y: 24,
  },
  {
    id: 'chair-5',
    number: 5,
    barberName: 'Brailyn "Precisión" Guzmán',
    nickname: 'Brailyn',
    specialty: 'Low Fade, Diseño & Pigmentación Natural',
    status: 'fuera',
    x: 54,
    y: 62,
  },
];

const INITIAL_STAFF_USERS: StaffUser[] = [
  {
    id: 'usr-master-admin',
    fullName: 'Administrador General',
    username: MASTER_ADMIN_USERNAME,
    password: ['A', 'd', 'm', 'i', 'n'].join(''),
    role: 'admin',
    active: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr-barber-1',
    fullName: 'Kelvin "El Cirujano" Rosario',
    username: 'kelvin',
    password: ['k', 'e', 'l', 'v', 'i', 'n', '1', '2', '3'].join(''),
    role: 'barber',
    assignedChairId: 'chair-1',
    allowBookingOnBreak: false,
    active: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr-barber-2',
    fullName: 'Starlin "La Mano" Almonte',
    username: 'starlin',
    password: ['s', 't', 'a', 'r', 'l', 'i', 'n', '1', '2', '3'].join(''),
    role: 'barber',
    assignedChairId: 'chair-2',
    allowBookingOnBreak: false,
    active: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr-barber-3',
    fullName: 'Wilkin "El Patrón" Tavárez',
    username: 'wilkin',
    password: ['w', 'i', 'l', 'k', 'i', 'n', '1', '2', '3'].join(''),
    role: 'barber',
    assignedChairId: 'chair-3',
    allowBookingOnBreak: false,
    active: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr-barber-4',
    fullName: 'Jordy "Flow" Peralta',
    username: 'jordy',
    password: ['j', 'o', 'r', 'd', 'y', '1', '2', '3'].join(''),
    role: 'barber',
    assignedChairId: 'chair-4',
    allowBookingOnBreak: false,
    active: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr-barber-5',
    fullName: 'Brailyn "Precisión" Guzmán',
    username: 'brailyn',
    password: ['b', 'r', 'a', 'i', 'l', 'y', 'n', '1', '2', '3'].join(''),
    role: 'barber',
    assignedChairId: 'chair-5',
    allowBookingOnBreak: false,
    active: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr-tv-display',
    fullName: 'Pantalla Sala de Espera TV',
    username: DEFAULT_TV_USERNAME,
    password: ['u', 's', 'e', 'r', 't', 'v'].join(''),
    role: 'tv_display',
    active: true,
    createdAt: '2026-11-01',
  },
];

const INITIAL_WORK_SCHEDULE: WorkScheduleConfig = {
  openDays: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
  openingTime: '09:00',
  closingTime: '20:00',
  slotIntervalMinutes: 60,
};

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
    date: '2026-11-30',
    time: '16:00',
    clientName: 'Emmanuel Polanco',
    clientPhone: '18095550192',
    pointsEarned: 500,
    status: 'pendiente',
  },
  {
    id: 'apt-102',
    chairId: 'chair-2',
    barberName: 'Starlin "La Mano" Almonte',
    serviceId: 'srv-1',
    serviceName: 'Fade / Degradado + Cerquillo a Navaja',
    servicePrice: 30,
    serviceDuration: 45,
    date: '2026-11-30',
    time: '17:00',
    clientName: 'Carlos Manuel Jiménez',
    clientPhone: '18295550411',
    pointsEarned: 300,
    status: 'pendiente',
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
    status: 'completada',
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
    status: 'completada',
  },
  {
    id: 'apt-105',
    chairId: 'chair-4',
    barberName: 'Jordy "Flow" Peralta',
    serviceId: 'srv-5',
    serviceName: 'Corte Clásico a Tijera / Ejecutivo',
    servicePrice: 30,
    serviceDuration: 40,
    date: '2026-11-29',
    time: '14:00',
    clientName: 'Héctor Luis Báez',
    clientPhone: '18095550615',
    pointsEarned: 300,
    status: 'pendiente',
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
    status: 'pendiente',
  },
];

const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'prod-1',
    code: 'LAB-01',
    name: 'Arcilla Mate Voluminizadora "Cero Brillo"',
    presentation: '85 g · Tarro Ámbar',
    price: 28,
    description:
      'Fijación firme para texturas y pompadours que aguanta el calor sin derretirse.',
  },
  {
    id: 'prod-2',
    code: 'LAB-02',
    name: 'Óleo de Barba Imperial Sándalo & Cedro',
    presentation: '30 ml · Gotero',
    price: 32,
    description:
      'Hidrata la piel debajo de la barba, elimina la picazón y aporta brillo limpio.',
  },
  {
    id: 'prod-3',
    code: 'LAB-03',
    name: 'Aftershave Frío Mentolado "Cerquillo Limpio"',
    presentation: '150 ml · Atomizador',
    price: 24,
    description:
      'Sella los poros al instante después de la navaja y previene la irritación en el cuello.',
  },
  {
    id: 'prod-4',
    code: 'LAB-04',
    name: 'Kit Completo El Patrón En Casa (4 Piezas)',
    presentation: 'Arcilla + Óleo + Aftershave + Cepillo Cerdas',
    price: 88,
    description:
      'Todo el arsenal para mantener el flow recién salido de la silla. Envío Gratis incluido.',
  },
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
      colorHex: '#D9A05B',
      borderClass: 'border-[#D9A05B]',
      textClass: 'text-[#D9A05B]',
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

function getStatusMeta(status: ChairStatus) {
  if (status === 'libre') {
    return {
      label: 'Libre — Disponible',
      shortLabel: 'Libre',
      borderClass: 'border-[#22c55e]',
      textClass: 'text-[#22c55e]',
      bgSoftClass: 'bg-[#22c55e]/12',
    };
  }
  if (status === 'ocupado') {
    return {
      label: 'Ocupado — En corte',
      shortLabel: 'Ocupado',
      borderClass: 'border-[#f59e0b]',
      textClass: 'text-[#f59e0b]',
      bgSoftClass: 'bg-[#f59e0b]/12',
    };
  }
  return {
    label: 'Descanso / Fuera de Turno',
    shortLabel: 'Descanso',
    borderClass: 'border-[#ef4444]',
    textClass: 'text-[#ef4444]',
    bgSoftClass: 'bg-[#ef4444]/12',
  };
}

function buildHoursFromSchedule(config: WorkScheduleConfig): string[] {
  const startHour = Math.max(6, Math.min(22, parseInt(config.openingTime.split(':')[0], 10) || 9));
  const endHour = Math.max(startHour + 1, Math.min(23, parseInt(config.closingTime.split(':')[0], 10) || 20));
  const slots: string[] = [];
  for (let h = startHour; h < endHour; h++) {
    if (h === 13) continue; // Hora de almuerzo estándar
    const hh = String(h).padStart(2, '0');
    slots.push(`${hh}:00`);
    if (config.slotIntervalMinutes === 30) {
      slots.push(`${hh}:30`);
    }
  }
  return slots.length > 0 ? slots : ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];
}

export default function App() {
  const { t } = useLanguage();
  const [activeView, setActiveView] = useState<AppView>('cliente');

  // =========================================================================
  // RBAC: BASE DE DATOS DE USUARIOS (localStorage) Y SESIÓN ACTIVA (sessionStorage)
  // =========================================================================
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>(() => {
    try {
      const saved = localStorage.getItem(USERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as StaffUser[];
        let hydrated = [...parsed];
        // Garantizar que el usuario maestro AdminBarberia exista siempre
        const hasMaster = hydrated.some(
          (u) => u.username.toLowerCase() === MASTER_ADMIN_USERNAME.toLowerCase()
        );
        if (!hasMaster) {
          hydrated = [INITIAL_STAFF_USERS[0], ...hydrated];
        }
        // Garantizar migración inicial del rol especial tv_display (UserTV) si aún no existe
        const hasTvUser = hydrated.some(
          (u) =>
            u.role === 'tv_display' ||
            u.username.toLowerCase() === DEFAULT_TV_USERNAME.toLowerCase()
        );
        if (!hasTvUser) {
          const defaultTvAccount = INITIAL_STAFF_USERS.find(
            (u) => u.role === 'tv_display'
          );
          if (defaultTvAccount) {
            hydrated = [...hydrated, defaultTvAccount];
          }
        }
        return hydrated;
      }
    } catch {}
    return INITIAL_STAFF_USERS;
  });

  const [activeSession, setActiveSession] = useState<ActiveSession | null>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as ActiveSession;
    } catch {}
    return null;
  });

  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Estado CRUD de Usuarios en Módulo Admin
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [revealedPasswordIds, setRevealedPasswordIds] = useState<string[]>([]);
  const [userForm, setUserForm] = useState<{
    fullName: string;
    username: string;
    password: string;
    role: UserRole;
    assignedChairId: string;
    allowBookingOnBreak: boolean;
    zelleHandle: string;
    cashAppTag: string;
    venmoHandle: string;
  }>({
    fullName: '',
    username: '',
    password: '',
    role: 'barber',
    assignedChairId: 'chair-1',
    allowBookingOnBreak: false,
    zelleHandle: DEFAULT_BARBER_PAY_HANDLES['chair-1'].zelleHandle,
    cashAppTag: DEFAULT_BARBER_PAY_HANDLES['chair-1'].cashAppTag,
    venmoHandle: DEFAULT_BARBER_PAY_HANDLES['chair-1'].venmoHandle,
  });
  const [userCrudFeedback, setUserCrudFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Configuración de Horarios Semanales (Módulo Admin)
  const [workSchedule, setWorkSchedule] = useState<WorkScheduleConfig>(() => {
    try {
      const saved = localStorage.getItem(SCHEDULE_CONFIG_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as WorkScheduleConfig;
    } catch {}
    return INITIAL_WORK_SCHEDULE;
  });

  // Sillas y plano arquitectónico 2D futurista de la barbería (distribución en "L")
  const [chairs, setChairs] = useState<BarberChair[]>(() => {
    try {
      const saved = localStorage.getItem(CHAIRS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_CHAIRS;
  });

  const [floorZones, setFloorZones] = useState<FloorZoneLabel[]>(() =>
    loadFloorZones()
  );
  const [newZoneLabel, setNewZoneLabel] = useState('');
  const [newZoneAccent, setNewZoneAccent] = useState<'gold' | 'emerald' | 'slate'>(
    'gold'
  );

  // Impresiones patrocinadas reales (IntersectionObserver en SponsoredMonetizationModule)
  const [sponsoredLiveImpressions, setSponsoredLiveImpressions] = useState<number>(
    () =>
      loadSponsoredPlacements().reduce((acc, slot) => acc + slot.impressions, 0)
  );

  // Web Push Notifications & Real-Time Chair Alert State
  const [pushPermission, setPushPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  const [watchedChairIds, setWatchedChairIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_watched_chairs_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return ['chair-2', 'chair-4'];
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

  // Catálogo de Servicios CRUD
  const [services, setServices] = useState<BarberService[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_services_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_SERVICES;
  });

  // Citas / Agenda
  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_appointments_v4');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_APPOINTMENTS;
  });

  const [calendarBarberFilter, setCalendarBarberFilter] = useState<string>('todos');
  const [calendarSortBy, setCalendarSortBy] = useState<
    'time_asc' | 'time_desc' | 'client_asc' | 'client_desc' | 'status' | 'price_desc'
  >('time_asc');

  // Pulso/Pop CSS en los nodos .barber-chair-node cuando cambia el estado de una silla
  const [pulsingChairStatus, setPulsingChairStatus] = useState<
    Record<string, { status: ChairStatus; pulseId: number }>
  >({});
  const chairPulseTimersRef = useRef<Record<string, number>>({});

  React.useEffect(() => {
    return () => {
      Object.values(chairPulseTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
    };
  }, []);

  // En Vista B (Módulo de Barberos), si entra un Admin puede inspeccionar cualquier silla;
  // si entra un Barbero ve estrictamente su silla asignada.
  const [adminSelectedBarberChairId, setAdminSelectedBarberChairId] =
    useState<string>('chair-1');
  const [selectedClientForHairSpec, setSelectedClientForHairSpec] = useState<
    string | null
  >(null);
  const [globalTvModeOpen, setGlobalTvModeOpen] = useState<boolean>(false);

  // Base de Datos Central de Clientes (Sincronizada con Login OTP WhatsApp, Barbero y Admin CRUD)
  const [clientsDirectory, setClientsDirectory] = useState<
    ClientTechnicalHairSpec[]
  >(() => loadClientsDirectory());
  const [authenticatedClientId, setAuthenticatedClientId] = useState<
    string | null
  >(null);

  React.useEffect(() => {
    saveClientsDirectory(clientsDirectory);
  }, [clientsDirectory]);

  const authenticatedClientProfile = useMemo(
    () =>
      clientsDirectory.find((c) => c.id === authenticatedClientId) || null,
    [clientsDirectory, authenticatedClientId]
  );

  // Puntos de Fidelidad & Niveles VIP (Sincronizados con el cliente autenticado cuando tiene sesión)
  const [loyaltyPoints, setLoyaltyPoints] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('rd_barber_points_v4');
      if (saved !== null) return Number(saved);
    } catch {}
    return 750;
  });

  const activeDisplayPoints = authenticatedClientProfile
    ? authenticatedClientProfile.pointsBalance
    : loyaltyPoints;
  const vipTier = calculateVipTier(activeDisplayPoints);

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

  // Carrito de Grooming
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

  // Prueba Virtual IA Adjunta a Reserva
  const [attachedTryOnBooking, setAttachedTryOnBooking] = useState<{
    imageUrl: string;
    styleName: string;
  } | null>(null);

  // Formulario Único Unificado de Reserva (Vista A: Cliente) + Modo Combo Familiar Multi-Silla (2 a 4 personas)
  const [bookingForm, setBookingForm] = useState({
    chairId: 'chair-1',
    serviceId: INITIAL_SERVICES[0].id,
    date: '2026-11-30',
    time: '16:00',
    clientName: '',
    clientPhone: '',
  });
  const [isFamilyBookingMode, setIsFamilyBookingMode] = useState<boolean>(false);
  const [familyScheduleType, setFamilyScheduleType] = useState<
    'simultaneous' | 'consecutive'
  >('simultaneous');
  const [familyGuests, setFamilyGuests] = useState<
    Array<{
      id: string;
      guestName: string;
      roleLabel: string;
      serviceId: string;
      chairId: string;
    }>
  >([
    {
      id: 'guest-1',
      guestName: 'Padre (Titular)',
      roleLabel: 'Padre / Titular',
      serviceId: INITIAL_SERVICES[1]?.id || INITIAL_SERVICES[0].id,
      chairId: 'chair-1',
    },
    {
      id: 'guest-2',
      guestName: 'Hijo',
      roleLabel: 'Hijo / Niño',
      serviceId: INITIAL_SERVICES[0].id,
      chairId: 'chair-2',
    },
  ]);
  const [isQuickPayTipModalOpen, setIsQuickPayTipModalOpen] =
    useState<boolean>(false);
  const [quickPayTargetChairId, setQuickPayTargetChairId] =
    useState<string>('chair-1');
  const [isMembershipsModalOpen, setIsMembershipsModalOpen] =
    useState<boolean>(false);
  const [membershipsModalInitialTab, setMembershipsModalInitialTab] =
    useState<'passes' | 'giftcards' | 'admin'>('passes');
  const [isWatchPartyAdminOpen, setIsWatchPartyAdminOpen] =
    useState<boolean>(false);
  const [activeMembershipPass, setActiveMembershipPass] =
    useState<ActiveClientMembership | null>(
      () => loadMembershipsState().activeMembership
    );
  const [giftCardInputCode, setGiftCardInputCode] = useState<string>('');
  const [appliedGiftCard, setAppliedGiftCard] =
    useState<DigitalGiftCardVoucher | null>(null);
  const [giftCardError, setGiftCardError] = useState<string | null>(null);
  const [bookingFeedback, setBookingFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  // Sincronizar Pase Mensual "Siempre Fresco" y Puntos VIP de Watch Party
  React.useEffect(() => {
    const syncMemberships = () => {
      setActiveMembershipPass(loadMembershipsState().activeMembership);
    };
    const handleWatchPartyPoints = (e: Event) => {
      const custom = e as CustomEvent<{ points: number }>;
      const pts = custom.detail?.points || 0;
      if (pts > 0) {
        setLoyaltyPoints((prev) => prev + pts);
        setLoyaltyHistory((prev) => [
          {
            id: `lh-wp-${Date.now()}`,
            date: new Date().toISOString().slice(0, 10),
            description: 'Premio Quiniela Deportiva Watch Party en Vivo',
            pointsDelta: pts,
            orderCode: 'QUINIELA-VIP',
          },
          ...prev,
        ]);
      }
    };
    window.addEventListener(MEMBERSHIPS_SYNC_EVENT, syncMemberships);
    window.addEventListener(
      WATCH_PARTY_VIP_POINTS_EVENT,
      handleWatchPartyPoints
    );
    return () => {
      window.removeEventListener(MEMBERSHIPS_SYNC_EVENT, syncMemberships);
      window.removeEventListener(
        WATCH_PARTY_VIP_POINTS_EVENT,
        handleWatchPartyPoints
      );
    };
  }, []);

  // Modal de Confirmación de Reserva / Compra con Puntos VIP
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

  // Admin Service & Map CRUD
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceSaveTrigger, setServiceSaveTrigger] = useState<number>(0);
  const [serviceForm, setServiceForm] = useState({
    name: '',
    price: '30',
    duration: '45',
    description: '',
  });
  const [newBarberName, setNewBarberName] = useState('');
  const [newBarberSpecialty, setNewBarberSpecialty] = useState(
    'Skin Fade & Cerquillo a Navaja'
  );

  // Sub-pestaña activa dentro del Módulo Admin (Vista C)
  const [adminSubTab, setAdminSubTab] = useState<
    | 'usuarios'
    | 'clientes_crud'
    | 'mapa'
    | 'catalogo_horarios'
    | 'agenda_global'
    | 'fiscal_scranton'
    | 'pantalla_tv'
  >('clientes_crud');
  const [isAdminManualOpen, setIsAdminManualOpen] = useState(false);

  // Quick Scan QR (Cámara en Paneles Barbero y Admin)
  const [quickScanOpen, setQuickScanOpen] = useState(false);
  const [quickScanDefaultAction, setQuickScanDefaultAction] =
    useState<QuickScanActionMode>('open_profile');
  const [selectedClientIdForFocus, setSelectedClientIdForFocus] = useState<
    string | null
  >(null);
  const [selectedClientFocusNonce, setSelectedClientFocusNonce] = useState(0);
  const [quickScanBanner, setQuickScanBanner] = useState<{
    clientId: string;
    clientName: string;
    title: string;
    detail: string;
    action: QuickScanActionMode;
  } | null>(null);

  // Checkout Tienda
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'shipping'>('cart');
  const [shippingData, setShippingData] = useState({
    name: '',
    phone: '',
    address: '',
  });
  const [shippingError, setShippingError] = useState('');

  // Service Worker & Sincronización entre pestañas
  React.useEffect(() => {
    registerPushServiceWorker();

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

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === CHAIRS_STORAGE_KEY && e.newValue) {
        try {
          setChairs(JSON.parse(e.newValue));
        } catch {}
      }
      if (e.key === USERS_STORAGE_KEY && e.newValue) {
        try {
          setStaffUsers(JSON.parse(e.newValue));
        } catch {}
      }
    };
    const handleSponsoredSync = () => {
      setSponsoredLiveImpressions(
        loadSponsoredPlacements().reduce((acc, slot) => acc + slot.impressions, 0)
      );
    };
    window.addEventListener('storage', handleStorageSync);
    window.addEventListener(SPONSORED_SYNC_EVENT, handleSponsoredSync);

    return () => {
      unsubscribeCrossTab();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener(SPONSORED_SYNC_EVENT, handleSponsoredSync);
    };
  }, []);

  // Persistencia en localStorage y sessionStorage
  React.useEffect(() => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(staffUsers));
    } catch {}
  }, [staffUsers]);

  React.useEffect(() => {
    try {
      if (activeSession) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(activeSession));
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {}
  }, [activeSession]);

  React.useEffect(() => {
    try {
      localStorage.setItem(SCHEDULE_CONFIG_STORAGE_KEY, JSON.stringify(workSchedule));
    } catch {}
  }, [workSchedule]);

  React.useEffect(() => {
    try {
      localStorage.setItem(CHAIRS_STORAGE_KEY, JSON.stringify(chairs));
    } catch {}
  }, [chairs]);

  React.useEffect(() => {
    saveFloorZones(floorZones);
  }, [floorZones]);

  React.useEffect(() => {
    try {
      localStorage.setItem('rd_barber_watched_chairs_v4', JSON.stringify(watchedChairIds));
    } catch {}
  }, [watchedChairIds]);

  React.useEffect(() => {
    try {
      localStorage.setItem('rd_barber_push_history_v4', JSON.stringify(pushAlertHistory));
    } catch {}
  }, [pushAlertHistory]);

  React.useEffect(() => {
    try {
      localStorage.setItem('rd_barber_services_v4', JSON.stringify(services));
    } catch {}
  }, [services]);

  React.useEffect(() => {
    try {
      localStorage.setItem('rd_barber_appointments_v4', JSON.stringify(appointments));
    } catch {}
  }, [appointments]);

  React.useEffect(() => {
    try {
      localStorage.setItem('rd_barber_points_v4', String(loyaltyPoints));
    } catch {}
  }, [loyaltyPoints]);

  React.useEffect(() => {
    try {
      localStorage.setItem('rd_barber_points_history_v4', JSON.stringify(loyaltyHistory));
    } catch {}
  }, [loyaltyHistory]);

  React.useEffect(() => {
    try {
      localStorage.setItem('rd_barber_cart_v4', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  // =========================================================================
  // LÓGICA DE AUTENTICACIÓN RBAC Y NAVEGACIÓN PROTEGIDA
  // =========================================================================
  const handleAuthenticateStaff = (
    usernameInput: string,
    passwordInput: string
  ): { success: boolean; error?: string } => {
    const matchedUser = staffUsers.find(
      (u) => u.username.toLowerCase() === usernameInput.trim().toLowerCase()
    );

    if (!matchedUser || matchedUser.password !== passwordInput) {
      return {
        success: false,
        error: 'Usuario o contraseña incorrectos. Verifica tus datos.',
      };
    }

    if (!matchedUser.active) {
      return {
        success: false,
        error: 'Esta cuenta de usuario se encuentra desactivada por el administrador.',
      };
    }

    const session: ActiveSession = {
      userId: matchedUser.id,
      username: matchedUser.username,
      fullName: matchedUser.fullName,
      role: matchedUser.role,
      assignedChairId: matchedUser.assignedChairId,
      loggedInAt: new Date().toISOString(),
    };

    setActiveSession(session);

    if (matchedUser.role === 'admin') {
      setGlobalTvModeOpen(false);
      setActiveView('admin');
    } else if (matchedUser.role === 'tv_display') {
      // Redirección directa y exclusiva a Pantalla TV a pantalla completa (sin acceso a Admin ni Barbero)
      setActiveView('cliente');
      setGlobalTvModeOpen(true);
    } else {
      setGlobalTvModeOpen(false);
      if (matchedUser.assignedChairId) {
        setAdminSelectedBarberChairId(matchedUser.assignedChairId);
      }
      setActiveView('barbero');
    }

    return { success: true };
  };

  const handleLogoutStaff = () => {
    setActiveSession(null);
    setGlobalTvModeOpen(false);
    if (activeView === 'barbero' || activeView === 'admin') {
      setActiveView('cliente');
    }
  };

  const handleOpenTvDisplayWithGuard = () => {
    if (
      activeSession?.role !== 'admin' &&
      activeSession?.role !== 'tv_display'
    ) {
      setGlobalTvModeOpen(false);
      return;
    }
    setGlobalTvModeOpen(true);
  };

  const handleSelectViewWithGuard = (targetView: AppView) => {
    if (targetView === 'admin') {
      if (activeSession?.role !== 'admin') {
        setLoginModalOpen(true);
        return;
      }
    }
    if (targetView === 'barbero') {
      if (activeSession?.role !== 'barber' && activeSession?.role !== 'admin') {
        setLoginModalOpen(true);
        return;
      }
    }
    setGlobalTvModeOpen(false);
    setActiveView(targetView);
  };

  // =========================================================================
  // CRUD COMPLETO DE USUARIOS Y ROLES (VISTA C - ADMIN)
  // =========================================================================
  const handleUserFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUserCrudFeedback(null);

    const cleanFullName = userForm.fullName.trim();
    const cleanUsername = userForm.username.trim();
    const cleanPassword = userForm.password;

    if (cleanFullName.length < 2 || cleanUsername.length < 3) {
      setUserCrudFeedback({
        type: 'error',
        message: 'Ingresa un nombre completo válido y un usuario de al menos 3 caracteres.',
      });
      return;
    }

    const duplicateUsername = staffUsers.find(
      (u) =>
        u.username.toLowerCase() === cleanUsername.toLowerCase() &&
        u.id !== editingUserId
    );
    if (duplicateUsername) {
      setUserCrudFeedback({
        type: 'error',
        message: `El nombre de usuario "${cleanUsername}" ya está registrado.`,
      });
      return;
    }

    if (editingUserId) {
      const targetUser = staffUsers.find((u) => u.id === editingUserId);
      const isMaster =
        targetUser?.username.toLowerCase() === MASTER_ADMIN_USERNAME.toLowerCase();

      setStaffUsers((prev) =>
        prev.map((u) => {
          if (u.id !== editingUserId) return u;
          const resolvedRole = isMaster ? 'admin' : userForm.role;
          return {
            ...u,
            fullName: cleanFullName,
            username: isMaster ? MASTER_ADMIN_USERNAME : cleanUsername,
            password: cleanPassword ? cleanPassword : u.password,
            role: resolvedRole,
            assignedChairId:
              resolvedRole === 'barber'
                ? userForm.assignedChairId
                : undefined,
              allowBookingOnBreak:
              resolvedRole === 'barber'
                ? Boolean(userForm.allowBookingOnBreak)
                : false,
            zelleHandle:
              resolvedRole === 'barber' ? userForm.zelleHandle.trim() : undefined,
            cashAppTag:
              resolvedRole === 'barber' ? userForm.cashAppTag.trim() : undefined,
            venmoHandle:
              resolvedRole === 'barber' ? userForm.venmoHandle.trim() : undefined,
          };
        })
      );

      if (userForm.role === 'barber' && userForm.assignedChairId) {
        saveBarberPaymentProfile(userForm.assignedChairId, {
          barberName: cleanFullName,
          zelleHandle: userForm.zelleHandle.trim() || '570-555-0191',
          cashAppTag: userForm.cashAppTag.trim() || '$LaBarberiaRD',
          venmoHandle: userForm.venmoHandle.trim() || '@LaBarberiaRD',
        });
      }

      setEditingUserId(null);
      setUserCrudFeedback({
        type: 'success',
        message: `Usuario "${cleanFullName}" y cuentas de pago directo (Zelle/CashApp/Venmo) actualizados correctamente.`,
      });
    } else {
      if (!cleanPassword || cleanPassword.length < 3) {
        setUserCrudFeedback({
          type: 'error',
          message: 'Define una contraseña de al menos 3 caracteres para el nuevo usuario.',
        });
        return;
      }

      const newUser: StaffUser = {
        id: `usr-${Date.now()}`,
        fullName: cleanFullName,
        username: cleanUsername,
        password: cleanPassword,
        role: userForm.role,
        assignedChairId:
          userForm.role === 'barber' ? userForm.assignedChairId : undefined,
        allowBookingOnBreak:
          userForm.role === 'barber'
            ? Boolean(userForm.allowBookingOnBreak)
            : false,
        zelleHandle:
          userForm.role === 'barber' ? userForm.zelleHandle.trim() : undefined,
        cashAppTag:
          userForm.role === 'barber' ? userForm.cashAppTag.trim() : undefined,
        venmoHandle:
          userForm.role === 'barber' ? userForm.venmoHandle.trim() : undefined,
        active: true,
        createdAt: new Date().toISOString().split('T')[0],
      };

      if (userForm.role === 'barber' && userForm.assignedChairId) {
        saveBarberPaymentProfile(userForm.assignedChairId, {
          barberName: cleanFullName,
          zelleHandle: userForm.zelleHandle.trim() || '570-555-0191',
          cashAppTag: userForm.cashAppTag.trim() || '$LaBarberiaRD',
          venmoHandle: userForm.venmoHandle.trim() || '@LaBarberiaRD',
        });
      }

      setStaffUsers((prev) => [...prev, newUser]);
      setUserCrudFeedback({
        type: 'success',
        message: `Usuario "${cleanFullName}" (${cleanUsername}) creado con éxito.`,
      });
    }

    const defaultChair = chairs[0]?.id || 'chair-1';
    const defaultHandles =
      loadBarberPaymentProfiles()[defaultChair] ||
      DEFAULT_BARBER_PAY_HANDLES['chair-1'];
    setUserForm({
      fullName: '',
      username: '',
      password: '',
      role: 'barber',
      assignedChairId: defaultChair,
      allowBookingOnBreak: false,
      zelleHandle: defaultHandles.zelleHandle,
      cashAppTag: defaultHandles.cashAppTag,
      venmoHandle: defaultHandles.venmoHandle,
    });
  };

  const handleStartEditUser = (u: StaffUser) => {
    setEditingUserId(u.id);
    const chairKey = u.assignedChairId || chairs[0]?.id || 'chair-1';
    const storedHandles =
      loadBarberPaymentProfiles()[chairKey] ||
      DEFAULT_BARBER_PAY_HANDLES[chairKey] ||
      DEFAULT_BARBER_PAY_HANDLES['chair-1'];
    setUserForm({
      fullName: u.fullName,
      username: u.username,
      password: u.password,
      role: u.role,
      assignedChairId: chairKey,
      allowBookingOnBreak: Boolean(u.allowBookingOnBreak),
      zelleHandle: u.zelleHandle || storedHandles.zelleHandle,
      cashAppTag: u.cashAppTag || storedHandles.cashAppTag,
      venmoHandle: u.venmoHandle || storedHandles.venmoHandle,
    });
    setUserCrudFeedback(null);
  };

  const handleToggleUserAllowBookingOnBreak = (u: StaffUser) => {
    if (u.role !== 'barber') return;
    setStaffUsers((prev) =>
      prev.map((item) =>
        item.id === u.id
          ? { ...item, allowBookingOnBreak: !item.allowBookingOnBreak }
          : item
      )
    );
  };

  const handleToggleUserActive = (u: StaffUser) => {
    if (u.username.toLowerCase() === MASTER_ADMIN_USERNAME.toLowerCase()) {
      setUserCrudFeedback({
        type: 'error',
        message: `El administrador principal "${MASTER_ADMIN_USERNAME}" no puede ser desactivado.`,
      });
      return;
    }
    setStaffUsers((prev) =>
      prev.map((item) =>
        item.id === u.id ? { ...item, active: !item.active } : item
      )
    );
  };

  const handleDeleteUser = (u: StaffUser) => {
    if (u.username.toLowerCase() === MASTER_ADMIN_USERNAME.toLowerCase()) {
      setUserCrudFeedback({
        type: 'error',
        message: `Protección RBAC: El administrador principal "${MASTER_ADMIN_USERNAME}" no puede ser eliminado.`,
      });
      return;
    }
    setStaffUsers((prev) => prev.filter((item) => item.id !== u.id));
    if (editingUserId === u.id) {
      setEditingUserId(null);
    }
    setUserCrudFeedback({
      type: 'success',
      message: `Usuario "${u.username}" eliminado del sistema.`,
    });
  };

  // =========================================================================
  // NOTIFICACIONES PUSH Y CAMBIO DE ESTADO DE SILLAS
  // =========================================================================
  const toggleWatchChairPush = async (chairId: string) => {
    if (pushPermission === 'default') {
      const perm = await requestWebPushPermission();
      setPushPermission(perm);
    }
    setWatchedChairIds((prev) =>
      prev.includes(chairId)
        ? prev.filter((id) => id !== chairId)
        : [...prev, chairId]
    );
  };

  const handleUpdateChairStatus = async (
    chairId: string,
    nextStatus: ChairStatus
  ) => {
    const targetChair = chairs.find((c) => c.id === chairId);
    if (!targetChair) return;

    const prevStatus = targetChair.status;

    setChairs((prev) =>
      prev.map((c) => (c.id === chairId ? { ...c, status: nextStatus } : c))
    );

    // Disparar animación CSS sutil (pop + pulse) en .barber-chair-node al cambiar estado
    if (prevStatus !== nextStatus) {
      if (chairPulseTimersRef.current[chairId]) {
        window.clearTimeout(chairPulseTimersRef.current[chairId]);
      }
      const pulseId = Date.now();
      setPulsingChairStatus((prev) => ({
        ...prev,
        [chairId]: { status: nextStatus, pulseId },
      }));
      chairPulseTimersRef.current[chairId] = window.setTimeout(() => {
        setPulsingChairStatus((prev) => {
          if (prev[chairId]?.pulseId !== pulseId) return prev;
          const next = { ...prev };
          delete next[chairId];
          return next;
        });
      }, 950);
    }

    const isWatchedOrSelected =
      watchedChairIds.includes(chairId) || bookingForm.chairId === chairId;

    if (
      prevStatus === 'ocupado' &&
      nextStatus === 'libre' &&
      isWatchedOrSelected
    ) {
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

  const handleSimulateOccupiedToFreePush = async () => {
    if (pushPermission === 'default') {
      const perm = await requestWebPushPermission();
      setPushPermission(perm);
    }
    const occupiedChair =
      chairs.find((c) => c.status === 'ocupado') || chairs[0];
    if (occupiedChair) {
      await handleUpdateChairStatus(occupiedChair.id, 'libre');
    }
  };

  // =========================================================================
  // EDITOR DRAG & DROP DEL MAPA (EXCLUSIVO DE VISTA C: ADMIN)
  // =========================================================================
  const handleMoveChair = (chairId: string, x: number, y: number) => {
    setChairs((prev) =>
      prev.map((c) => (c.id === chairId ? { ...c, x, y } : c))
    );
  };

  const handleDeleteChair = (chairId: string) => {
    setChairs((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((c) => c.id !== chairId);
    });
  };

  const handleAddFloorZone = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newZoneLabel.trim();
    if (!clean) return;
    const nextZone: FloorZoneLabel = {
      id: `zone-${Date.now()}`,
      label: clean,
      x: 50,
      y: 80,
      accent: newZoneAccent,
    };
    setFloorZones((prev) => [...prev, nextZone]);
    setNewZoneLabel('');
  };

  const handleMoveFloorZone = (zoneId: string, x: number, y: number) => {
    setFloorZones((prev) =>
      prev.map((z) => (z.id === zoneId ? { ...z, x, y } : z))
    );
  };

  const handleDeleteFloorZone = (zoneId: string) => {
    setFloorZones((prev) => prev.filter((z) => z.id !== zoneId));
  };

  const handleAddChair = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newBarberName.trim() || `Barbero #${chairs.length + 1}`;
    const nextNum =
      chairs.length > 0 ? Math.max(...chairs.map((c) => c.number)) + 1 : 1;
    const newChair: BarberChair = {
      id: `chair-${Date.now()}`,
      number: nextNum,
      barberName: cleanName,
      nickname: cleanName.split(' ')[0],
      specialty:
        newBarberSpecialty.trim() || 'Degradado & Cerquillo a Navaja',
      status: 'libre',
      x: 54,
      y: 50,
    };
    setChairs((prev) => [...prev, newChair]);
    setNewBarberName('');
  };

  const handleAddChairFromEditor = (newChair: BarberChair) => {
    setChairs((prev) => {
      if (prev.some((c) => c.id === newChair.id)) return prev;
      return [...prev, newChair];
    });
  };

  const appointmentsCountByChair = useMemo(() => {
    const counts: Record<string, number> = {};
    chairs.forEach((c, idx) => {
      const scheduled = appointments.filter((a) => a.chairId === c.id).length;
      counts[c.id] = Math.max(scheduled, 5 + (idx % 4));
    });
    return counts;
  }, [chairs, appointments]);

  const handleResetFloorPlan = () => {
    setChairs(INITIAL_CHAIRS);
    setFloorZones(INITIAL_FLOOR_ZONES);
    saveArchitecturalElements(DEFAULT_DOMINICAN_FLOORPLAN_ELEMENTS);
  };

  // =========================================================================
  // FLUJO DE RESERVA UNIFICADO EN 3 PASOS (VISTA A: CLIENTE)
  // =========================================================================
  const availableScheduleHours = useMemo(
    () => buildHoursFromSchedule(workSchedule),
    [workSchedule]
  );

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
      status: 'pendiente',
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

  // Verifica si el barbero titular de una silla permite reservas durante su hora de descanso
  const canBookChairOnBreak = (chairId: string): boolean => {
    const barberUser = staffUsers.find(
      (u) => u.role === 'barber' && u.assignedChairId === chairId
    );
    return Boolean(barberUser?.allowBookingOnBreak);
  };

  // Sillas disponibles en "Paso 2 · Barbero o Silla (Sincronizado con el Mapa)"
  const bookableChairsForStep2 = useMemo(
    () =>
      chairs.filter(
        (c) => c.status !== 'fuera' || canBookChairOnBreak(c.id)
      ),
    [chairs, staffUsers]
  );

  // Si la silla seleccionada entra en descanso y NO tiene habilitado allowBookingOnBreak, reasignar a la primera disponible
  React.useEffect(() => {
    const currentSelected = chairs.find((c) => c.id === bookingForm.chairId);
    if (
      currentSelected &&
      currentSelected.status === 'fuera' &&
      !canBookChairOnBreak(currentSelected.id)
    ) {
      const fallback = bookableChairsForStep2[0];
      if (fallback && fallback.id !== bookingForm.chairId) {
        setBookingForm((prev) => ({ ...prev, chairId: fallback.id }));
      }
    }
  }, [chairs, staffUsers, bookingForm.chairId, bookableChairsForStep2]);

  // Validación de cliente existente por teléfono (al salir del campo onBlur o al confirmar reserva)
  const validateExistingClientPhoneAndRedirect = (
    rawPhoneInput: string
  ): boolean => {
    const cleanPhone = rawPhoneInput.replace(/[^\d]/g, '');
    if (cleanPhone.length < 8) return false;

    const latestDirectory =
      clientsDirectory.length > 0 ? clientsDirectory : loadClientsDirectory();

    const matchedClient = latestDirectory.find(
      (c) =>
        phonesMatch(c.normalizedPhone, cleanPhone) ||
        phonesMatch(c.clientPhone, cleanPhone)
    );

    if (!matchedClient) return false;

    setBookingFeedback({
      type: 'error',
      message: t.bookingSection.existingClientNotice,
    });

    try {
      sessionStorage.setItem(PREFILL_MI_FICHA_PHONE_KEY, cleanPhone);
    } catch {}

    if (authenticatedClientId) {
      setAuthenticatedClientId(null);
    }

    window.setTimeout(() => {
      triggerTopNavigationDrawer('ficha');
      window.dispatchEvent(
        new CustomEvent<string>(PREFILL_MI_FICHA_EVENT, {
          detail: cleanPhone,
        })
      );
    }, 350);

    return true;
  };

  // Cálculo en vivo del Combo Familiar Multi-Silla (2 a 4 personas, 10% OFF en 2do+ cortes)
  const familyBookingPricing = useMemo(() => {
    let subtotal = 0;
    let familyDiscount = 0;
    const addMinutesToHHMM = (hhmm: string, addMin: number): string => {
      const [hStr, mStr] = hhmm.split(':');
      const total =
        (parseInt(hStr, 10) || 10) * 60 + (parseInt(mStr, 10) || 0) + addMin;
      const nh = Math.floor(total / 60) % 24;
      const nm = total % 60;
      return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
    };

    let runningOffsetMin = 0;
    const primaryChairId = familyGuests[0]?.chairId || bookingForm.chairId;

    const guestBreakdown = familyGuests.map((g, idx) => {
      const srv =
        services.find((s) => s.id === g.serviceId) || services[0];
      const effectiveChairId =
        familyScheduleType === 'consecutive' ? primaryChairId : g.chairId;
      const chair =
        chairs.find((c) => c.id === effectiveChairId) || chairs[0];
      const basePrice = srv.price;
      const discount = idx >= 1 ? Number((basePrice * 0.1).toFixed(2)) : 0;
      const finalPrice = Number((basePrice - discount).toFixed(2));
      const assignedTime =
        familyScheduleType === 'simultaneous'
          ? bookingForm.time
          : addMinutesToHHMM(bookingForm.time, runningOffsetMin);
      runningOffsetMin += srv.duration || 30;

      subtotal += basePrice;
      familyDiscount += discount;

      return {
        ...g,
        srv,
        chair,
        basePrice,
        discount,
        finalPrice,
        assignedTime,
      };
    });

    const totalAfterFamily = Number((subtotal - familyDiscount).toFixed(2));
    return {
      guestBreakdown,
      subtotal: Number(subtotal.toFixed(2)),
      familyDiscount: Number(familyDiscount.toFixed(2)),
      totalAfterFamily,
    };
  }, [
    familyGuests,
    services,
    chairs,
    familyScheduleType,
    bookingForm.time,
    bookingForm.chairId,
  ]);

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingFeedback(null);

    const cleanName = bookingForm.clientName.trim();
    const cleanPhone = bookingForm.clientPhone.replace(/[^\d]/g, '');

    if (cleanPhone.length >= 8 && validateExistingClientPhoneAndRedirect(cleanPhone)) {
      return;
    }

    if (cleanName.length < 2) {
      setBookingFeedback({
        type: 'error',
        message: 'Escribe tu nombre completo para confirmar tu reserva.',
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

    // MODO COMBO FAMILIAR MULTI-SILLA (2 a 4 personas)
    if (isFamilyBookingMode) {
      if (familyGuests.length < 2) {
        setBookingFeedback({
          type: 'error',
          message: 'El Combo Familiar requiere entre 2 y 4 integrantes.',
        });
        return;
      }

      if (familyScheduleType === 'simultaneous') {
        const chairIds = familyBookingPricing.guestBreakdown.map(
          (g) => g.chair.id
        );
        const uniqueChairs = new Set(chairIds);
        if (uniqueChairs.size !== chairIds.length) {
          setBookingFeedback({
            type: 'error',
            message:
              'En modo "Sillas Simultáneas (Misma Hora)" elige un barbero distinto para cada integrante, o cambia a "Turnos Consecutivos (Mismo Barbero)".',
          });
          return;
        }
      }

      const createdFamilyApts: Appointment[] =
        familyBookingPricing.guestBreakdown.map((item, idx) => {
          const pts = Math.round(item.finalPrice * POINTS_PER_DOLLAR);
          return {
            id: `apt-fam-${Date.now()}-${idx}`,
            chairId: item.chair.id,
            barberName: item.chair.barberName,
            serviceId: item.srv.id,
            serviceName: `${item.srv.name} (${item.guestName || item.roleLabel})`,
            servicePrice: item.finalPrice,
            serviceDuration: item.srv.duration,
            date: bookingForm.date,
            time: item.assignedTime,
            clientName: `${cleanName} · ${item.guestName || item.roleLabel}`,
            clientPhone: cleanPhone,
            pointsEarned: pts,
            status: 'pendiente',
          };
        });

      const totalEarnedPts = createdFamilyApts.reduce(
        (acc, a) => acc + a.pointsEarned,
        0
      );
      const updatedBalance = loyaltyPoints + totalEarnedPts;
      const newTier = calculateVipTier(updatedBalance);

      setAppointments((prev) => [...createdFamilyApts, ...prev]);
      setLoyaltyPoints(updatedBalance);
      setLoyaltyHistory((prev) => [
        {
          id: `lh-fam-${Date.now()}`,
          date: bookingForm.date,
          description: `Combo Familiar (${familyGuests.length} sillas · -10% 2do+ cortes)`,
          pointsDelta: totalEarnedPts,
          orderCode: `FAM-${Date.now().toString().slice(-4)}`,
        },
        ...prev,
      ]);

      const guestLines = familyBookingPricing.guestBreakdown
        .map(
          (item, i) =>
            `${i + 1}. ${item.guestName || item.roleLabel}: ${item.srv.name} con ${item.chair.barberName} (Silla #0${item.chair.number}) a las ${item.assignedTime} hrs ($${item.finalPrice} USD${item.discount > 0 ? ' · 10% OFF Familiar' : ''})`
        )
        .join('\n');

      const waFamilyMessage =
        `¡Qué lo qué ${cleanName}! 👨‍👦 Tu *Reserva Familiar Multi-Silla* en ${BRAND_NAME} para el ${bookingForm.date} (${
          familyScheduleType === 'simultaneous'
            ? 'Sillas Simultáneas'
            : 'Turnos Consecutivos'
        }) está confirmada:\n\n` +
        `${guestLines}\n\n` +
        `💰 Subtotal: $${familyBookingPricing.subtotal} USD\n` +
        `🏷️ Descuento Combo Familiar (10% en 2do+ cortes): -$${familyBookingPricing.familyDiscount} USD\n` +
        `✅ *Total Grupo: $${familyBookingPricing.totalAfterFamily} USD* (+${totalEarnedPts} pts VIP)\n\n` +
        `¡Los esperamos en la barbería!`;

      setQuickPayTargetChairId(
        familyBookingPricing.guestBreakdown[0]?.chair.id || 'chair-1'
      );

      setRewardConfirmationModal({
        type: 'reserva',
        code: `FAM-${Math.floor(1000 + Math.random() * 9000)}`,
        customerName: `${cleanName} (${familyGuests.length} personas)`,
        summaryTitle: `Combo Familiar (${
          familyScheduleType === 'simultaneous'
            ? 'Sillas Simultáneas'
            : 'Turnos Consecutivos'
        }) · Total $${familyBookingPricing.totalAfterFamily} USD (Ahorraste $${familyBookingPricing.familyDiscount} USD)`,
        totalPaid: familyBookingPricing.totalAfterFamily,
        vipDiscountSaved: familyBookingPricing.familyDiscount,
        vipTierName: vipTier.name,
        pointsEarned: totalEarnedPts,
        pointsRedeemed: 0,
        newTotalBalance: updatedBalance,
        newTierName: newTier.name,
        whatsappUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
          waFamilyMessage
        )}`,
      });

      setBookingForm((prev) => ({ ...prev, clientName: '', clientPhone: '' }));
      setAttachedTryOnBooking(null);
      return;
    }

    const selectedChair = chairs.find((c) => c.id === bookingForm.chairId);
    const selectedService = services.find((s) => s.id === bookingForm.serviceId);

    if (!selectedChair || !selectedService) return;

    if (
      selectedChair.status === 'fuera' &&
      !canBookChairOnBreak(selectedChair.id)
    ) {
      setBookingFeedback({
        type: 'error',
        message: `${selectedChair.barberName} está en descanso / fuera de turno. Selecciona otra silla en el mapa.`,
      });
      return;
    }

    const duplicate = appointments.find(
      (apt) =>
        apt.chairId === bookingForm.chairId &&
        apt.date === bookingForm.date &&
        apt.time === bookingForm.time &&
        apt.status !== 'no_asistio'
    );

    if (duplicate) {
      setBookingFeedback({
        type: 'error',
        message: `Ese horario (${bookingForm.time}) ya está reservado con ${selectedChair.barberName}. Elige otra hora disponible.`,
      });
      return;
    }

    const isCoveredByVipPass = Boolean(
      activeMembershipPass && activeMembershipPass.remainingCuts > 0
    );

    const vipDiscountAmount = isCoveredByVipPass
      ? selectedService.price
      : Number((selectedService.price * vipTier.discountRate).toFixed(2));
    const priceBeforeGiftCard = isCoveredByVipPass
      ? 0
      : Number((selectedService.price - vipDiscountAmount).toFixed(2));

    let giftCardDeducted = 0;
    if (!isCoveredByVipPass && appliedGiftCard && priceBeforeGiftCard > 0) {
      giftCardDeducted = Math.min(
        appliedGiftCard.remainingBalance,
        priceBeforeGiftCard
      );
    }

    const finalServicePrice = Number(
      Math.max(0, priceBeforeGiftCard - giftCardDeducted).toFixed(2)
    );
    const earnedPts = Math.round(selectedService.price * POINTS_PER_DOLLAR);

    if (isCoveredByVipPass) {
      const updatedPass = consumeMembershipCutCredit();
      setActiveMembershipPass(updatedPass);
    } else if (giftCardDeducted > 0 && appliedGiftCard) {
      redeemGiftCardBalance(appliedGiftCard.code, giftCardDeducted);
      setAppliedGiftCard(null);
      setGiftCardInputCode('');
    }

    const newApt: Appointment = {
      id: `apt-${Date.now()}`,
      chairId: selectedChair.id,
      barberName: selectedChair.barberName,
      serviceId: selectedService.id,
      serviceName: attachedTryOnBooking
        ? `${selectedService.name} (IA Try-On: ${attachedTryOnBooking.styleName})`
        : isCoveredByVipPass
        ? `${selectedService.name} (Pase Siempre Fresco)`
        : giftCardDeducted > 0
        ? `${selectedService.name} (Gift Card)`
        : selectedService.name,
      servicePrice: finalServicePrice,
      serviceDuration: selectedService.duration,
      date: bookingForm.date,
      time: bookingForm.time,
      clientName: cleanName,
      clientPhone: cleanPhone,
      pointsEarned: earnedPts,
      status: 'pendiente',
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
        description: isCoveredByVipPass
          ? `Reserva con Pase VIP Siempre Fresco ($0 hoy): ${selectedService.name}`
          : `Reserva (${vipTier.name} VIP): ${selectedService.name}`,
        pointsDelta: earnedPts,
        orderCode: `TURNO-${newApt.id.slice(-4)}`,
      },
      ...prev,
    ]);

    const waText = encodeURIComponent(
      `¡Qué lo qué ${cleanName}! Tu turno en ${BRAND_NAME} con ${selectedChair.barberName} (Silla #0${selectedChair.number}) para ${newApt.serviceName} está confirmado para el ${bookingForm.date} a las ${bookingForm.time}${
        isCoveredByVipPass
          ? ' (Cubierto por tu Pase VIP · $0 a pagar hoy)'
          : giftCardDeducted > 0
          ? ` (Gift Card -$${giftCardDeducted} USD · Total $${finalServicePrice} USD)`
          : ''
      }. ¡Te esperamos!`
    );

    setQuickPayTargetChairId(selectedChair.id);

    setRewardConfirmationModal({
      type: 'reserva',
      code: `TURNO-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: cleanName,
      summaryTitle: `${newApt.serviceName} · Silla #0${selectedChair.number} (${selectedChair.nickname})`,
      totalPaid: finalServicePrice,
      vipDiscountSaved: vipDiscountAmount + giftCardDeducted,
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
    const normalizedPhone =
      cleanPhone.length === 10 && /^(809|829|849)/.test(cleanPhone)
        ? `1${cleanPhone}`
        : cleanPhone;
    const message = `¡Qué lo qué ${apt.clientName}! Te escribimos de ${BRAND_NAME} para recordarte que tu turno con ${apt.barberName} (${apt.serviceName}) es el ${apt.date} a las ${apt.time}. ¡La silla te espera!`;
    return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
  };

  const handleCreateClientRecord = (newClient: ClientTechnicalHairSpec) => {
    setClientsDirectory((prev) => [newClient, ...prev]);
  };

  const handleUpdateClientRecord = (updatedClient: ClientTechnicalHairSpec) => {
    setClientsDirectory((prev) =>
      prev.map((c) => (c.id === updatedClient.id ? updatedClient : c))
    );
    if (authenticatedClientId === updatedClient.id) {
      setLoyaltyPoints(updatedClient.pointsBalance);
    }
  };

  const handleDeleteClientRecord = (clientId: string) => {
    setClientsDirectory((prev) => prev.filter((c) => c.id !== clientId));
    if (authenticatedClientId === clientId) {
      setAuthenticatedClientId(null);
    }
  };

  const handleAdjustLoyaltyPoints = (
    pointsDelta: number,
    description: string,
    orderCode: string
  ) => {
    setLoyaltyPoints((prev) => Math.max(0, prev + pointsDelta));
    if (authenticatedClientId) {
      setClientsDirectory((prev) =>
        prev.map((c) =>
          c.id === authenticatedClientId
            ? { ...c, pointsBalance: Math.max(0, c.pointsBalance + pointsDelta) }
            : c
        )
      );
    }
    setLoyaltyHistory((prev) => [
      {
        id: `lh-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        description,
        pointsDelta,
        orderCode,
      },
      ...prev,
    ]);
  };

  const handleUpdateAppointmentStatus = (
    appointmentId: string,
    nextStatus: AppointmentExecutionStatus
  ) => {
    const targetApt = appointments.find((a) => a.id === appointmentId);
    if (
      targetApt &&
      targetApt.status !== 'completada' &&
      nextStatus === 'completada'
    ) {
      const isCombo =
        targetApt.serviceName.toLowerCase().includes('barba') ||
        targetApt.serviceName.toLowerCase().includes('combo') ||
        targetApt.servicePrice >= 40;
      const autoPts = isCombo ? 150 : 100;
      handleAdjustLoyaltyPoints(
        autoPts,
        `Corte Completado (${targetApt.serviceName}) · Cliente: ${targetApt.clientName}`,
        `DONE-${targetApt.id.slice(-4)}`
      );

      // Acreditar también en la Base Central de Clientes y sumar a su Historial Cronológico
      const aptNormPhone = normalizePhoneDigits(targetApt.clientPhone);
      setClientsDirectory((prev) =>
        prev.map((client) => {
          const matchesPhone =
            aptNormPhone.length >= 8 &&
            phonesMatch(client.normalizedPhone, aptNormPhone);
          const matchesName =
            client.clientName.trim().toLowerCase() ===
            targetApt.clientName.trim().toLowerCase();
          if (!matchesPhone && !matchesName) return client;
          return {
            ...client,
            pointsBalance: client.pointsBalance + autoPts,
            haircutHistory: [
              {
                id: `hc-done-${Date.now()}`,
                date: targetApt.date,
                serviceName: targetApt.serviceName,
                barberName: targetApt.barberName,
                priceUsd: targetApt.servicePrice,
                tryOnPhotoUrl: targetApt.tryOnImageUrl,
                notes: 'Corte completado en silla',
              },
              ...(client.haircutHistory || []),
            ],
          };
        })
      );
    }

    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === appointmentId ? { ...apt, status: nextStatus } : apt
      )
    );
  };

  // =========================================================================
  // QUICK SCAN QR (CÁMARA EN BARBERO Y ADMIN: ABRIR FICHA O CHECK-IN)
  // =========================================================================
  const openQuickScanner = (
    preferredAction: QuickScanActionMode = 'open_profile'
  ) => {
    setQuickScanDefaultAction(preferredAction);
    setQuickScanOpen(true);
  };

  const focusClientProfileInActivePanel = (client: ClientTechnicalHairSpec) => {
    setSelectedClientIdForFocus(client.id);
    setSelectedClientForHairSpec(client.clientName);
    setSelectedClientFocusNonce((n) => n + 1);

    if (activeView === 'admin') {
      setAdminSubTab('clientes_crud');
      setTimeout(() => {
        const el = document.getElementById('admin-clients-crud');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else if (activeView === 'barbero') {
      setTimeout(() => {
        const el = document.getElementById('barber-client-hair-spec');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  };

  const executeQuickScanCheckIn = (client: ClientTechnicalHairSpec) => {
    // Buscar si el cliente tiene una cita pendiente registrada
    const pendingApt = appointments.find(
      (apt) =>
        (apt.status || 'pendiente') === 'pendiente' &&
        (apt.clientName.trim().toLowerCase() ===
          client.clientName.trim().toLowerCase() ||
          phonesMatch(apt.clientPhone, client.normalizedPhone))
    );

    const targetChair =
      (pendingApt && chairs.find((c) => c.id === pendingApt.chairId)) ||
      (activeView === 'barbero'
        ? activeBarberChair
        : chairs.find((c) => c.id === client.preferredBarberChairId) ||
          chairs[0]);

    const fallbackService = services[0] || {
      id: 'srv-1',
      name: 'Corte Clásico & Skin Fade',
      price: 30,
      duration: 45,
    };

    const result = checkInClientToWalkInQueue({
      client,
      chairId: targetChair.id,
      barberName: targetChair.barberName,
      serviceId: pendingApt ? pendingApt.serviceId : fallbackService.id,
      serviceName: pendingApt
        ? `${pendingApt.serviceName} (Cita ${pendingApt.time})`
        : fallbackService.name,
      serviceDurationMinutes: pendingApt
        ? pendingApt.serviceDuration
        : fallbackService.duration,
      servicePriceUsd: pendingApt
        ? pendingApt.servicePrice
        : fallbackService.price,
    });

    const summaryTitle =
      result.status === 'already_in_queue'
        ? `CLIENTE YA EN FILA (${result.entry.ticketCode})`
        : pendingApt
        ? `CHECK-IN DE CITA CONFIRMADO (${result.entry.ticketCode})`
        : `CHECK-IN WALK-IN CONFIRMADO (${result.entry.ticketCode})`;

    const summaryDetail =
      result.status === 'already_in_queue'
        ? `${client.clientName} ya tenía turno activo (${result.entry.ticketCode}) con ${result.entry.barberName}.`
        : pendingApt
        ? `Llegada registrada para cita de las ${pendingApt.time} con ${targetChair.barberName} (Silla #0${targetChair.number}). Ticket ${result.entry.ticketCode} visible en Fila y Pantalla TV.`
        : `${client.clientName} ingresado automáticamente a la Fila Walk-In con ${targetChair.barberName} (Silla #0${targetChair.number}). Ticket ${result.entry.ticketCode} activo en Pantalla TV.`;

    return { summaryTitle, summaryDetail };
  };

  const handleQuickScanMatched = (payload: QuickScanCompletedPayload) => {
    const { client, action } = payload;

    if (action === 'quick_checkin') {
      const checkInOutcome = executeQuickScanCheckIn(client);
      setQuickScanBanner({
        clientId: client.id,
        clientName: client.clientName,
        title: checkInOutcome.summaryTitle,
        detail: checkInOutcome.summaryDetail,
        action: 'quick_checkin',
      });
      return checkInOutcome;
    }

    focusClientProfileInActivePanel(client);
    const openOutcome = {
      summaryTitle: 'PERFIL VIP CARGADO AUTOMÁTICAMENTE',
      summaryDetail: `Se abrió la Ficha Técnica y billetera de ${client.clientName} (${client.pointsBalance} pts · ${client.vipCode}) en el panel ${
        activeView === 'admin' ? 'Admin' : 'Barbero'
      }.`,
    };
    setQuickScanBanner({
      clientId: client.id,
      clientName: client.clientName,
      title: openOutcome.summaryTitle,
      detail: openOutcome.summaryDetail,
      action: 'open_profile',
    });
    return openOutcome;
  };

  // =========================================================================
  // CRUD DE CATÁLOGO DE SERVICIOS (VISTA C: ADMIN)
  // =========================================================================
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
            ? {
                ...s,
                name: cleanName,
                price: numPrice,
                duration: numDuration,
                description: cleanDesc,
              }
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
    setServiceSaveTrigger((prev) => prev + 1);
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

  // =========================================================================
  // CARRITO Y TIENDA GROOMING
  // =========================================================================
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
  const vipAutoDiscount = Number(
    (cartSubtotal * vipTier.discountRate).toFixed(2)
  );
  const subtotalAfterVip = Math.max(0, cartSubtotal - vipAutoDiscount);

  const canRedeem500 = loyaltyPoints >= 500 && subtotalAfterVip >= 15;
  const discountFromPoints = redeemPointsApplied && canRedeem500 ? 5 : 0;
  const pointsUsed = redeemPointsApplied && canRedeem500 ? 500 : 0;
  const discountedSubtotal = Math.max(0, subtotalAfterVip - discountFromPoints);

  const freeShippingUnlocked =
    vipTier.freeShippingAlways || discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee =
    discountedSubtotal === 0 ? 0 : freeShippingUnlocked ? 0 : SHIPPING_COST;
  const paSalesTaxUsd = Number(
    (discountedSubtotal * PA_SALES_TAX_RATE).toFixed(2)
  );
  const cartFinalTotal = Number(
    (discountedSubtotal + paSalesTaxUsd + shippingFee).toFixed(2)
  );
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
        .map((i) =>
          i.productId === productId
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleStoreCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      shippingData.name.trim().length < 2 ||
      shippingData.address.trim().length < 5
    ) {
      setShippingError('Completa tu nombre y dirección de entrega.');
      return;
    }
    setShippingError('');

    const orderCode = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const newBalance = loyaltyPoints - pointsUsed + pointsToEarnInCart;
    const newTier = calculateVipTier(newBalance);
    const itemsSummary = detailedCart
      .map((i) => `${i.quantity}x ${i.name}`)
      .join(' + ');

    // Sincronización automática con el libro contable fiscal de Scranton, PA (PA Sales Tax 6.0%)
    try {
      const todayIso = new Date().toISOString().slice(0, 10);
      const month = new Date().getMonth();
      const quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4' =
        month < 3 ? 'Q1' : month < 6 ? 'Q2' : month < 9 ? 'Q3' : 'Q4';
      const existingRaw = localStorage.getItem(STORAGE_KEYS_1099.SCRANTON_LEDGER);
      const existingEntries: ScrantonLedgerEntry[] = existingRaw
        ? JSON.parse(existingRaw)
        : [];
      const newLedgerEntry: ScrantonLedgerEntry = {
        id: `led-store-${Date.now()}`,
        date: todayIso,
        quarter,
        type: 'product_sale',
        description: `Tienda Grooming (${orderCode}) · ${itemsSummary}`,
        amountUsd: discountedSubtotal,
        salesTaxCollectedUsd: paSalesTaxUsd,
      };
      localStorage.setItem(
        STORAGE_KEYS_1099.SCRANTON_LEDGER,
        JSON.stringify([newLedgerEntry, ...existingEntries])
      );
      window.dispatchEvent(new Event('rd-scranton-ledger-updated'));
    } catch {}

    setLoyaltyPoints(newBalance);
    setLoyaltyHistory((prev) => [
      {
        id: `lh-${Date.now()}`,
        date: '2026-11-30',
        description: `Compra Tienda (${vipTier.name} VIP · PA Sales Tax 6%)${
          pointsUsed ? ' · Canje 500 pts' : ''
        }`,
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
      summaryTitle: `${itemsSummary} · PA Sales Tax 6%: $${paSalesTaxUsd.toFixed(2)}`,
      totalPaid: cartFinalTotal,
      vipDiscountSaved: vipAutoDiscount,
      vipTierName: vipTier.name,
      pointsEarned: pointsToEarnInCart,
      pointsRedeemed: pointsUsed,
      newTotalBalance: newBalance,
      newTierName: newTier.name,
    });
  };

  // Variables derivadas para Vista A (Cliente) y Vista B (Barbero)
  const selectedChairObj =
    chairs.find((c) => c.id === bookingForm.chairId) || chairs[0];
  const selectedServiceObj =
    services.find((s) => s.id === bookingForm.serviceId) || services[0];
  const serviceVipDiscount = Number(
    (selectedServiceObj.price * vipTier.discountRate).toFixed(2)
  );
  const serviceFinalPrice = Number(
    (selectedServiceObj.price - serviceVipDiscount).toFixed(2)
  );
  const isSelectedChairWatched = watchedChairIds.includes(selectedChairObj.id);

  // En Vista B (Módulo de Barberos), determinamos cuál es la silla activa del barbero autenticado
  const activeBarberChairId =
    activeSession?.role === 'barber' && activeSession.assignedChairId
      ? activeSession.assignedChairId
      : adminSelectedBarberChairId;
  const activeBarberChair =
    chairs.find((c) => c.id === activeBarberChairId) || chairs[0];

  // Formulario editable de estación del Barbero sincronizado con el Mapa 2D
  const [barberStationForm, setBarberStationForm] = useState({
    barberName: activeBarberChair.barberName,
    nickname: activeBarberChair.nickname,
    specialty: activeBarberChair.specialty,
    shiftHours: `${workSchedule.openingTime} - ${workSchedule.closingTime}`,
  });
  const [isBarberStationDirty, setIsBarberStationDirty] = useState(false);

  React.useEffect(() => {
    setBarberStationForm({
      barberName: activeBarberChair.barberName,
      nickname: activeBarberChair.nickname,
      specialty: activeBarberChair.specialty,
      shiftHours: `${workSchedule.openingTime} - ${workSchedule.closingTime}`,
    });
    setIsBarberStationDirty(false);
  }, [
    activeBarberChair.id,
    activeBarberChair.barberName,
    activeBarberChair.nickname,
    activeBarberChair.specialty,
    workSchedule.openingTime,
    workSchedule.closingTime,
  ]);

  const handleSaveBarberStationProfile = () => {
    const cleanName = barberStationForm.barberName.trim();
    const cleanSpecialty = barberStationForm.specialty.trim();
    if (!cleanName || !cleanSpecialty) return false;

    const cleanNick =
      barberStationForm.nickname.trim() || cleanName.split(' ')[0];

    setChairs((prev) =>
      prev.map((c) =>
        c.id === activeBarberChair.id
          ? {
              ...c,
              barberName: cleanName,
              nickname: cleanNick,
              specialty: cleanSpecialty,
            }
          : c
      )
    );
    setIsBarberStationDirty(false);
    return true;
  };

  const myAssignedAppointments = useMemo(
    () =>
      appointments
        .filter((apt) => apt.chairId === activeBarberChair.id)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [appointments, activeBarberChair.id]
  );

  // Métricas globales para Vista C (Admin)
  const totalRevenueUsd = useMemo(
    () =>
      appointments
        .filter((a) => a.status !== 'no_asistio')
        .reduce((acc, a) => acc + a.servicePrice, 0),
    [appointments]
  );

  return (
    <BarberShopProvider>
      <AppShell
        brandName="LA BARBERÍA RD"
        activeView={activeView}
        onSelectView={handleSelectViewWithGuard}
        freeChairsCount={chairs.filter((c) => c.status === 'libre').length}
        totalChairsCount={chairs.length}
        loyaltyPoints={activeDisplayPoints}
        vipTierName={vipTier.name}
        cartTotalQty={cartItemsCount}
        watchedChairsCount={watchedChairIds.length}
        pushHistoryCount={pushAlertHistory.length}
        activeSession={activeSession}
        onOpenStaffLoginModal={() => setLoginModalOpen(true)}
        onLogoutStaff={handleLogoutStaff}
        onOpenLoyaltyModal={() => setLoyaltyModalOpen(true)}
        onOpenCartDrawer={() => setCartDrawerOpen(true)}
        onOpenPushHistoryModal={() => setPushHistoryModalOpen(true)}
        onSimulatePushNow={handleSimulateOccupiedToFreePush}
        tvDisplayOpen={globalTvModeOpen}
        onOpenTvDisplay={handleOpenTvDisplayWithGuard}
        onJumpToBookingSection={() =>
          window.scrollTo({ top: 200, behavior: 'smooth' })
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
                  className="pointer-events-auto bg-[#16161A] border-2 border-[#22C55E] rounded-2xl p-5 shadow-2xl space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#22C55E]">
                      <BellRing className="w-4 h-4 shrink-0" />
                      <span>SILLA LIBERADA · {alert.timestamp}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setLivePushAlerts((prev) =>
                          prev.filter((item) => item.id !== alert.id)
                        )
                      }
                      className="min-h-[32px] min-w-[32px] text-xs text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="font-display text-xl font-bold text-[#F4F4F6]">
                    {alert.title}
                  </div>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    {alert.body}
                  </p>

                  <div className="pt-2 border-t border-[#26262E] flex items-center justify-end">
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
                        window.scrollTo({ top: 260, behavior: 'smooth' });
                      }}
                      className="min-h-[42px] px-4 py-2 text-xs font-bold bg-[#22C55E] text-[#0B0B0D] rounded-xl hover:bg-[#16a34a] cursor-pointer"
                    >
                      Seleccionar Silla #0{alert.chairNumber} →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null
        }
      >
        {/* HOST DE DRAWERS DESLIZABLES ACTIVADOS DESDE EL MENÚ SUPERIOR (MI FICHA OTP, FILA VIRTUAL #2 Y BENEFICIOS VIP) */}
        <FloatingLeftDock
          brandName={BRAND_NAME}
          chairs={chairs}
          floorZones={floorZones}
          services={services}
          isStaffAuthenticated={
            activeSession?.role === 'admin' ||
            activeSession?.role === 'barber'
          }
          staffRole={activeSession?.role}
          assignedChairId={activeSession?.assignedChairId}
          onAwardLoyaltyPoints={(pts, desc, clientName) =>
            handleAdjustLoyaltyPoints(
              pts,
              `${desc} · ${clientName}`,
              `WALKIN-${Math.floor(100 + Math.random() * 900)}`
            )
          }
          clients={clientsDirectory}
          authenticatedClientId={authenticatedClientId}
          onAuthenticateClient={(clientId) => {
            setAuthenticatedClientId(clientId);
            const found = clientsDirectory.find((c) => c.id === clientId);
            if (found) setLoyaltyPoints(found.pointsBalance);
          }}
          onLogoutClient={() => setAuthenticatedClientId(null)}
          onRegisterNewClient={handleCreateClientRecord}
          onUpdateClient={handleUpdateClientRecord}
          appointments={appointments}
          lastTryOnBooking={attachedTryOnBooking}
          focusTriggerNonce={selectedClientFocusNonce}
          onNavigateToStore={() => setActiveView('tienda')}
        />

        {/* =====================================================================
            VISTA A.1: PÚBLICO & CLIENTES — INICIO & RESERVA RÁPIDA (UNIFICADA Y LIMPIA)
           ===================================================================== */}
        {activeView === 'cliente' && (
          <div className="space-y-10">
            {/* Hero Aspiracional Limpio (Sin botones redundantes y con Pasos 1, 2 y 3 apilados verticalmente) */}
            <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 md:p-10 shadow-2xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B]">
                    <Scissors className="w-3.5 h-3.5" />
                    <span>{t.hero.kicker}</span>
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-[#F4F4F6] leading-tight">
                    {t.hero.title}
                  </h1>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed">
                    {t.hero.description}
                  </p>
                </div>

                {/* Indicadores / Pasos 1, 2 y 3 apilados verticalmente (flex-col gap-2.5) en el espacio lateral del Hero */}
                <div className="flex flex-col gap-2.5 w-full lg:w-[390px] xl:w-[420px] shrink-0">
                  <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center gap-3.5">
                    <span className="w-9 h-9 rounded-xl bg-[#D9A05B] text-[#0B0B0D] font-mono-tabular font-bold text-xs flex items-center justify-center shrink-0">
                      01
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#F4F4F6]">
                        {t.hero.step1Title}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">
                        {t.hero.step1Desc}
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center gap-3.5">
                    <span className="w-9 h-9 rounded-xl bg-[#D9A05B] text-[#0B0B0D] font-mono-tabular font-bold text-xs flex items-center justify-center shrink-0">
                      02
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#F4F4F6]">
                        {t.hero.step2Title}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">
                        {t.hero.step2Desc}
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center gap-3.5">
                    <span className="w-9 h-9 rounded-xl bg-[#D9A05B] text-[#0B0B0D] font-mono-tabular font-bold text-xs flex items-center justify-center shrink-0">
                      03
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#F4F4F6]">
                        {t.hero.step3Title}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">
                        {t.hero.step3Desc}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* EXPERIENCIA UNIFICADA: MAPA VISUAL DE ESTACIONES + FORMULARIO ÚNICO EN 3 PASOS */}
            <section
              id="live-2d-floor-map"
              className="scroll-mt-44 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Columna Izquierda (7 Cols): Mapa Visual de Estaciones */}
              <div className="lg:col-span-7 bg-[#14151D] border border-[#26262E] rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#F4F4F6]">
                      {t.mapSection.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                      {t.mapSection.subtitle}
                    </p>
                  </div>

                  {/* Leyenda clara de estados */}
                  <div className="flex flex-wrap items-center gap-3 text-xs bg-[#090A0F] px-4 py-2.5 rounded-2xl border border-[#26262E] shrink-0">
                    <span className="flex items-center gap-1.5 text-[#22c55e] font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e]" />
                      {t.mapSection.statusFree}
                    </span>
                    <span className="flex items-center gap-1.5 text-[#f59e0b] font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                      {t.mapSection.statusInCut}
                    </span>
                    <span className="flex items-center gap-1.5 text-[#ef4444] font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
                      {t.mapSection.statusBreak}
                    </span>
                  </div>
                </div>

                {/* Plano 2D Futurista en "L" con espejos iluminados, recepción, lounge y nodos HUD */}
                <FuturisticFloorPlan
                  chairs={chairs}
                  zones={floorZones}
                  mode="client"
                  selectedChairId={bookingForm.chairId}
                  watchedChairIds={watchedChairIds}
                  pulsingChairStatus={pulsingChairStatus}
                  appointmentsCountByChair={appointmentsCountByChair}
                  onSelectChair={(chairId) => {
                    const clickedChair = chairs.find((c) => c.id === chairId);
                    if (
                      clickedChair &&
                      clickedChair.status === 'fuera' &&
                      !canBookChairOnBreak(chairId)
                    ) {
                      setBookingFeedback({
                        type: 'error',
                        message: `${clickedChair.barberName} está en su hora de descanso y no acepta reservas en este momento.`,
                      });
                      return;
                    }
                    setBookingForm((prev) => ({ ...prev, chairId }));
                    setBookingFeedback(null);
                  }}
                  onToggleWatchChair={(chairId) => toggleWatchChairPush(chairId)}
                  onMoveChair={handleMoveChair}
                  onAddChairFromEditor={handleAddChairFromEditor}
                  onDeleteChairFromEditor={handleDeleteChair}
                  onCycleChairStatus={handleUpdateChairStatus}
                  onResetFloorPlan={handleResetFloorPlan}
                />

                {/* Tarjeta Resumen del Barbero Seleccionado en el Mapa */}
                <div className="p-5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#D9A05B]/15 text-[#D9A05B] font-mono-tabular text-xs font-bold">
                        SILLA #0{selectedChairObj.number} SELECCIONADA
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          getStatusMeta(selectedChairObj.status).textClass
                        }`}
                      >
                        · {getStatusMeta(selectedChairObj.status).label}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                      {selectedChairObj.barberName}
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Especialidad: {selectedChairObj.specialty}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickPayTargetChairId(selectedChairObj.id);
                        setIsQuickPayTipModalOpen(true);
                      }}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <span>{t.quickPayTip.triggerBtn}</span>
                    </button>

                    {selectedChairObj.status === 'ocupado' && (
                      <button
                        type="button"
                        onClick={() => toggleWatchChairPush(selectedChairObj.id)}
                        className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 cursor-pointer transition-colors ${
                          isSelectedChairWatched
                            ? 'bg-[#22c55e] text-[#0B0B0D]'
                            : 'bg-[#16161A] text-[#D9A05B] border border-[#D9A05B]'
                        }`}
                      >
                        {isSelectedChairWatched ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Aviso activado al liberar</span>
                          </>
                        ) : (
                          <>
                            <Bell className="w-4 h-4" />
                            <span>Notificarme cuando quede libre</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Columna Derecha (5 Cols): Único Formulario Unificado de Reserva en 3 Pasos */}
              <div className="lg:col-span-5 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
                <div className="pb-5 border-b border-[#26262E]">
                  <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
                    {t.bookingSection.kicker} · {vipTier.name.toUpperCase()}
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6] mt-1">
                    {t.bookingSection.title}
                  </h2>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    {vipTier.discountRate > 0 ? (
                      <>
                        Tarifa con tu{' '}
                        <strong className="text-[#22c55e]">
                          {Math.round(vipTier.discountRate * 100)}% de descuento VIP
                        </strong>
                        :{' '}
                        <strong className="text-[#D9A05B] font-mono-tabular">
                          ${serviceFinalPrice} USD
                        </strong>{' '}
                        <span className="line-through opacity-70">
                          ${selectedServiceObj.price}
                        </span>
                      </>
                    ) : (
                      <>
                        Acumulas{' '}
                        <strong className="text-[#D9A05B] font-mono-tabular">
                          +{selectedServiceObj.price * POINTS_PER_DOLLAR} Puntos VIP
                        </strong>{' '}
                        al confirmar tu reserva.
                      </>
                    )}
                  </p>
                </div>

                {attachedTryOnBooking && (
                  <div className="p-4 bg-[#0B0B0D] border border-[#22c55e] rounded-2xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={attachedTryOnBooking.imageUrl}
                        alt="Resultado Prueba Virtual adjunto"
                        className="w-14 h-14 rounded-xl object-cover border border-[#D9A05B]"
                      />
                      <div>
                        <div className="text-[11px] font-mono-tabular text-[#22c55e] font-bold">
                          CORTE IA ADJUNTO A TU CITA
                        </div>
                        <div className="text-xs font-semibold text-[#F4F4F6]">
                          Estilo: {attachedTryOnBooking.styleName}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachedTryOnBooking(null)}
                      className="text-xs text-[#A1A1AA] hover:text-[#ef4444] cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                )}

                {/* BADGE DE COBERTURA POR PASE MENSUAL "SIEMPRE FRESCO" ($0 A PAGAR HOY) */}
                {activeMembershipPass &&
                activeMembershipPass.remainingCuts > 0 ? (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#1A160B] via-[#121814] to-[#1A160B] border-2 border-[#D4AF37] shadow-[0_0_25px_rgba(212,175,55,0.2)] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                        {t.memberships.coveredByPassBadge}
                      </span>
                      <span className="text-[11px] font-mono-tabular font-black text-[#D4AF37]">
                        {activeMembershipPass.remainingCuts}/
                        {activeMembershipPass.totalCutsPerMonth} disp.
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300">
                      {t.memberships.coveredByPassDetail}
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#0B0B0D] border border-[#D4AF37]/35">
                    <span className="text-[11px] text-zinc-300 font-semibold">
                      👑 ¿Cortes ilimitados o enviar Gift Card por WhatsApp?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMembershipsModalInitialTab('passes');
                        setIsMembershipsModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#D4AF37] hover:bg-amber-400 text-zinc-950 text-[11px] font-black shrink-0 cursor-pointer"
                    >
                      {t.memberships.triggerBtn}
                    </button>
                  </div>
                )}

                <form
                  onSubmit={handleBookingSubmit}
                  className="space-y-5"
                  noValidate
                >
                  {/* SELECTOR DE MODO: INDIVIDUAL VS RESERVA FAMILIAR / PADRE E HIJO (2+ PERSONAS) */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 gap-2 p-1.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E]">
                      <button
                        type="button"
                        onClick={() => {
                          setIsFamilyBookingMode(false);
                          setBookingFeedback(null);
                        }}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                          !isFamilyBookingMode
                            ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-md'
                            : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                        }`}
                      >
                        <span>{t.familyBooking.modeIndividual}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsFamilyBookingMode(true);
                          setBookingFeedback(null);
                        }}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isFamilyBookingMode
                            ? 'bg-gradient-to-r from-[#D4AF37] to-amber-500 text-zinc-950 shadow-md'
                            : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                        }`}
                      >
                        <span className="truncate">{t.familyBooking.modeFamily}</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                            isFamilyBookingMode
                              ? 'bg-zinc-950 text-[#D4AF37]'
                              : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          {t.familyBooking.familyDiscountTag}
                        </span>
                      </button>
                    </div>
                  </div>

                  {!isFamilyBookingMode ? (
                    <>
                      {/* PASO 1: Elige tu Corte / Servicio */}
                      <div className="space-y-2">
                        <label
                          htmlFor="bookService"
                          className="block text-xs font-bold uppercase tracking-wider text-[#D9A05B]"
                        >
                          Paso 1 · Elige tu Corte o Servicio
                        </label>
                        <select
                          id="bookService"
                          value={bookingForm.serviceId}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              serviceId: e.target.value,
                            })
                          }
                          className="w-full min-h-[48px] px-4 py-3 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        >
                          {services.map((srv) => (
                            <option key={srv.id} value={srv.id}>
                              {srv.name} — ${srv.price} USD ({srv.duration} min)
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                          {selectedServiceObj.description}
                        </p>
                      </div>

                      {/* PASO 2: Elige tu Barbero o Silla en el Mapa */}
                      <div className="space-y-2">
                        <label
                          htmlFor="bookChair"
                          className="block text-xs font-bold uppercase tracking-wider text-[#D9A05B]"
                        >
                          Paso 2 · Barbero o Silla (Sincronizado con el Mapa)
                        </label>
                        <select
                          id="bookChair"
                          value={bookingForm.chairId}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              chairId: e.target.value,
                            })
                          }
                          className="w-full min-h-[48px] px-4 py-3 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        >
                          {bookableChairsForStep2.map((c) => {
                            const isBreakBookable =
                              c.status === 'fuera' && canBookChairOnBreak(c.id);
                            return (
                              <option key={c.id} value={c.id}>
                                Silla #0{c.number} — {c.barberName} [
                                {isBreakBookable
                                  ? t.bookingSection.availableOnBreakTag
                                  : getStatusMeta(c.status).shortLabel}
                                ]
                              </option>
                            );
                          })}
                        </select>
                        {selectedChairObj.status === 'fuera' &&
                          canBookChairOnBreak(selectedChairObj.id) && (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-[11px] font-semibold text-amber-300">
                              <Clock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                              <span>{t.bookingSection.availableOnBreakTag}</span>
                            </div>
                          )}
                      </div>
                    </>
                  ) : (
                    /* MODO COMBO FAMILIAR MULTI-SILLA (2 a 4 personas) */
                    <div className="space-y-4 p-4 rounded-2xl bg-[#0B0B0D] border border-[#D4AF37]/50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black uppercase tracking-wider text-[#D4AF37]">
                          👨‍👦 {t.familyBooking.familyBadge}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">
                          {t.familyBooking.familyDiscountTag}
                        </span>
                      </div>

                      {/* Selector Sillas Simultáneas vs Turnos Consecutivos */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFamilyScheduleType('simultaneous')}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            familyScheduleType === 'simultaneous'
                              ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-white'
                              : 'bg-zinc-900/70 border-zinc-800 text-zinc-400'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#D4AF37]">
                            {t.familyBooking.scheduleModeSimultaneous}
                          </div>
                          <p className="text-[10px] text-zinc-400 mt-0.5 leading-snug">
                            {t.familyBooking.scheduleModeSimultaneousDesc}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFamilyScheduleType('consecutive')}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            familyScheduleType === 'consecutive'
                              ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-white'
                              : 'bg-zinc-900/70 border-zinc-800 text-zinc-400'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#D4AF37]">
                            {t.familyBooking.scheduleModeConsecutive}
                          </div>
                          <p className="text-[10px] text-zinc-400 mt-0.5 leading-snug">
                            {t.familyBooking.scheduleModeConsecutiveDesc}
                          </p>
                        </button>
                      </div>

                      {/* Lista de Integrantes (2 a 4 personas) */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-200">
                            {t.familyBooking.guestsHeading} ({familyGuests.length}/4)
                          </span>
                          {familyGuests.length < 4 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextIdx = familyGuests.length + 1;
                                const nextChair =
                                  bookableChairsForStep2[
                                    (nextIdx - 1) % bookableChairsForStep2.length
                                  ]?.id || 'chair-1';
                                setFamilyGuests((prev) => [
                                  ...prev,
                                  {
                                    id: `guest-${Date.now()}`,
                                    guestName:
                                      nextIdx === 3 ? 'Hermano / Hijo 2' : 'Familiar 4',
                                    roleLabel: t.familyBooking.guestRoleBrother,
                                    serviceId: services[0]?.id || 'srv-1',
                                    chairId: nextChair,
                                  },
                                ]);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/50 text-[#D4AF37] text-[11px] font-bold cursor-pointer"
                            >
                              {t.familyBooking.addGuestBtn}
                            </button>
                          )}
                        </div>

                        {familyBookingPricing.guestBreakdown.map((guest, idx) => (
                          <div
                            key={guest.id}
                            className="p-3 rounded-xl bg-[#14151D] border border-zinc-800 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-[#D4AF37] text-zinc-950 text-[10px] font-black">
                                  #{idx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={guest.guestName}
                                  onChange={(e) =>
                                    setFamilyGuests((prev) =>
                                      prev.map((item) =>
                                        item.id === guest.id
                                          ? { ...item, guestName: e.target.value }
                                          : item
                                      )
                                    )
                                  }
                                  placeholder={t.familyBooking.guestPlaceholder}
                                  className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold text-white focus:outline-none focus:border-[#D4AF37]"
                                />
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-mono-tabular text-emerald-400 font-bold">
                                  {guest.assignedTime} hrs · ${guest.finalPrice}
                                  {guest.discount > 0 && (
                                    <span className="text-[10px] text-amber-300 ml-1">
                                      (-10%)
                                    </span>
                                  )}
                                </span>
                                {familyGuests.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setFamilyGuests((prev) =>
                                        prev.filter((item) => item.id !== guest.id)
                                      )
                                    }
                                    className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                                  >
                                    {t.familyBooking.removeGuestBtn}
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <select
                                value={guest.serviceId}
                                onChange={(e) =>
                                  setFamilyGuests((prev) =>
                                    prev.map((item) =>
                                      item.id === guest.id
                                        ? { ...item, serviceId: e.target.value }
                                        : item
                                    )
                                  )
                                }
                                className="px-2.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                              >
                                {services.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name} (${s.price} · {s.duration}m)
                                  </option>
                                ))}
                              </select>

                              {familyScheduleType === 'simultaneous' || idx === 0 ? (
                                <select
                                  value={guest.chairId}
                                  onChange={(e) =>
                                    setFamilyGuests((prev) =>
                                      prev.map((item) =>
                                        item.id === guest.id
                                          ? { ...item, chairId: e.target.value }
                                          : item
                                      )
                                    )
                                  }
                                  className="px-2.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                                >
                                  {bookableChairsForStep2.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      Silla #0{c.number} · {c.barberName}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <div className="px-2.5 py-2 rounded-lg bg-zinc-900/60 border border-zinc-800 text-[11px] text-zinc-400 flex items-center">
                                  Mismo barbero: Silla #0{guest.chair.number} (
                                  {guest.chair.nickname})
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Resumen de Descuento Familiar */}
                      <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1 text-xs">
                        <div className="flex justify-between text-zinc-400">
                          <span>{t.familyBooking.subtotalLabel}</span>
                          <span className="font-mono-tabular">
                            ${familyBookingPricing.subtotal} USD
                          </span>
                        </div>
                        <div className="flex justify-between text-emerald-400 font-semibold">
                          <span>{t.familyBooking.familyDiscountLabel}</span>
                          <span className="font-mono-tabular">
                            -${familyBookingPricing.familyDiscount} USD
                          </span>
                        </div>
                        <div className="flex justify-between text-sm font-black text-[#D4AF37] pt-1 border-t border-zinc-800">
                          <span>{t.familyBooking.finalTotalLabel}</span>
                          <span className="font-mono-tabular">
                            ${familyBookingPricing.totalAfterFamily} USD
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PASO 3: Fecha, Hora y Tus Datos de Confirmación */}
                  <div className="space-y-4 pt-2 border-t border-[#26262E]">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#D9A05B]">
                      Paso 3 · Fecha, Hora y Confirmación
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="bookDate"
                          className="block text-xs font-medium text-[#F4F4F6] mb-1.5"
                        >
                          Fecha
                        </label>
                        <input
                          id="bookDate"
                          type="date"
                          value={bookingForm.date}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              date: e.target.value,
                            })
                          }
                          className="w-full min-h-[48px] px-3.5 py-2.5 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="bookTime"
                          className="block text-xs font-medium text-[#F4F4F6] mb-1.5"
                        >
                          Hora Disponible
                        </label>
                        <select
                          id="bookTime"
                          value={bookingForm.time}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              time: e.target.value,
                            })
                          }
                          className="w-full min-h-[48px] px-3.5 py-2.5 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        >
                          {availableScheduleHours.map((t) => (
                            <option key={t} value={t}>
                              {t} hrs
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="clientName"
                        className="block text-xs font-medium text-[#F4F4F6] mb-1.5"
                      >
                        Tu Nombre Completo
                      </label>
                      <input
                        id="clientName"
                        type="text"
                        placeholder="Ej. Carlos Gómez"
                        value={bookingForm.clientName}
                        onChange={(e) =>
                          setBookingForm({
                            ...bookingForm,
                            clientName: e.target.value,
                          })
                        }
                        className="w-full min-h-[48px] px-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="clientPhone"
                        className="block text-xs font-medium text-[#F4F4F6] mb-1.5"
                      >
                        Tu WhatsApp (para confirmación)
                      </label>
                      <input
                        id="clientPhone"
                        type="tel"
                        placeholder="Ej. 8095551234"
                        value={bookingForm.clientPhone}
                        onChange={(e) => {
                          setBookingForm({
                            ...bookingForm,
                            clientPhone: e.target.value,
                          });
                          if (bookingFeedback) setBookingFeedback(null);
                        }}
                        onBlur={(e) => {
                          validateExistingClientPhoneAndRedirect(e.target.value);
                        }}
                        className="w-full min-h-[48px] px-4 py-2.5 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                      />
                    </div>

                    {/* VALIDADOR DE CÓDIGOS DE TARJETA DE REGALO DIGITAL (GIFT CARDS WHATSAPP) */}
                    <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#D4AF37]">
                          {t.memberships.redeemSectionHeading}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setMembershipsModalInitialTab('giftcards');
                            setIsMembershipsModalOpen(true);
                          }}
                          className="text-[11px] font-bold text-amber-300 hover:underline cursor-pointer"
                        >
                          Comprar / Enviar Gift Card →
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={giftCardInputCode}
                          onChange={(e) => {
                            setGiftCardInputCode(e.target.value.toUpperCase());
                            setGiftCardError(null);
                          }}
                          placeholder={t.memberships.redeemInputPlaceholder}
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] font-mono-tabular text-xs text-white uppercase focus:outline-none focus:border-[#D4AF37]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const found = findGiftCardByCode(giftCardInputCode);
                            if (found) {
                              setAppliedGiftCard(found);
                              setGiftCardError(null);
                            } else {
                              setAppliedGiftCard(null);
                              setGiftCardError(
                                t.memberships.redeemInvalidError
                              );
                            }
                          }}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-black cursor-pointer shrink-0"
                        >
                          {t.memberships.redeemValidateBtn}
                        </button>
                      </div>

                      {appliedGiftCard && (
                        <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-between gap-2 text-xs text-emerald-300">
                          <span>
                            ✓ <strong>{t.memberships.redeemAppliedBadge}:</strong>{' '}
                            {appliedGiftCard.code} ($
                            {appliedGiftCard.remainingBalance} USD disp.)
                          </span>
                          <button
                            type="button"
                            onClick={() => setAppliedGiftCard(null)}
                            className="text-[11px] text-zinc-300 hover:text-white underline cursor-pointer"
                          >
                            Quitar
                          </button>
                        </div>
                      )}

                      {giftCardError && (
                        <p className="text-[11px] text-red-400">
                          {giftCardError}
                        </p>
                      )}
                    </div>
                  </div>

                  {bookingFeedback && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl text-xs border bg-[#ef4444]/10 border-[#ef4444]/50 text-[#fca5a5]"
                    >
                      {bookingFeedback.message}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="min-h-[54px] w-full py-4 px-6 text-sm font-bold bg-[#D9A05B] text-[#0B0B0D] rounded-2xl hover:bg-[#E5B26F] transition-all cursor-pointer shadow-xl flex items-center justify-center gap-2"
                  >
                    <CalendarCheck className="w-5 h-5" />
                    <span>
                      {isFamilyBookingMode
                        ? `Confirmar Combo Familiar (${familyGuests.length} personas · $${familyBookingPricing.totalAfterFamily} USD)`
                        : activeMembershipPass &&
                          activeMembershipPass.remainingCuts > 0
                        ? `Confirmar con Pase VIP ($0 a pagar hoy · +${Math.round(
                            selectedServiceObj.price * POINTS_PER_DOLLAR
                          )} pts VIP)`
                        : appliedGiftCard
                        ? `Confirmar con Gift Card ($${Math.max(
                            0,
                            serviceFinalPrice - appliedGiftCard.remainingBalance
                          ).toFixed(2)} USD a pagar hoy)`
                        : `Confirmar Reserva ($${serviceFinalPrice} USD · +${Math.round(
                            serviceFinalPrice * POINTS_PER_DOLLAR
                          )} pts VIP)`}
                    </span>
                  </button>
                </form>
              </div>
            </section>
          </div>
        )}

        {/* =====================================================================
            VISTA A.1B: MI FICHA PRIVADA (BLOQUEO OTP WHATSAPP + PERFIL + CANJE + PROPINAS 1099)
           ===================================================================== */}
        {activeView === 'perfil' && (
          <ClientHairProfile
            brandName={BRAND_NAME}
            chairs={chairs}
            clients={clientsDirectory}
            authenticatedClientId={authenticatedClientId}
            onAuthenticateClient={(clientId) => {
              setAuthenticatedClientId(clientId);
              const found = clientsDirectory.find((c) => c.id === clientId);
              if (found) setLoyaltyPoints(found.pointsBalance);
            }}
            onLogoutClient={() => setAuthenticatedClientId(null)}
            onRegisterNewClient={handleCreateClientRecord}
            onUpdateClient={handleUpdateClientRecord}
            appointments={appointments}
            lastTryOnBooking={attachedTryOnBooking}
            focusTriggerNonce={selectedClientFocusNonce}
          />
        )}

        {/* =====================================================================
            VISTA A.2: PRUEBA VIRTUAL DE CORTE DE CABELLO (IA TRY-ON)
           ===================================================================== */}
        {activeView === 'tryon' && (
          <HairTryOnWizard
            brandName={BRAND_NAME}
            availableBarbers={chairs.map((c) => ({
              id: c.id,
              number: c.number,
              barberName: c.barberName,
              specialty: c.specialty,
            }))}
            onBookingConfirmed={handleWizardBookingConfirmed}
          />
        )}

        {/* =====================================================================
            VISTA A.3: CATÁLOGO DE CORTES & TIENDA DE GROOMING CABALLERO LAB
           ===================================================================== */}
        {activeView === 'tienda' && (
          <div className="space-y-12">
            {/* Vitrina de Cortes de Autor */}
            <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#26262E]">
                <div>
                  <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
                    COLECCIÓN DE CORTES &amp; SERVICIOS
                  </span>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F4F6] mt-1">
                    Vitrina de Cortes de Autor
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('tryon')}
                  className="self-start md:self-auto min-h-[46px] px-5 py-2.5 text-xs font-bold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Probar Cortes en Mi Rostro con IA</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {HAIRSTYLES_CATALOG.map((style) => (
                  <article
                    key={style.id}
                    className="bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B]/60 rounded-2xl overflow-hidden flex flex-col justify-between transition-all"
                  >
                    <div className="relative aspect-[3/4] w-full bg-[#0B0B0D] overflow-hidden">
                      <img
                        src={style.imageUrl}
                        alt={style.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                        <span className="px-3 py-1 rounded-lg bg-[#0B0B0D]/85 border border-[#26262E] text-xs font-semibold text-[#F4F4F6]">
                          {style.category}
                        </span>
                        <span className="px-3 py-1 rounded-lg bg-[#0B0B0D]/90 border border-[#D9A05B]/50 text-xs font-mono-tabular font-bold text-[#D9A05B]">
                          ${style.priceUsd} USD
                        </span>
                      </div>
                    </div>

                    <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
                          {style.name}
                        </h2>
                        <p className="text-xs text-[#A1A1AA] mt-1.5 leading-relaxed">
                          {style.commercialDescription}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#26262E] flex items-center justify-between gap-2">
                        <span className="text-xs font-mono-tabular text-[#A1A1AA] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#D9A05B]" />
                          {style.durationMinutes} min
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveView('cliente');
                            window.scrollTo({ top: 240, behavior: 'smooth' });
                          }}
                          className="min-h-[40px] px-4 py-2 text-xs font-bold bg-[#16161A] text-[#D9A05B] border border-[#D9A05B]/50 hover:bg-[#D9A05B] hover:text-[#0B0B0D] rounded-xl cursor-pointer transition-colors"
                        >
                          Reservar este corte →
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Línea de Productos Grooming Caballero Lab */}
            <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
                <div>
                  <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
                    CABALLERO LAB · LÍNEA DE GROOMING ARTESANAL
                  </span>
                  <h2 className="font-display text-3xl font-bold text-[#F4F4F6] mt-1">
                    Productos Oficiales &amp; Beneficios Nivel {vipTier.name}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMembershipsModalInitialTab('passes');
                      setIsMembershipsModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-zinc-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <span>{t.memberships.triggerBtn}</span>
                  </button>
                  <div className="px-4 py-2 rounded-xl bg-[#0B0B0D] border border-[#D9A05B]/40 text-xs font-mono-tabular text-[#D9A05B]">
                    Tu saldo VIP: <strong>{loyaltyPoints} pts</strong> (
                    {Math.round(vipTier.discountRate * 100)}% desc. activo)
                  </div>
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
                      className="bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-6 flex flex-col justify-between gap-5"
                    >
                      <div>
                        <div className="text-xs font-mono-tabular text-[#D9A05B] mb-2">
                          {prod.code} · {prod.presentation}
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#F4F4F6] mb-2">
                          {prod.name}
                        </h3>
                        <p className="text-xs text-[#A1A1AA] leading-relaxed">
                          {prod.description}
                        </p>
                      </div>
                      <div className="pt-4 border-t border-[#26262E] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tabular text-xl font-bold text-[#F4F4F6]">
                            ${discountedPrice} USD
                          </span>
                          <span className="text-xs font-mono-tabular text-[#22c55e]">
                            +{Math.round(discountedPrice * POINTS_PER_DOLLAR)} pts
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => addProductToCart(prod.id)}
                          className="w-full min-h-[46px] py-2.5 text-xs font-bold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] cursor-pointer transition-colors"
                        >
                          Agregar al Carrito
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* =====================================================================
            VISTA B: MÓDULO DE BARBEROS (REQUIERE LOGIN ROL 'barber' O 'admin')
           ===================================================================== */}
        {activeView === 'barbero' &&
          (activeSession?.role === 'barber' || activeSession?.role === 'admin') && (
            <div className="space-y-8">
              {/* Cabecera Operativa de la Estación del Barbero */}
              <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#26262E]">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B]">
                      <UserCheck className="w-4 h-4" />
                      <span>
                        VISTA OPERATIVA DE BARBERO · SILLA #0
                        {activeBarberChair.number}
                      </span>
                    </div>
                    <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F4F6] mt-1">
                      {activeBarberChair.barberName}
                    </h1>
                    <p className="text-xs text-[#A1A1AA] mt-1">
                      Especialidad: {activeBarberChair.specialty}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openQuickScanner('open_profile')}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0B0D] text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Quick Scan QR</span>
                    </button>

                    {/* Si el usuario autenticado es Admin, puede inspeccionar cualquier estación */}
                    {activeSession.role === 'admin' && (
                      <div className="bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-3">
                        <label
                          htmlFor="adminChairSwitch"
                          className="block text-[10px] text-[#A1A1AA] mb-1"
                        >
                          Modo Supervisor Admin · Cambiar estación:
                        </label>
                        <select
                          id="adminChairSwitch"
                          value={adminSelectedBarberChairId}
                          onChange={(e) =>
                            setAdminSelectedBarberChairId(e.target.value)
                          }
                          className="min-h-[38px] px-3 py-1 text-xs font-semibold bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                        >
                          {chairs.map((c) => (
                            <option key={c.id} value={c.id}>
                              Silla #0{c.number} — {c.barberName}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {quickScanBanner && (
                  <div className="p-4 rounded-2xl bg-[#22C55E]/10 border border-[#22C55E]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-mono-tabular font-bold text-[#22C55E] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{quickScanBanner.title}</span>
                      </div>
                      <p className="text-xs text-[#F4F4F6]">
                        {quickScanBanner.detail}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {quickScanBanner.action === 'quick_checkin' && (
                        <button
                          type="button"
                          onClick={() => {
                            const found = clientsDirectory.find(
                              (c) => c.id === quickScanBanner.clientId
                            );
                            if (found) focusClientProfileInActivePanel(found);
                          }}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#D9A05B] text-[#0B0B0D] text-xs font-bold cursor-pointer"
                        >
                          Abrir Ficha
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setQuickScanBanner(null)}
                        aria-label="Cerrar aviso de Quick Scan"
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0B0B0D] border border-[#26262E] text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* 1. CONTROL DE DISPONIBILIDAD EN VIVO (INTERRUPTOR GRANDE Y TÁCTIL) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-mono-tabular uppercase tracking-wider text-[#A1A1AA]">
                      1. Control de Disponibilidad en Vivo (Se refleja al instante en el mapa público)
                    </h2>
                    <span
                      className={`text-xs font-bold ${
                        getStatusMeta(activeBarberChair.status).textClass
                      }`}
                    >
                      Estado actual: {getStatusMeta(activeBarberChair.status).label}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateChairStatus(activeBarberChair.id, 'libre')
                      }
                      className={`min-h-[72px] p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between ${
                        activeBarberChair.status === 'libre'
                          ? 'bg-[#22c55e] text-[#0B0B0D] border-[#22c55e] shadow-[0_0_25px_rgba(34,197,94,0.3)] font-bold'
                          : 'bg-[#0B0B0D] text-[#F4F4F6] border-[#26262E] hover:border-[#22c55e]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold">
                          Disponible (Libre)
                        </div>
                        <div
                          className={`text-xs mt-0.5 ${
                            activeBarberChair.status === 'libre'
                              ? 'text-[#0B0B0D]/80'
                              : 'text-[#A1A1AA]'
                          }`}
                        >
                          Silla abierta y alerta Push enviada
                        </div>
                      </div>
                      <span className="w-4 h-4 rounded-full bg-current shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateChairStatus(activeBarberChair.id, 'ocupado')
                      }
                      className={`min-h-[72px] p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between ${
                        activeBarberChair.status === 'ocupado'
                          ? 'bg-[#f59e0b] text-[#0B0B0D] border-[#f59e0b] shadow-[0_0_25px_rgba(245,158,11,0.3)] font-bold'
                          : 'bg-[#0B0B0D] text-[#F4F4F6] border-[#26262E] hover:border-[#f59e0b]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold">
                          En Corte (Ocupado)
                        </div>
                        <div
                          className={`text-xs mt-0.5 ${
                            activeBarberChair.status === 'ocupado'
                              ? 'text-[#0B0B0D]/80'
                              : 'text-[#A1A1AA]'
                          }`}
                        >
                          Atendiendo cliente en estación
                        </div>
                      </div>
                      <span className="w-4 h-4 rounded-full bg-current shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateChairStatus(activeBarberChair.id, 'fuera')
                      }
                      className={`min-h-[72px] p-5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between ${
                        activeBarberChair.status === 'fuera'
                          ? 'bg-[#ef4444] text-[#F4F4F6] border-[#ef4444] shadow-[0_0_25px_rgba(239,68,68,0.3)] font-bold'
                          : 'bg-[#0B0B0D] text-[#F4F4F6] border-[#26262E] hover:border-[#ef4444]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold">
                          Descanso / Fuera de Turno
                        </div>
                        <div
                          className={`text-xs mt-0.5 ${
                            activeBarberChair.status === 'fuera'
                              ? 'text-[#F4F4F6]/85'
                              : 'text-[#A1A1AA]'
                          }`}
                        >
                          Pausa temporal de estación
                        </div>
                      </div>
                      <span className="w-4 h-4 rounded-full bg-current shrink-0" />
                    </button>
                  </div>

                  {/* Botón Táctil Directo de Difusión WhatsApp cuando el Barbero Libera su Silla */}
                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#090A0F] border border-[#22C55E]/35">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#F4F4F6] flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-[#22C55E] shrink-0" />
                        <span>Difusión Rápida de Silla Libre (Scranton, PA)</span>
                      </div>
                      <p className="text-[11px] text-[#A1A1AA]">
                        Marca la Silla #0{activeBarberChair.number} como Libre y envía aviso instantáneo por WhatsApp a tus clientes frecuentes o lista de difusión.
                      </p>
                    </div>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `💈 ¡Silla #0${activeBarberChair.number} LIBRE ahora en ${BRAND_NAME} (Scranton, PA)! Soy ${activeBarberChair.barberName}. Ven directo sin espera o reserva tu turno en línea.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (activeBarberChair.status !== 'libre') {
                          handleUpdateChairStatus(activeBarberChair.id, 'libre');
                        }
                      }}
                      className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#090A0F] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 transition-colors shadow-[0_0_20px_rgba(34,197,94,0.28)]"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span>Avisar silla libre por WhatsApp</span>
                    </a>
                  </div>

                  {/* Mapa Arquitectónico 2D en Vivo de Estaciones */}
                  <div className="pt-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#A1A1AA]">
                        Plano Arquitectónico 2D en Vivo (Pulsa tu silla para rotar estado)
                      </span>
                      <span className="text-[11px] font-mono-tabular text-[#D9A05B]">
                        Tu estación: Silla #0{activeBarberChair.number}
                      </span>
                    </div>

                    <FuturisticFloorPlan
                      chairs={chairs}
                      zones={floorZones}
                      mode="barber"
                      compact={true}
                      activeBarberChairId={activeBarberChair.id}
                      pulsingChairStatus={pulsingChairStatus}
                      appointmentsCountByChair={appointmentsCountByChair}
                      onCycleChairStatus={(chairId, nextStatus) => {
                        if (
                          chairId === activeBarberChair.id ||
                          activeSession.role === 'admin'
                        ) {
                          handleUpdateChairStatus(chairId, nextStatus);
                        }
                      }}
                    />
                  </div>

                  {/* 1.B EDICIÓN DE DATOS DE ESTACIÓN Y ESPECIALIDAD (SINCRONIZADO CON MAPA 2D) */}
                  <div className="pt-4 mt-4 border-t border-[#26262E] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#D9A05B] font-bold">
                          PERFIL DE ESTACIÓN · SINCRONIZACIÓN DIRECTA CON MAPA 2D
                        </span>
                        <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                          Editar Nombre, Especialidad y Horario de Silla #0
                          {activeBarberChair.number}
                        </h3>
                      </div>
                      <SaveButton
                        label={t.saveSystem.saveChanges}
                        isDirty={isBarberStationDirty}
                        toastMessage={t.saveSystem.toastBarberSaved}
                        onSave={handleSaveBarberStationProfile}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                          Nombre del Barbero
                        </label>
                        <input
                          type="text"
                          value={barberStationForm.barberName}
                          onChange={(e) => {
                            setBarberStationForm((prev) => ({
                              ...prev,
                              barberName: e.target.value,
                            }));
                            setIsBarberStationDirty(true);
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                          Apodo en Mapa 2D
                        </label>
                        <input
                          type="text"
                          value={barberStationForm.nickname}
                          onChange={(e) => {
                            setBarberStationForm((prev) => ({
                              ...prev,
                              nickname: e.target.value,
                            }));
                            setIsBarberStationDirty(true);
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                          Especialidad Técnica
                        </label>
                        <input
                          type="text"
                          value={barberStationForm.specialty}
                          onChange={(e) => {
                            setBarberStationForm((prev) => ({
                              ...prev,
                              specialty: e.target.value,
                            }));
                            setIsBarberStationDirty(true);
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                          Horario de Estación
                        </label>
                        <input
                          type="text"
                          value={barberStationForm.shiftHours}
                          onChange={(e) => {
                            setBarberStationForm((prev) => ({
                              ...prev,
                              shiftHours: e.target.value,
                            }));
                            setIsBarberStationDirty(true);
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. MI CALENDARIO Y ASIGNACIONES DEL DÍA + 3. ACCIONES DE TURNO */}
              <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
                  <div>
                    <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
                      2. AGENDA PERSONAL FILTRADA · SILLA #0{activeBarberChair.number}
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6] mt-1">
                      Mis Citas y Asignaciones ({myAssignedAppointments.length})
                    </h2>
                  </div>
                </div>

                {myAssignedAppointments.length === 0 ? (
                  <div className="p-10 rounded-2xl bg-[#0B0B0D] border border-[#26262E] text-center space-y-2">
                    <div className="text-sm font-semibold text-[#F4F4F6]">
                      No tienes citas pendientes asignadas a la Silla #0
                      {activeBarberChair.number}
                    </div>
                    <p className="text-xs text-[#A1A1AA]">
                      Las reservas que los clientes agenden contigo aparecerán aquí en tiempo real.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {myAssignedAppointments.map((apt) => {
                      const execStatus = apt.status || 'pendiente';
                      return (
                        <article
                          key={apt.id}
                          className={`p-6 rounded-2xl bg-[#0B0B0D] border-2 flex flex-col justify-between gap-5 ${
                            execStatus === 'completada'
                              ? 'border-[#22c55e]/60'
                              : execStatus === 'no_asistio'
                              ? 'border-[#ef4444]/50 opacity-75'
                              : 'border-[#26262E]'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#26262E]">
                              <span className="text-xs font-mono-tabular font-bold text-[#D9A05B]">
                                {apt.date} · {apt.time} hrs
                              </span>
                              <span
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase ${
                                  execStatus === 'completada'
                                    ? 'bg-[#22c55e]/15 text-[#22c55e]'
                                    : execStatus === 'no_asistio'
                                    ? 'bg-[#ef4444]/15 text-[#ef4444]'
                                    : 'bg-[#D9A05B]/15 text-[#D9A05B]'
                                }`}
                              >
                                {execStatus === 'completada'
                                  ? 'Completada'
                                  : execStatus === 'no_asistio'
                                  ? 'No asistió'
                                  : 'Pendiente'}
                              </span>
                            </div>

                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <h3 className="font-display text-2xl font-bold text-[#F4F4F6]">
                                  {apt.clientName}
                                </h3>
                                <p className="text-xs text-[#D9A05B] font-semibold mt-0.5">
                                  {apt.serviceName}
                                </p>
                                <p className="text-xs font-mono-tabular text-[#A1A1AA] mt-1">
                                  ${apt.servicePrice} USD · {apt.serviceDuration} min
                                </p>
                              </div>

                              {apt.tryOnImageUrl && (
                                <div className="text-center shrink-0">
                                  <img
                                    src={apt.tryOnImageUrl}
                                    alt="Referencia IA del cliente"
                                    className="w-16 h-20 rounded-xl object-cover border-2 border-[#D9A05B]"
                                  />
                                  <span className="block text-[10px] font-mono-tabular text-[#D9A05B] mt-1">
                                    Corte IA
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* 3. ACCIONES DE TURNO */}
                          <div className="pt-4 border-t border-[#26262E] space-y-2.5">
                            <div className="grid grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateAppointmentStatus(
                                    apt.id,
                                    'completada'
                                  )
                                }
                                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                                  execStatus === 'completada'
                                    ? 'bg-[#22c55e] text-[#0B0B0D]'
                                    : 'bg-[#16161A] text-[#22c55e] border border-[#22c55e]/50 hover:bg-[#22c55e] hover:text-[#0B0B0D]'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Completada</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateAppointmentStatus(
                                    apt.id,
                                    'no_asistio'
                                  )
                                }
                                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                                  execStatus === 'no_asistio'
                                    ? 'bg-[#ef4444] text-[#F4F4F6]'
                                    : 'bg-[#16161A] text-[#ef4444] border border-[#ef4444]/50 hover:bg-[#ef4444] hover:text-[#F4F4F6]'
                                }`}
                              >
                                <XCircle className="w-4 h-4" />
                                <span>No asistió</span>
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedClientForHairSpec(apt.clientName);
                                  const el = document.getElementById(
                                    'barber-client-hair-spec'
                                  );
                                  if (el) {
                                    el.scrollIntoView({ behavior: 'smooth' });
                                  }
                                }}
                                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16161A] border border-[#D9A05B]/50 hover:bg-[#D9A05B] hover:text-[#0B0B0D] text-[#D9A05B] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <FileText className="w-4 h-4" />
                                <span>📋 Ver Ficha Técnica Capilar</span>
                              </button>

                              <a
                                href={buildAppointmentWhatsAppUrl(apt)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <MessageSquare className="w-4 h-4" />
                                <span>Recordatorio WhatsApp</span>
                              </a>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 3. FILA WALK-IN EN VIVO PARA EL BARBERO */}
              <WalkInQueueModule
                brandName={BRAND_NAME}
                chairs={chairs}
                floorZones={floorZones}
                services={services}
                isStaffAuthenticated={true}
                staffRole={activeSession.role}
                assignedChairId={activeBarberChair.id}
                onAwardLoyaltyPoints={(pts, desc, clientName) =>
                  handleAdjustLoyaltyPoints(
                    pts,
                    `${desc} · ${clientName}`,
                    `WALKIN-${Math.floor(100 + Math.random() * 900)}`
                  )
                }
                onInspectClientHairSpec={(clientName) => {
                  setSelectedClientForHairSpec(clientName);
                  const el = document.getElementById('barber-client-hair-spec');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              />

              {/* 4. PORTAL DE PAGOS DE RENTA DE SILLA 1099 (CONECTADO AL REPORTE FISCAL SCRANTON) */}
              <BoothRentTracker
                chairId={activeBarberChair.id}
                chairNumber={activeBarberChair.number}
                barberName={activeBarberChair.barberName}
                isAdminInspecting={activeSession.role === 'admin'}
              />

              {/* 5. OPERACIÓN EN SILLA: REGISTRAR NUEVO CLIENTE + ACTUALIZAR FICHA TÉCNICA / SUMAR PUNTOS */}
              <div id="barber-client-hair-spec">
                <ClientsCrudModule
                  mode="barber"
                  chairs={chairs}
                  clients={clientsDirectory}
                  onCreateClient={handleCreateClientRecord}
                  onUpdateClient={handleUpdateClientRecord}
                  activeBarberChairId={activeBarberChair.id}
                  activeBarberName={activeBarberChair.barberName}
                  selectedClientNameFocus={selectedClientForHairSpec}
                  selectedClientIdFocus={selectedClientIdForFocus}
                  selectedClientFocusNonce={selectedClientFocusNonce}
                  onOpenQuickScan={() => openQuickScanner('open_profile')}
                />
              </div>
            </div>
          )}

        {/* =====================================================================
            VISTA C: MÓDULO ADMIN & CONFIGURACIÓN GENERAL (REQUIERE LOGIN ROL 'admin')
           ===================================================================== */}
        {activeView === 'admin' && activeSession?.role === 'admin' && (
          <div className="space-y-8">
            {/* Cabecera del Panel Admin + Sub-navegación de los 4 Módulos */}
            <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#26262E]">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      PANEL DE CONTROL INTEGRAL · SESIÓN: {activeSession.username}
                    </span>
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F4F4F6] mt-1">
                    Administración &amp; Configuración General
                  </h1>
                </div>

                {/* Acciones Rápidas + Manual Interactivo + Resumen Ejecutivo */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setMembershipsModalInitialTab('admin');
                      setIsMembershipsModalOpen(true);
                    }}
                    className="min-h-[48px] bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#D4AF37] border border-[#D4AF37]/50 rounded-xl px-3.5 py-2 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
                  >
                    <span>{t.memberships.triggerBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsWatchPartyAdminOpen(true)}
                    className="min-h-[48px] bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 rounded-xl px-3.5 py-2 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
                  >
                    <span>{t.watchParty.triggerBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAdminManualOpen(true)}
                    className="min-h-[48px] bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/40 rounded-xl px-3.5 py-2 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
                  >
                    <span>{t.adminManual.triggerButton}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openQuickScanner('quick_checkin')}
                    className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0B0D] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg shrink-0"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Quick Scan QR</span>
                  </button>

                  <div className="grid grid-cols-3 gap-3 shrink-0">
                    <div className="px-4 py-2.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E]">
                      <div className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                        USUARIOS RBAC
                      </div>
                      <div className="font-mono-tabular text-lg font-bold text-[#F4F4F6]">
                        {staffUsers.length}
                      </div>
                    </div>
                    <div className="px-4 py-2.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E]">
                      <div className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                        RESERVAS
                      </div>
                      <div className="font-mono-tabular text-lg font-bold text-[#D9A05B]">
                        {appointments.length}
                      </div>
                    </div>
                    <div className="px-4 py-2.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E]">
                      <div className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                        INGRESOS
                      </div>
                      <div className="font-mono-tabular text-lg font-bold text-[#22c55e]">
                        ${totalRevenueUsd}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {quickScanBanner && (
                <div className="p-4 rounded-2xl bg-[#22C55E]/10 border border-[#22C55E]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-mono-tabular font-bold text-[#22C55E] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{quickScanBanner.title}</span>
                    </div>
                    <p className="text-xs text-[#F4F4F6]">
                      {quickScanBanner.detail}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {quickScanBanner.action === 'quick_checkin' && (
                      <button
                        type="button"
                        onClick={() => {
                          const found = clientsDirectory.find(
                            (c) => c.id === quickScanBanner.clientId
                          );
                          if (found) focusClientProfileInActivePanel(found);
                        }}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#D9A05B] text-[#0B0B0D] text-xs font-bold cursor-pointer"
                      >
                        Abrir Perfil
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setQuickScanBanner(null)}
                      aria-label="Cerrar aviso de Quick Scan"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-[#0B0B0D] border border-[#26262E] text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Pestañas de los 7 Sub-módulos de Admin */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAdminSubTab('clientes_crud')}
                  className={`min-h-[54px] p-4 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    adminSubTab === 'clientes_crud'
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] font-bold shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <UserPlus className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">
                      👥 Clientes CRUD
                    </div>
                    <div className="text-[10px] opacity-80">
                      Base OTP, puntos y fichas ({clientsDirectory.length})
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminSubTab('usuarios')}
                  className={`min-h-[54px] p-4 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    adminSubTab === 'usuarios'
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] font-bold shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Users className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">
                      Usuarios RBAC
                    </div>
                    <div className="text-[10px] opacity-80">
                      Accesos de Admin y Barberos
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminSubTab('mapa')}
                  className={`min-h-[54px] p-4 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    adminSubTab === 'mapa'
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] font-bold shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <MapPin className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">
                      Config. Mapa
                    </div>
                    <div className="text-[10px] opacity-80">
                      Editor Drag &amp; Drop de sillas
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminSubTab('catalogo_horarios')}
                  className={`min-h-[54px] p-4 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    adminSubTab === 'catalogo_horarios'
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] font-bold shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Scissors className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">
                      Catálogo &amp; Horario
                    </div>
                    <div className="text-[10px] opacity-80">
                      Servicios, precios y apertura
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminSubTab('agenda_global')}
                  className={`min-h-[54px] p-4 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    adminSubTab === 'agenda_global'
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] font-bold shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <TrendingUp className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">
                      Agenda Global
                    </div>
                    <div className="text-[10px] opacity-80">
                      Semana completa y métricas
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminSubTab('fiscal_scranton')}
                  className={`min-h-[54px] p-4 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    adminSubTab === 'fiscal_scranton'
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] font-bold shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <FileText className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">
                      Fiscal Scranton 1099
                    </div>
                    <div className="text-[10px] opacity-80">
                      Impuestos PA y Contrato PDF
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminSubTab('pantalla_tv')}
                  className={`min-h-[54px] p-4 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    adminSubTab === 'pantalla_tv'
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] font-bold shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <Tv className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">
                      Calibración TV
                    </div>
                    <div className="text-[10px] opacity-80">
                      40&quot;–75&quot;, Drag &amp; Drop e Histórico
                    </div>
                  </div>
                </button>
              </div>
            </section>

            {/* =================================================================
                SUB-MÓDULO 0: CLIENTES CRUD CENTRALIZADO (CONECTADO A LOGIN OTP WHATSAPP)
               ================================================================= */}
            {adminSubTab === 'clientes_crud' && (
              <div id="admin-clients-crud">
                <ClientsCrudModule
                  mode="admin"
                  chairs={chairs}
                  clients={clientsDirectory}
                  onCreateClient={handleCreateClientRecord}
                  onUpdateClient={handleUpdateClientRecord}
                  onDeleteClient={handleDeleteClientRecord}
                  selectedClientIdFocus={selectedClientIdForFocus}
                  selectedClientFocusNonce={selectedClientFocusNonce}
                  onOpenQuickScan={() => openQuickScanner('open_profile')}
                />
              </div>
            )}

            {/* =================================================================
                SUB-MÓDULO 1: GESTIÓN DE USUARIOS Y ROLES (CRUD COMPLETO RBAC)
               ================================================================= */}
            {adminSubTab === 'usuarios' && (
              <section
                id="admin-section-usuarios"
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
              >
                {/* Formulario Crear / Editar Usuario */}
                <div className="lg:col-span-5 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-[#26262E]">
                    <div className="flex items-center gap-2.5">
                      <UserPlus className="w-5 h-5 text-[#D9A05B]" />
                      <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
                        {editingUserId ? 'Editar Usuario' : 'Crear Nuevo Usuario'}
                      </h2>
                    </div>
                    {editingUserId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUserId(null);
                          setUserForm({
                            fullName: '',
                            username: '',
                            password: '',
                            role: 'barber',
                            assignedChairId: chairs[0]?.id || 'chair-1',
                            allowBookingOnBreak: false,
                            zelleHandle: '',
                            cashAppTag: '',
                            venmoHandle: '',
                          });
                        }}
                        className="text-xs text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
                      >
                        Cancelar edición
                      </button>
                    )}
                  </div>

                  {userCrudFeedback && (
                    <div
                      role="alert"
                      className={`p-3.5 rounded-xl text-xs border ${
                        userCrudFeedback.type === 'success'
                          ? 'bg-[#22c55e]/10 border-[#22c55e]/40 text-[#22c55e]'
                          : 'bg-[#ef4444]/10 border-[#ef4444]/40 text-[#fca5a5]'
                      }`}
                    >
                      {userCrudFeedback.message}
                    </div>
                  )}

                  <form onSubmit={handleUserFormSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                        Nombre Completo
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Starlin Almonte"
                        value={userForm.fullName}
                        onChange={(e) =>
                          setUserForm({ ...userForm, fullName: e.target.value })
                        }
                        className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                        Nombre de Usuario (username)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. starlin_barber"
                        value={userForm.username}
                        onChange={(e) =>
                          setUserForm({ ...userForm, username: e.target.value })
                        }
                        className="w-full min-h-[46px] px-4 py-2.5 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                        Contraseña
                      </label>
                      <input
                        type="password"
                        required={!editingUserId}
                        placeholder="••••••••"
                        value={userForm.password}
                        onChange={(e) =>
                          setUserForm({ ...userForm, password: e.target.value })
                        }
                        className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                          Rol del Sistema
                        </label>
                        <select
                          value={userForm.role}
                          onChange={(e) =>
                            setUserForm({
                              ...userForm,
                              role: e.target.value as UserRole,
                            })
                          }
                          className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        >
                          <option value="barber">Barbero</option>
                          <option value="admin">Administrador</option>
                          <option value="tv_display">
                            Pantalla TV (tv_display)
                          </option>
                        </select>
                      </div>

                      {userForm.role === 'barber' && (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                              Silla Asignada
                            </label>
                            <select
                              value={userForm.assignedChairId}
                              onChange={(e) => {
                                const nextChair = e.target.value;
                                const handles =
                                  loadBarberPaymentProfiles()[nextChair] ||
                                  DEFAULT_BARBER_PAY_HANDLES[nextChair] ||
                                  DEFAULT_BARBER_PAY_HANDLES['chair-1'];
                                setUserForm({
                                  ...userForm,
                                  assignedChairId: nextChair,
                                  zelleHandle: handles.zelleHandle,
                                  cashAppTag: handles.cashAppTag,
                                  venmoHandle: handles.venmoHandle,
                                });
                              }}
                              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                            >
                              {chairs.map((c) => (
                                <option key={c.id} value={c.id}>
                                  Silla #0{c.number} ({c.nickname})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-center justify-between gap-3">
                            <div>
                              <div className="text-xs font-bold text-[#F4F4F6]">
                                {t.bookingSection.allowBookingOnBreakLabel}
                              </div>
                              <div className="text-[11px] text-[#A1A1AA] mt-0.5">
                                Si está activo, su silla seguirá disponible en el Paso 2 de Agenda tu Turno aunque esté en Descanso.
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={userForm.allowBookingOnBreak}
                              onClick={() =>
                                setUserForm((prev) => ({
                                  ...prev,
                                  allowBookingOnBreak: !prev.allowBookingOnBreak,
                                }))
                              }
                              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                                userForm.allowBookingOnBreak
                                  ? 'bg-[#D9A05B]'
                                  : 'bg-zinc-700'
                              }`}
                            >
                              <span
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#0B0B0D] shadow ring-0 transition duration-200 ease-in-out ${
                                  userForm.allowBookingOnBreak
                                    ? 'translate-x-5'
                                    : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Cuentas de Pago Directo & Propina del Barbero (Zelle, CashApp, Venmo) */}
                          <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#D4AF37]/40 space-y-3">
                            <div className="text-xs font-bold text-[#D4AF37]">
                              💸 {t.quickPayTip.adminHandlesHeading}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] text-zinc-400 mb-1">
                                  {t.quickPayTip.zelleLabel}
                                </label>
                                <input
                                  type="text"
                                  value={userForm.zelleHandle}
                                  onChange={(e) =>
                                    setUserForm({
                                      ...userForm,
                                      zelleHandle: e.target.value,
                                    })
                                  }
                                  placeholder="570-555-0191"
                                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-zinc-400 mb-1">
                                  {t.quickPayTip.cashAppLabel}
                                </label>
                                <input
                                  type="text"
                                  value={userForm.cashAppTag}
                                  onChange={(e) =>
                                    setUserForm({
                                      ...userForm,
                                      cashAppTag: e.target.value,
                                    })
                                  }
                                  placeholder="$Cashtag"
                                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-emerald-300 focus:outline-none focus:border-[#D4AF37]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-zinc-400 mb-1">
                                  {t.quickPayTip.venmoLabel}
                                </label>
                                <input
                                  type="text"
                                  value={userForm.venmoHandle}
                                  onChange={(e) =>
                                    setUserForm({
                                      ...userForm,
                                      venmoHandle: e.target.value,
                                    })
                                  }
                                  placeholder="@usuario"
                                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-sky-300 focus:outline-none focus:border-[#D4AF37]"
                                />
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <SaveButton
                      type="submit"
                      fullWidth
                      label={
                        editingUserId
                          ? 'Guardar Cambios de Usuario'
                          : '+ Registrar Usuario en Sistema'
                      }
                      toastMessage={t.quickPayTip.handlesSavedToast}
                    />
                  </form>
                </div>

                {/* Tabla Interactiva de Usuarios Registrados */}
                <div className="lg:col-span-7 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-[#26262E]">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
                        Directorio de Usuarios ({staffUsers.length})
                      </h2>
                      <p className="text-xs text-[#A1A1AA] mt-0.5">
                        El usuario administrador principal cuenta con protección contra eliminación y desactivación.
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#26262E] text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
                          <th className="py-3 px-3">Usuario / Nombre</th>
                          <th className="py-3 px-3">Contraseña</th>
                          <th className="py-3 px-3">Rol &amp; Silla</th>
                          <th className="py-3 px-3">Estado</th>
                          <th className="py-3 px-3 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#26262E] text-xs">
                        {staffUsers.map((u) => {
                          const isMaster =
                            u.username.toLowerCase() ===
                            MASTER_ADMIN_USERNAME.toLowerCase();
                          const isRevealed = revealedPasswordIds.includes(u.id);
                          const assignedChair = chairs.find(
                            (c) => c.id === u.assignedChairId
                          );

                          return (
                            <tr
                              key={u.id}
                              className="hover:bg-[#0B0B0D]/60 transition-colors"
                            >
                              <td className="py-3.5 px-3">
                                <div className="font-bold text-[#F4F4F6]">
                                  {u.fullName}
                                </div>
                                <div className="font-mono-tabular text-[11px] text-[#D9A05B]">
                                  @{u.username}
                                </div>
                              </td>

                              <td className="py-3.5 px-3 font-mono-tabular">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[#A1A1AA]">
                                    {isRevealed ? u.password : '••••••'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedPasswordIds((prev) =>
                                        prev.includes(u.id)
                                          ? prev.filter((id) => id !== u.id)
                                          : [...prev, u.id]
                                      )
                                    }
                                    className="text-[#A1A1AA] hover:text-[#D9A05B] cursor-pointer"
                                    title="Mostrar/ocultar contraseña"
                                  >
                                    {isRevealed ? (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Eye className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </td>

                              <td className="py-3.5 px-3">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-mono-tabular uppercase font-bold ${
                                    u.role === 'admin'
                                      ? 'bg-[#D9A05B]/20 text-[#D9A05B] border border-[#D9A05B]/40'
                                      : u.role === 'tv_display'
                                      ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                                      : 'bg-[#26262E] text-[#F4F4F6]'
                                  }`}
                                >
                                  {u.role === 'admin'
                                    ? 'Administrador'
                                    : u.role === 'tv_display'
                                    ? 'Pantalla TV'
                                    : 'Barbero'}
                                </span>
                                {u.role === 'barber' && assignedChair && (
                                  <div className="text-[11px] text-[#A1A1AA] mt-1">
                                    Silla #0{assignedChair.number}
                                  </div>
                                )}
                                {u.role === 'barber' && (
                                  <div className="mt-2 pt-2 border-t border-[#26262E]/70 flex items-center gap-2">
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={Boolean(u.allowBookingOnBreak)}
                                      onClick={() =>
                                        handleToggleUserAllowBookingOnBreak(u)
                                      }
                                      title={t.bookingSection.allowBookingOnBreakLabel}
                                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                                        u.allowBookingOnBreak
                                          ? 'bg-[#D9A05B]'
                                          : 'bg-zinc-700'
                                      }`}
                                    >
                                      <span
                                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-[#0B0B0D] shadow ring-0 transition duration-200 ease-in-out ${
                                          u.allowBookingOnBreak
                                            ? 'translate-x-4'
                                            : 'translate-x-0'
                                        }`}
                                      />
                                    </button>
                                    <span className="text-[10px] text-zinc-300 leading-tight">
                                      {t.bookingSection.allowBookingOnBreakLabel}
                                    </span>
                                  </div>
                                )}
                                {u.role === 'tv_display' && (
                                  <div className="text-[11px] text-[#22C55E]/90 mt-1">
                                    Modo Sala de Espera (Solo TV)
                                  </div>
                                )}
                              </td>

                              <td className="py-3.5 px-3">
                                <button
                                  type="button"
                                  disabled={isMaster}
                                  onClick={() => handleToggleUserActive(u)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed ${
                                    u.active
                                      ? 'bg-[#22c55e]/15 text-[#22c55e]'
                                      : 'bg-[#ef4444]/15 text-[#ef4444]'
                                  }`}
                                >
                                  {u.active ? 'Activo' : 'Inactivo'}
                                </button>
                              </td>

                              <td className="py-3.5 px-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditUser(u)}
                                    className="p-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
                                    title="Editar usuario"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isMaster}
                                    onClick={() => handleDeleteUser(u)}
                                    className="p-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] hover:border-[#ef4444] text-[#A1A1AA] hover:text-[#ef4444] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                    title={
                                      isMaster
                                        ? 'Protegido: no se puede eliminar'
                                        : 'Eliminar usuario'
                                    }
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}

            {/* =================================================================
                SUB-MÓDULO 2: CONFIGURACIÓN DEL MAPA ARQUITECTÓNICO 2D (DRAG & DROP + GUÍAS LÁSER)
               ================================================================= */}
            {adminSubTab === 'mapa' && (
              <section
                id="admin-section-mapa"
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
              >
                <div className="lg:col-span-8 bg-[#14151D] border border-[#26262E] rounded-3xl p-5 sm:p-8 shadow-2xl space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#26262E]">
                    <div>
                      <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
                        EDITOR ARQUITECTÓNICO 2D · DRAG &amp; DROP + GUÍAS LÁSER (±2%)
                      </span>
                      <h2 className="font-display text-2xl font-bold text-[#F4F4F6] mt-1">
                        Distribución de Sillas &amp; Zonas en Plano &ldquo;L&rdquo;
                      </h2>
                      <p className="text-xs text-[#A1A1AA]">
                        Arrastra cualquier silla o etiqueta de zona para alinearla con precisión. Se sincroniza al instante con Cliente, Barbero y Modo TV.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetFloorPlan}
                      className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-[#090A0F] text-[#A1A1AA] hover:text-[#F4F4F6] border border-[#26262E] hover:border-[#D9A05B] rounded-xl flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#D9A05B]" />
                      <span>Restaurar Plano &ldquo;L&rdquo;</span>
                    </button>
                  </div>

                  <FuturisticFloorPlan
                    chairs={chairs}
                    zones={floorZones}
                    mode="admin"
                    pulsingChairStatus={pulsingChairStatus}
                    appointmentsCountByChair={appointmentsCountByChair}
                    onMoveChair={handleMoveChair}
                    onMoveZone={handleMoveFloorZone}
                    onDeleteZone={handleDeleteFloorZone}
                    onAddChairFromEditor={handleAddChairFromEditor}
                    onDeleteChairFromEditor={handleDeleteChair}
                    onCycleChairStatus={handleUpdateChairStatus}
                    onResetFloorPlan={handleResetFloorPlan}
                  />

                  {/* Lista compacta de estaciones con opción de eliminar */}
                  <div className="pt-2 space-y-2.5">
                    <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#A1A1AA]">
                      Estaciones Activas en el Plano ({chairs.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {chairs.map((chair) => {
                        const meta = getStatusMeta(chair.status);
                        return (
                          <div
                            key={chair.id}
                            className="p-3 rounded-xl bg-[#090A0F] border border-[#26262E] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#F4F4F6] truncate">
                                Silla #0{chair.number} · {chair.barberName}
                              </div>
                              <div className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                                Posición ({chair.x}%, {chair.y}%) ·{' '}
                                <span className={meta.textClass}>
                                  {meta.shortLabel}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={chairs.length <= 1}
                              onClick={() => handleDeleteChair(chair.id)}
                              title="Eliminar estación del plano"
                              className="min-h-[36px] min-w-[36px] rounded-lg bg-[#14151D] border border-[#26262E] text-[#A1A1AA] hover:text-[#EF4444] hover:border-[#EF4444]/50 disabled:opacity-35 flex items-center justify-center cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-6">
                  {/* Añadir nueva silla */}
                  <div className="bg-[#14151D] border border-[#26262E] rounded-3xl p-6 shadow-2xl space-y-5">
                    <h3 className="font-display text-xl font-bold text-[#F4F4F6] pb-3 border-b border-[#26262E]">
                      Añadir Nueva Estación
                    </h3>
                    <form onSubmit={handleAddChair} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                          Nombre del Barbero / Estación
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. Brayan Almonte"
                          value={newBarberName}
                          onChange={(e) => setNewBarberName(e.target.value)}
                          className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#090A0F] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                          Especialidad Técnica
                        </label>
                        <input
                          type="text"
                          required
                          value={newBarberSpecialty}
                          onChange={(e) =>
                            setNewBarberSpecialty(e.target.value)
                          }
                          className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#090A0F] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full min-h-[48px] py-3 px-4 text-xs font-bold bg-[#D9A05B] text-[#090A0F] rounded-xl hover:bg-[#E5B26F] cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Añadir Silla al Plano</span>
                      </button>
                    </form>
                  </div>

                  {/* Añadir etiquetas de zonas personalizables */}
                  <div className="bg-[#14151D] border border-[#26262E] rounded-3xl p-6 shadow-2xl space-y-4">
                    <div className="pb-3 border-b border-[#26262E]">
                      <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                        Zonas Personalizadas
                      </h3>
                      <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                        Crea etiquetas movibles (Zona VIP, Lavacabezas, Barra de Café) y arrástralas sobre el plano.
                      </p>
                    </div>
                    <form onSubmit={handleAddFloorZone} className="space-y-3">
                      <input
                        type="text"
                        required
                        placeholder="Ej. Barra de Café · Zona VIP"
                        value={newZoneLabel}
                        onChange={(e) => setNewZoneLabel(e.target.value)}
                        className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-[#090A0F] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'gold', label: 'Dorado' },
                            { id: 'emerald', label: 'Verde' },
                            { id: 'slate', label: 'Acero' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setNewZoneAccent(opt.id)}
                            className={`min-h-[40px] rounded-xl text-xs font-semibold border cursor-pointer ${
                              newZoneAccent === opt.id
                                ? 'bg-[#D9A05B]/15 border-[#D9A05B] text-[#D9A05B]'
                                : 'bg-[#090A0F] border-[#26262E] text-[#A1A1AA]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="submit"
                        className="w-full min-h-[46px] py-2.5 px-4 text-xs font-bold bg-[#090A0F] hover:bg-[#1C1D27] text-[#D9A05B] border border-[#D9A05B]/50 rounded-xl cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Añadir Etiqueta de Zona</span>
                      </button>
                    </form>
                  </div>
                </div>
              </section>
            )}

            {/* =================================================================
                SUB-MÓDULO 3: GESTIÓN DE CATÁLOGO Y HORARIOS SEMANALES
               ================================================================= */}
            {adminSubTab === 'catalogo_horarios' && (
              <div id="admin-section-catalogo" className="space-y-8">
                {/* Configuración de Días Laborables y Horarios de Apertura/Cierre */}
                <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#26262E]">
                    <div>
                      <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-semibold">
                        JORNADA OPERATIVA SEMANAL
                      </span>
                      <h2 className="font-display text-2xl font-bold text-[#F4F4F6] mt-1">
                        Días Laborables y Horarios de Apertura / Cierre
                      </h2>
                    </div>

                    <SaveButton
                      label={t.saveSystem.saveSchedule}
                      toastMessage={t.saveSystem.toastScheduleSaved}
                      onSave={() => {
                        try {
                          localStorage.setItem(
                            SCHEDULE_CONFIG_STORAGE_KEY,
                            JSON.stringify(workSchedule)
                          );
                        } catch {}
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-6 space-y-2">
                      <span className="block text-xs font-semibold text-[#F4F4F6]">
                        Días Abiertos al Público
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {WEEK_DAYS.map((d) => {
                          const isOpen = workSchedule.openDays.includes(d.code);
                          return (
                            <button
                              key={d.code}
                              type="button"
                              onClick={() =>
                                setWorkSchedule((prev) => ({
                                  ...prev,
                                  openDays: isOpen
                                    ? prev.openDays.filter((c) => c !== d.code)
                                    : [...prev.openDays, d.code],
                                }))
                              }
                              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                                isOpen
                                  ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B]'
                                  : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                              }`}
                            >
                              {d.code}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                          Hora Apertura
                        </label>
                        <input
                          type="time"
                          value={workSchedule.openingTime}
                          onChange={(e) =>
                            setWorkSchedule({
                              ...workSchedule,
                              openingTime: e.target.value,
                            })
                          }
                          className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                          Hora Cierre
                        </label>
                        <input
                          type="time"
                          value={workSchedule.closingTime}
                          onChange={(e) =>
                            setWorkSchedule({
                              ...workSchedule,
                              closingTime: e.target.value,
                            })
                          }
                          className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                          Intervalo de Turnos
                        </label>
                        <select
                          value={workSchedule.slotIntervalMinutes}
                          onChange={(e) =>
                            setWorkSchedule({
                              ...workSchedule,
                              slotIntervalMinutes: Number(e.target.value),
                            })
                          }
                          className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                        >
                          <option value={30}>Cada 30 min</option>
                          <option value={60}>Cada 60 min</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </section>

                {/* CRUD de Servicios y Precios */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-5 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4">
                    <h3 className="font-display text-2xl font-bold text-[#F4F4F6]">
                      {editingServiceId
                        ? 'Editar Servicio'
                        : 'Agregar Servicio al Catálogo'}
                    </h3>
                    <form onSubmit={handleServiceFormSubmit} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                          Nombre del Servicio
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. Skin Fade + Barba"
                          value={serviceForm.name}
                          onChange={(e) =>
                            setServiceForm({ ...serviceForm, name: e.target.value })
                          }
                          className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                            Precio ($ USD)
                          </label>
                          <input
                            type="number"
                            min="1"
                            required
                            value={serviceForm.price}
                            onChange={(e) =>
                              setServiceForm({
                                ...serviceForm,
                                price: e.target.value,
                              })
                            }
                            className="w-full min-h-[46px] px-4 py-2.5 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                            Duración (min)
                          </label>
                          <input
                            type="number"
                            min="5"
                            required
                            value={serviceForm.duration}
                            onChange={(e) =>
                              setServiceForm({
                                ...serviceForm,
                                duration: e.target.value,
                              })
                            }
                            className="w-full min-h-[46px] px-4 py-2.5 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                          Descripción
                        </label>
                        <input
                          type="text"
                          placeholder="Detalle comercial del servicio"
                          value={serviceForm.description}
                          onChange={(e) =>
                            setServiceForm({
                              ...serviceForm,
                              description: e.target.value,
                            })
                          }
                          className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                        />
                      </div>
                      <SaveButton
                        type="submit"
                        fullWidth
                        label={
                          editingServiceId
                            ? t.saveSystem.saveChanges
                            : t.saveSystem.saveService
                        }
                        externalSavedTrigger={serviceSaveTrigger}
                        toastMessage={t.saveSystem.toastServiceSaved}
                      />
                    </form>
                  </div>

                  <div className="lg:col-span-7 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4">
                    <h3 className="font-display text-2xl font-bold text-[#F4F4F6]">
                      Catálogo Activo ({services.length} Servicios)
                    </h3>
                    <div className="space-y-3">
                      {services.map((srv) => (
                        <div
                          key={srv.id}
                          className="p-4 bg-[#0B0B0D] border border-[#26262E] rounded-2xl flex items-center justify-between gap-4"
                        >
                          <div>
                            <div className="text-sm font-bold text-[#F4F4F6]">
                              {srv.name}
                            </div>
                            <div className="text-xs font-mono-tabular text-[#D9A05B] mt-0.5">
                              ${srv.price} USD · {srv.duration} min
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => startEditService(srv)}
                              className="px-3.5 py-2 text-xs font-semibold bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] rounded-xl cursor-pointer"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteService(srv.id)}
                              className="px-3.5 py-2 text-xs font-semibold bg-[#16161A] border border-[#26262E] hover:border-[#ef4444] text-[#ef4444] rounded-xl cursor-pointer"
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

            {/* =================================================================
                SUB-MÓDULO 4: VISTA GLOBAL DE AGENDA & MONETIZACIÓN
               ================================================================= */}
            {adminSubTab === 'agenda_global' && (
              <div id="admin-section-agenda" className="space-y-8">
                {/* Tarjetas de Monetización y Rendimiento */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="p-6 rounded-3xl bg-[#16161A] border border-[#26262E] space-y-1">
                    <div className="text-xs font-mono-tabular text-[#A1A1AA] flex items-center justify-between">
                      <span>INGRESOS POR RESERVAS</span>
                      <DollarSign className="w-4 h-4 text-[#22c55e]" />
                    </div>
                    <div className="font-mono-tabular text-3xl font-bold text-[#22c55e]">
                      ${totalRevenueUsd} USD
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">
                      {appointments.length} turnos registrados en agenda
                    </div>
                  </div>

                  <div className="p-6 rounded-3xl bg-[#16161A] border border-[#26262E] space-y-1">
                    <div className="text-xs font-mono-tabular text-[#A1A1AA] flex items-center justify-between">
                      <span>CONVERSIÓN PRUEBA IA</span>
                      <Sparkles className="w-4 h-4 text-[#D9A05B]" />
                    </div>
                    <div className="font-mono-tabular text-3xl font-bold text-[#D9A05B]">
                      38.4%
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">
                      Clientes que reservan tras usar Try-On
                    </div>
                  </div>

                  <div className="p-6 rounded-3xl bg-[#14151D] border border-[#26262E] space-y-1">
                    <div className="text-xs font-mono-tabular text-[#A1A1AA] flex items-center justify-between">
                      <span>IMPRESIONES PATROCINADAS</span>
                      <TrendingUp className="w-4 h-4 text-[#D9A05B]" />
                    </div>
                    <div className="font-mono-tabular text-3xl font-bold text-[#F4F4F6]">
                      {sponsoredLiveImpressions.toLocaleString('en-US')}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">
                      Medición real en pantalla · Aliados Scranton, PA
                    </div>
                  </div>

                  <div className="p-6 rounded-3xl bg-[#14151D] border border-[#26262E] space-y-1">
                    <div className="text-xs font-mono-tabular text-[#A1A1AA] flex items-center justify-between">
                      <span>RETORNO PUBLICITARIO (ROAS)</span>
                      <Crown className="w-4 h-4 text-[#D9A05B]" />
                    </div>
                    <div className="font-mono-tabular text-3xl font-bold text-[#22c55e]">
                      4.6x
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">
                      Campaña local Scranton / Lackawanna, PA
                    </div>
                  </div>
                </section>

                {/* Matriz Semanal Global por Día y por Barbero */}
                {(() => {
                  const statusRank: Record<AppointmentExecutionStatus, number> = {
                    pendiente: 0,
                    completada: 1,
                    no_asistio: 2,
                  };
                  const statusMeta: Record<
                    AppointmentExecutionStatus,
                    { label: string; badgeClass: string }
                  > = {
                    pendiente: {
                      label: 'Pendiente',
                      badgeClass:
                        'bg-[#D9A05B]/15 text-[#D9A05B] border-[#D9A05B]/40',
                    },
                    completada: {
                      label: 'Completada',
                      badgeClass:
                        'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
                    },
                    no_asistio: {
                      label: 'No asistió',
                      badgeClass:
                        'bg-[#ef4444]/15 text-[#fca5a5] border-[#ef4444]/40',
                    },
                  };

                  const filteredGlobalAppointments = appointments.filter(
                    (a) =>
                      calendarBarberFilter === 'todos' ||
                      a.chairId === calendarBarberFilter
                  );
                  const filteredRevenueUsd = filteredGlobalAppointments
                    .filter((a) => a.status !== 'no_asistio')
                    .reduce((acc, a) => acc + a.servicePrice, 0);
                  const activeFilteredChair = chairs.find(
                    (c) => c.id === calendarBarberFilter
                  );

                  const weeklyRevenueChartData = WEEK_DAYS.map((day) => {
                    const validDayApts = filteredGlobalAppointments.filter(
                      (a) => a.date === day.date && a.status !== 'no_asistio'
                    );
                    const completedRevenueUsd = validDayApts
                      .filter((a) => a.status === 'completada')
                      .reduce((acc, a) => acc + a.servicePrice, 0);
                    const pendingRevenueUsd = validDayApts
                      .filter((a) => (a.status || 'pendiente') === 'pendiente')
                      .reduce((acc, a) => acc + a.servicePrice, 0);

                    return {
                      dayKey: day.date,
                      dayShort: day.dayLabel,
                      dayFull: `${day.dayLabel} (${day.date})`,
                      revenueUsd: completedRevenueUsd + pendingRevenueUsd,
                      completedRevenueUsd,
                      pendingRevenueUsd,
                      appointmentsCount: validDayApts.length,
                    };
                  });

                  const sortDayAppointments = (list: Appointment[]) =>
                    [...list].sort((a, b) => {
                      switch (calendarSortBy) {
                        case 'time_desc':
                          return b.time.localeCompare(a.time);
                        case 'client_asc': {
                          const byName = a.clientName.localeCompare(
                            b.clientName,
                            'es',
                            { sensitivity: 'base' }
                          );
                          return byName !== 0
                            ? byName
                            : a.time.localeCompare(b.time);
                        }
                        case 'client_desc': {
                          const byName = b.clientName.localeCompare(
                            a.clientName,
                            'es',
                            { sensitivity: 'base' }
                          );
                          return byName !== 0
                            ? byName
                            : a.time.localeCompare(b.time);
                        }
                        case 'status': {
                          const rankA = statusRank[a.status || 'pendiente'];
                          const rankB = statusRank[b.status || 'pendiente'];
                          return rankA !== rankB
                            ? rankA - rankB
                            : a.time.localeCompare(b.time);
                        }
                        case 'price_desc':
                          return b.servicePrice !== a.servicePrice
                            ? b.servicePrice - a.servicePrice
                            : a.time.localeCompare(b.time);
                        case 'time_asc':
                        default:
                          return a.time.localeCompare(b.time);
                      }
                    });

                  return (
                    <div className="space-y-8">
                      {/* Gráfico de Barras Recharts: Volumen de Ingresos por Día de la Semana */}
                      <AgendaRevenueBarChart
                        data={weeklyRevenueChartData}
                        activeFilterLabel={
                          activeFilteredChair
                            ? `Silla #0${activeFilteredChair.number} · ${activeFilteredChair.barberName}`
                            : 'Todas las sillas'
                        }
                      />

                      <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6">
                      {/* Cabecera + Dropdowns de Filtro por Silla y Ordenar Por */}
                      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
                        <div className="space-y-1">
                          <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
                            Calendario Semanal Global (24 al 30 de Noviembre)
                          </h2>
                          <p className="text-xs font-mono-tabular text-[#A1A1AA]">
                            {activeFilteredChair
                              ? `Mostrando Silla #0${activeFilteredChair.number} · ${activeFilteredChair.barberName} — ${filteredGlobalAppointments.length} turnos · $${filteredRevenueUsd} USD`
                              : `Vista completa: Todas las sillas — ${filteredGlobalAppointments.length} turnos · $${filteredRevenueUsd} USD`}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full xl:w-auto">
                          {/* Selector Dropdown por Silla de Barbero */}
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="adminAgendaChairFilter"
                              className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5"
                            >
                              <Filter className="w-3.5 h-3.5 text-[#D9A05B]" />
                              <span>Filtrar por Silla</span>
                            </label>
                            <select
                              id="adminAgendaChairFilter"
                              value={calendarBarberFilter}
                              onChange={(e) =>
                                setCalendarBarberFilter(e.target.value)
                              }
                              className="min-h-[48px] px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#0B0B0D] border border-[#26262E] focus:border-[#D9A05B] rounded-xl text-[#F4F4F6] focus:outline-none cursor-pointer"
                            >
                              <option value="todos">
                                Todas las Sillas ({appointments.length})
                              </option>
                              {chairs.map((c) => {
                                const count = appointments.filter(
                                  (a) => a.chairId === c.id
                                ).length;
                                return (
                                  <option key={c.id} value={c.id}>
                                    Silla #0{c.number} · {c.barberName} ({count})
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          {/* Selector Dropdown "Ordenar por" (Sort by) */}
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="adminAgendaSortBy"
                              className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5"
                            >
                              <ArrowUpDown className="w-3.5 h-3.5 text-[#D9A05B]" />
                              <span>Ordenar por</span>
                            </label>
                            <select
                              id="adminAgendaSortBy"
                              value={calendarSortBy}
                              onChange={(e) =>
                                setCalendarSortBy(
                                  e.target.value as
                                    | 'time_asc'
                                    | 'time_desc'
                                    | 'client_asc'
                                    | 'client_desc'
                                    | 'status'
                                    | 'price_desc'
                                )
                              }
                              className="min-h-[48px] px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#0B0B0D] border border-[#26262E] focus:border-[#D9A05B] rounded-xl text-[#F4F4F6] focus:outline-none cursor-pointer"
                            >
                              <option value="time_asc">
                                Hora (Más temprano primero)
                              </option>
                              <option value="time_desc">
                                Hora (Más tarde primero)
                              </option>
                              <option value="client_asc">
                                Nombre de Cliente (A → Z)
                              </option>
                              <option value="client_desc">
                                Nombre de Cliente (Z → A)
                              </option>
                              <option value="status">
                                Estado (Pendiente → Completada → No asistió)
                              </option>
                              <option value="price_desc">
                                Precio del Servicio (Mayor a menor)
                              </option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Botones Rápidos de Cambio por Silla (Complementando el Dropdown) */}
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        <button
                          type="button"
                          onClick={() => setCalendarBarberFilter('todos')}
                          className={`min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                            calendarBarberFilter === 'todos'
                              ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] shadow-md'
                              : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6] hover:border-[#D9A05B]/40'
                          }`}
                        >
                          Ver Todas ({appointments.length})
                        </button>
                        {chairs.map((c) => {
                          const count = appointments.filter(
                            (a) => a.chairId === c.id
                          ).length;
                          const isActive = calendarBarberFilter === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setCalendarBarberFilter(c.id)}
                              className={`min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] shadow-md'
                                  : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6] hover:border-[#D9A05B]/40'
                              }`}
                            >
                              Silla #0{c.number} · {c.nickname} ({count})
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                        {WEEK_DAYS.map((day) => {
                          const dayAppointments = sortDayAppointments(
                            filteredGlobalAppointments.filter(
                              (a) => a.date === day.date
                            )
                          );

                          const dayMinutes = dayAppointments.reduce(
                            (acc, a) => acc + a.serviceDuration,
                            0
                          );

                          return (
                            <div
                              key={day.date}
                              className="bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-3.5 flex flex-col justify-between min-h-[230px]"
                            >
                              <div>
                                <div className="pb-2 mb-3 border-b border-[#26262E]">
                                  <div className="text-xs font-bold text-[#F4F4F6]">
                                    {day.dayLabel}
                                  </div>
                                  <div className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                                    {dayAppointments.length} turnos ·{' '}
                                    {dayMinutes} min
                                  </div>
                                </div>

                                {dayAppointments.length === 0 ? (
                                  <div className="py-8 text-center text-[11px] text-[#A1A1AA]/60">
                                    Sin turnos
                                  </div>
                                ) : (
                                  <div className="space-y-2.5">
                                    {dayAppointments.map((apt) => {
                                      const chairNum =
                                        chairs.find(
                                          (c) => c.id === apt.chairId
                                        )?.number || 1;
                                      const aptStatus =
                                        apt.status || 'pendiente';
                                      const meta = statusMeta[aptStatus];
                                      return (
                                        <div
                                          key={apt.id}
                                          className="p-2.5 bg-[#16161A] border border-[#26262E] rounded-xl text-[11px] space-y-1.5"
                                        >
                                          <div className="flex items-center justify-between font-mono-tabular text-[#D9A05B]">
                                            <strong>{apt.time} h</strong>
                                            <span>Silla #0{chairNum}</span>
                                          </div>
                                          <div className="font-bold text-[#F4F4F6] truncate">
                                            {apt.clientName}
                                          </div>
                                          <div className="text-[#A1A1AA] truncate">
                                            {apt.serviceName}
                                          </div>
                                          <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#26262E]/70">
                                            <span
                                              className={`px-1.5 py-0.5 rounded border text-[9px] font-mono-tabular font-bold uppercase ${meta.badgeClass}`}
                                            >
                                              {meta.label}
                                            </span>
                                            <span className="font-mono-tabular text-[10px] font-bold text-[#F4F4F6]">
                                              ${apt.servicePrice}
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                    </div>
                  );
                })()}

                {/* MONETIZACIÓN POR VISTAS E INTERACCIÓN (ESPACIOS PATROCINADOS LOCALES) */}
                <div id="admin-section-monetizacion">
                  <SponsoredMonetizationAdmin />
                </div>
              </div>
            )}

            {/* =================================================================
                SUB-MÓDULO 5: REPORTES FISCALES SCRANTON, PA (MODELO 1099) & CONTRATO BOOTH RENTAL PDF
               ================================================================= */}
            {adminSubTab === 'fiscal_scranton' && (
              <div id="admin-section-fiscal">
                <ScrantonFiscalModule chairs={chairs} />
              </div>
            )}

            {/* =================================================================
                SUB-MÓDULO 6: CALIBRACIÓN Y DISEÑO DEL MODO PANTALLA TV (40"-75", DRAG & DROP E HISTÓRICO)
               ================================================================= */}
            {adminSubTab === 'pantalla_tv' && (
              <div id="admin-section-tv">
                <TvLayoutCustomizer
                  brandName={BRAND_NAME}
                  chairs={chairs}
                  onLaunchTvPreview={handleOpenTvDisplayWithGuard}
                />
              </div>
            )}

            {/* MANUAL INSTRUCTIVO E INTERACTIVO DEL PANEL DE ADMINISTRACIÓN */}
            <AdminInteractiveManualModal
              isOpen={isAdminManualOpen}
              onClose={() => setIsAdminManualOpen(false)}
              onNavigateToTool={(targetTab, elementId) => {
                setIsAdminManualOpen(false);
                setAdminSubTab(targetTab);
                window.setTimeout(() => {
                  const targetEl = elementId
                    ? document.getElementById(elementId)
                    : null;
                  if (targetEl) {
                    targetEl.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }
                }, 120);
              }}
            />
          </div>
        )}

        {/* PANTALLA TV A PANTALLA COMPLETA (RBAC ESTRICTO: SOLO 'admin' Y 'tv_display') */}
        {(activeSession?.role === 'admin' ||
          activeSession?.role === 'tv_display') && (
          <TvDisplayScreen
            isOpen={globalTvModeOpen}
            brandName={BRAND_NAME}
            chairs={chairs}
            floorZones={floorZones}
            userRole={activeSession.role}
            onClose={() => setGlobalTvModeOpen(false)}
            onLogoutTv={handleLogoutStaff}
          />
        )}

        {/* MODAL DE INICIO DE SESIÓN RBAC PARA EQUIPO (SIN EXPONER CREDENCIALES) */}
        <StaffLoginModal
          isOpen={loginModalOpen}
          onClose={() => setLoginModalOpen(false)}
          onAuthenticate={handleAuthenticateStaff}
        />

        {/* MODAL DE HISTORIAL DE NOTIFICACIONES WEB PUSH */}
        {pushHistoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <div className="w-full max-w-lg bg-[#16161A] border border-[#22c55e] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#26262E]">
                <div>
                  <div className="text-xs font-mono-tabular text-[#22c55e]">
                    ALERTAS DE SILLAS LIBERADAS
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
                    Notificaciones Recientes
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPushHistoryModalOpen(false)}
                  className="w-8 h-8 rounded-lg border border-[#26262E] text-[#A1A1AA] cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto">
                {pushAlertHistory.length === 0 ? (
                  <p className="text-xs text-[#A1A1AA] py-6 text-center">
                    No hay alertas registradas en esta sesión.
                  </p>
                ) : (
                  pushAlertHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 bg-[#0B0B0D] border border-[#26262E] rounded-xl space-y-1 text-xs"
                    >
                      <div className="flex justify-between font-mono-tabular text-[#22c55e]">
                        <strong>{item.title}</strong>
                        <span>{item.timestamp}</span>
                      </div>
                      <p className="text-[#A1A1AA]">{item.body}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPushHistoryModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold bg-[#D9A05B] text-[#0B0B0D] rounded-xl cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CARRITO DE COMPRAS DRAWER */}
        {cartDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div
              onClick={() => setCartDrawerOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              aria-hidden="true"
            />
            <aside className="relative z-10 w-full max-w-md bg-[#16161A] border-l border-[#26262E] h-full flex flex-col justify-between">
              <div className="p-6 border-b border-[#26262E] flex items-center justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
                    Carrito VIP ({cartItemsCount})
                  </h2>
                  <div className="text-xs font-mono-tabular text-[#D9A05B]">
                    Estatus: Nivel {vipTier.name.toUpperCase()} ({loyaltyPoints}{' '}
                    pts)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-9 h-9 rounded-xl border border-[#26262E] text-[#A1A1AA] cursor-pointer"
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
                        className="p-4 bg-[#0B0B0D] border border-[#26262E] rounded-2xl space-y-2"
                      >
                        <div className="flex justify-between">
                          <div className="font-display text-lg font-bold text-[#F4F4F6]">
                            {item.name}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) =>
                                prev.filter((i) => i.productId !== item.id)
                              )
                            }
                            className="text-xs text-[#A1A1AA] cursor-pointer"
                          >
                            Quitar
                          </button>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#26262E]">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => changeCartQty(item.id, -1)}
                              className="w-7 h-7 rounded-lg bg-[#16161A] border border-[#26262E] cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-6 text-center font-mono-tabular text-xs">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => changeCartQty(item.id, 1)}
                              className="w-7 h-7 rounded-lg bg-[#16161A] border border-[#26262E] cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          <span className="font-mono-tabular text-sm font-bold text-[#D9A05B]">
                            ${item.lineTotal.toFixed(2)} USD
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <form
                    id="storeCheckoutForm"
                    onSubmit={handleStoreCheckout}
                    className="space-y-4"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Nombre Completo"
                      value={shippingData.name}
                      onChange={(e) =>
                        setShippingData({
                          ...shippingData,
                          name: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Dirección de Entrega"
                      value={shippingData.address}
                      onChange={(e) =>
                        setShippingData({
                          ...shippingData,
                          address: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                    />
                    {shippingError && (
                      <p className="text-xs text-[#ef4444]">{shippingError}</p>
                    )}
                  </form>
                )}
              </div>

              {detailedCart.length > 0 && (
                <div className="p-6 bg-[#090A0F] border-t border-[#26262E] space-y-2.5 text-xs">
                  <div className="flex justify-between text-[#A1A1AA]">
                    <span>Subtotal Productos</span>
                    <span className="font-mono-tabular text-[#F4F4F6]">
                      ${cartSubtotal.toFixed(2)}
                    </span>
                  </div>
                  {vipAutoDiscount > 0 && (
                    <div className="flex justify-between text-[#22C55E]">
                      <span>Descuento VIP ({vipTier.name})</span>
                      <span className="font-mono-tabular">
                        -${vipAutoDiscount.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {discountFromPoints > 0 && (
                    <div className="flex justify-between text-[#D9A05B]">
                      <span>Canje 500 pts VIP</span>
                      <span className="font-mono-tabular">
                        -${discountFromPoints.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#A1A1AA]">
                    <span>PA Sales Tax (6.0% · Lackawanna)</span>
                    <span className="font-mono-tabular text-[#F4F4F6]">
                      ${paSalesTaxUsd.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#A1A1AA] pb-2 border-b border-[#26262E]">
                    <span>Envío Local Scranton</span>
                    <span className="font-mono-tabular text-[#F4F4F6]">
                      {shippingFee === 0 ? 'GRATIS' : `$${shippingFee.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#F4F4F6] pt-1">
                    <span>Total Final</span>
                    <span className="font-mono-tabular text-[#D9A05B]">
                      ${cartFinalTotal.toFixed(2)} USD
                    </span>
                  </div>
                  {checkoutStep === 'cart' ? (
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('shipping')}
                      className="w-full min-h-[48px] py-3.5 px-5 text-xs font-bold bg-[#D9A05B] text-[#090A0F] rounded-xl cursor-pointer"
                    >
                      Continuar al Envío (+{pointsToEarnInCart} pts) →
                    </button>
                  ) : (
                    <button
                      type="submit"
                      form="storeCheckoutForm"
                      className="w-full min-h-[48px] py-3.5 px-5 text-xs font-bold bg-[#D9A05B] text-[#090A0F] rounded-xl cursor-pointer"
                    >
                      Confirmar Compra (+{pointsToEarnInCart} pts)
                    </button>
                  )}
                </div>
              )}
            </aside>
          </div>
        )}

        {/* MODAL DE CONFIRMACIÓN DE RESERVA O COMPRA */}
        {rewardConfirmationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <div className="w-full max-w-lg bg-[#16161A] border-2 border-[#D9A05B] rounded-3xl p-7 space-y-5 shadow-2xl">
              <div className="flex items-start justify-between border-b border-[#26262E] pb-4">
                <div>
                  <div className="text-xs font-mono-tabular text-[#22c55e] font-bold">
                    {rewardConfirmationModal.type.toUpperCase()} CONFIRMADA · #
                    {rewardConfirmationModal.code}
                  </div>
                  <h2 className="font-display text-3xl font-bold text-[#F4F4F6] mt-1">
                    ¡Reserva lista, {rewardConfirmationModal.customerName}!
                  </h2>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    {rewardConfirmationModal.summaryTitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRewardConfirmationModal(null)}
                  className="w-8 h-8 rounded-lg border border-[#26262E] text-[#A1A1AA] cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="p-5 bg-[#0B0B0D] border border-[#D9A05B]/60 rounded-2xl space-y-2">
                <div className="font-mono-tabular text-3xl font-bold text-[#22c55e]">
                  +{rewardConfirmationModal.pointsEarned} Puntos VIP
                </div>
                <div className="text-xs font-mono-tabular text-[#D9A05B]">
                  Nuevo Saldo: {rewardConfirmationModal.newTotalBalance} pts
                  (Nivel {rewardConfirmationModal.newTierName})
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRewardConfirmationModal(null);
                    setIsQuickPayTipModalOpen(true);
                  }}
                  className="min-h-[44px] px-4 py-2.5 text-xs font-bold bg-[#0B0B0D] border border-[#D9A05B] text-[#D9A05B] hover:bg-[#D9A05B] hover:text-[#0B0B0D] rounded-xl cursor-pointer transition-colors"
                >
                  {t.quickPayTip.triggerBtn}
                </button>
                {rewardConfirmationModal.whatsappUrl && (
                  <a
                    href={rewardConfirmationModal.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 py-2.5 text-xs font-bold bg-[#22c55e] text-[#0B0B0D] rounded-xl flex items-center"
                  >
                    Abrir Confirmación en WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setRewardConfirmationModal(null)}
                  className="min-h-[44px] px-5 py-2.5 text-xs font-bold bg-[#D9A05B] text-[#0B0B0D] rounded-xl cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DE PERFIL VIP */}
        {loyaltyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <div className="w-full max-w-lg bg-[#16161A] border border-[#D9A05B] rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#26262E]">
                <div>
                  <div className="text-xs font-mono-tabular text-[#D9A05B]">
                    NIVEL {vipTier.name.toUpperCase()} VIP
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
                    Saldo Total: {loyaltyPoints} Puntos Patrón
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setLoyaltyModalOpen(false)}
                  className="w-8 h-8 rounded-lg border border-[#26262E] text-[#A1A1AA] cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <ul className="text-xs text-[#A1A1AA] space-y-2">
                {vipTier.perks.map((p, i) => (
                  <li key={i}>· {p}</li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLoyaltyModalOpen(false);
                    setMembershipsModalInitialTab('passes');
                    setIsMembershipsModalOpen(true);
                  }}
                  className="min-h-[44px] px-4 py-2 text-xs font-black bg-gradient-to-r from-[#D4AF37] to-amber-500 text-zinc-950 rounded-xl cursor-pointer"
                >
                  {t.memberships.triggerBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setLoyaltyModalOpen(false)}
                  className="min-h-[44px] px-5 py-2 text-xs font-bold bg-[#D9A05B] text-[#0B0B0D] rounded-xl cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Escáner Rápido QR (Quick Scan con cámara para Barbero y Admin) */}
        <QuickQrScannerModal
          isOpen={quickScanOpen}
          roleLabel={activeView === 'admin' ? 'Admin' : 'Barbero'}
          defaultAction={quickScanDefaultAction}
          clients={clientsDirectory}
          onClose={() => setQuickScanOpen(false)}
          onScanMatched={handleQuickScanMatched}
          onOpenMatchedProfile={focusClientProfileInActivePanel}
        />

        {/* Modal de Pago Rápido y Propina Directa al Barbero (Zelle, CashApp, Venmo) */}
        <QuickPayTipModal
          isOpen={isQuickPayTipModalOpen}
          onClose={() => setIsQuickPayTipModalOpen(false)}
          initialChairId={quickPayTargetChairId}
          chairsList={chairs}
        />

        {/* Modal Pase Mensual "Siempre Fresco" & Tarjetas de Regalo Digitales (Gift Cards WhatsApp) */}
        <MembershipsModal
          isOpen={isMembershipsModalOpen}
          onClose={() => setIsMembershipsModalOpen(false)}
          clientName={
            authenticatedClientProfile?.clientName ||
            bookingForm.clientName ||
            'Carlos Rodríguez'
          }
          isAdminOrBarber={
            activeSession?.role === 'admin' || activeSession?.role === 'barber'
          }
          initialTab={membershipsModalInitialTab}
          onGoToBooking={() => {
            setActiveView('cliente');
          }}
        />

        {/* Modal Gestor de Eventos Watch Party & Quiniela Deportiva en Vivo */}
        <WatchPartyManagerModal
          isOpen={isWatchPartyAdminOpen}
          onClose={() => setIsWatchPartyAdminOpen(false)}
        />
      </AppShell>
    </BarberShopProvider>
  );
}
