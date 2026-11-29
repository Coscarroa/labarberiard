/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  Barber,
  BarberAvailabilityStatus,
  Service,
  Appointment,
  AppointmentLifecycleStatus,
  BookingSource,
  TimeSlot,
  CalendarDayOption,
  AttachedHaircutReference,
  WhatsAppNotifyResponse,
} from '../types/booking';

const BARBERS_STORAGE_KEY = 'rd_barbershop_unified_barbers_v5';
const SERVICES_STORAGE_KEY = 'rd_barbershop_unified_services_v5';
const APPOINTMENTS_STORAGE_KEY = 'rd_barbershop_unified_appointments_v5';
const SYNC_CHANNEL_NAME = 'rd_barbershop_realtime_sync_v5';

export const BARBERSHOP_BRAND_NAME = 'LA BARBERÍA RD · CABALLERO LAB';

export const INITIAL_BARBERS_LIST: Barber[] = [
  {
    id: 'chair-1',
    chairNumber: 1,
    name: 'Kelvin "El Cirujano" Valdez',
    nickname: 'Kelvin',
    specialty: 'Skin Fade & Cerquillo Quirúrgico a Navaja',
    status: 'disponible',
    avatarUrl: '/styles/low-fade.jpg',
    workHours: {
      start: '09:00',
      end: '20:00',
      breakStart: '13:00',
      breakEnd: '14:00',
    },
    rating: '4.9 ★',
  },
  {
    id: 'chair-2',
    chairNumber: 2,
    name: 'Wilmer "La Máquina" Peña',
    nickname: 'Wilmer',
    specialty: 'Taper Urbano, Rizos & Perfilado de Barba',
    status: 'en_corte',
    avatarUrl: '/styles/taper-fade.jpg',
    workHours: {
      start: '09:00',
      end: '20:00',
      breakStart: '13:30',
      breakEnd: '14:30',
    },
    rating: '4.9 ★',
  },
  {
    id: 'chair-3',
    chairNumber: 3,
    name: 'Starlin "El Clásico" Rosario',
    nickname: 'Starlin',
    specialty: 'Pompadour a Tijera & Ritual Toalla Caliente',
    status: 'disponible',
    avatarUrl: '/styles/pompadour.jpg',
    workHours: {
      start: '09:00',
      end: '20:00',
      breakStart: '13:00',
      breakEnd: '14:00',
    },
    rating: '5.0 ★',
  },
  {
    id: 'chair-4',
    chairNumber: 4,
    name: 'Brayan "Flow RD" Almonte',
    nickname: 'Brayan',
    specialty: 'Mullet Moderno, Burst Fade & Crop Texturizado',
    status: 'descanso',
    avatarUrl: '/styles/mullet-moderno.jpg',
    workHours: {
      start: '10:00',
      end: '20:00',
      breakStart: '14:00',
      breakEnd: '15:00',
    },
    rating: '4.8 ★',
  },
];

export const INITIAL_SERVICES_LIST: Service[] = [
  {
    id: 'srv-low-fade',
    name: 'Low Fade + Cerquillo a Navaja',
    category: 'Corte & Fade',
    priceUsd: 30,
    durationMinutes: 45,
    description:
      'Degradado bajo pegado a las orejas con volumen natural arriba y cerquillo frontal perfilado a navaja.',
    popular: true,
  },
  {
    id: 'srv-taper-fade',
    name: 'Taper Fade + Textura Superior',
    category: 'Corte & Fade',
    priceUsd: 35,
    durationMinutes: 45,
    description:
      'Desvanecido limpio en patillas y nuca conservando rizos definidos o textura natural en la corona.',
    popular: true,
  },
  {
    id: 'srv-combo-patron',
    name: 'Combo El Patrón (Corte + Barba Vapor + Facial)',
    category: 'Combo VIP',
    priceUsd: 55,
    durationMinutes: 60,
    description:
      'Servicio completo de 60 minutos: corte degradado de autor, ritual de barba con toalla caliente, ozono y mascarilla negra.',
    popular: true,
  },
  {
    id: 'srv-buzz-cut',
    name: 'Buzz Cut Militar + Línea Quirúrgica',
    category: 'Corte & Fade',
    priceUsd: 28,
    durationMinutes: 30,
    description:
      'Corte militar de precisión milimétrica con degradado alto en piel y contorno geométrico a navaja.',
  },
  {
    id: 'srv-mullet',
    name: 'Mullet Moderno (Burst Fade)',
    category: 'Corte & Fade',
    priceUsd: 38,
    durationMinutes: 60,
    description:
      'Degradado curvo tipo burst fade alrededor de la oreja con textura superior y caída controlada en nuca.',
  },
  {
    id: 'srv-barba-toalla',
    name: 'Ritual de Barba & Toalla Caliente',
    category: 'Barba & Ritual',
    priceUsd: 25,
    durationMinutes: 30,
    description:
      'Afeitado tradicional con doble toalla caliente aromática, aceites esenciales y cierre de poros en frío.',
  },
];

/**
 * Utilidades de tiempo en formato HH:mm
 */
export function timeToMinutes(timeStr: string): number {
  const [hh, mm] = timeStr.split(':').map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Calcula los bloques de 30 minutos que ocupa un servicio a partir de su hora de inicio
 */
export function calculateOccupied30MinSlots(
  startTime: string,
  durationMinutes: number
): string[] {
  const startMins = timeToMinutes(startTime);
  const blocksCount = Math.max(1, Math.ceil(durationMinutes / 30));
  const slots: string[] = [];
  for (let i = 0; i < blocksCount; i++) {
    slots.push(minutesToTime(startMins + i * 30));
  }
  return slots;
}

/**
 * Genera los próximos 14 días para la tira táctil de calendario
 */
export function generateNext14CalendarDays(): CalendarDayOption[] {
  const weekdaysShort = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const monthsShort = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
  ];

  const baseDate = new Date();
  const result: CalendarDayOption[] = [];

  for (let offset = 0; offset < 14; offset++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + offset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateIso = `${yyyy}-${mm}-${dd}`;

    const dayName = weekdaysShort[d.getDay()];
    const monthName = monthsShort[d.getMonth()];
    const isToday = offset === 0;
    const isTomorrow = offset === 1;

    const prefix = isToday ? 'Hoy' : isTomorrow ? 'Mañana' : dayName;
    const fullLabel = isToday
      ? `Hoy · ${dayName} ${dd} ${monthName}`
      : isTomorrow
      ? `Mañana · ${dayName} ${dd} ${monthName}`
      : `${dayName} ${dd} ${monthName}`;

    result.push({
      dateIso,
      isToday,
      isTomorrow,
      shortWeekday: prefix,
      dayNumber: dd,
      monthShort: monthName,
      fullLabel,
    });
  }

  return result;
}

/**
 * Construye el mensaje y enlace oficial de WhatsApp (wa.me) con estilo dominicano
 */
export function buildWhatsAppNotificationLink(params: {
  bookingCode: string;
  clientName: string;
  clientPhone: string;
  barberName: string;
  chairNumber: number;
  serviceName: string;
  servicePriceUsd: number;
  date: string;
  time: string;
  notificationType: 'confirmation' | 'pre_turn_reminder';
  source: BookingSource;
}): { whatsappWebUrl: string; formattedMessage: string } {
  const cleanDigits = params.clientPhone.replace(/[^\d]/g, '');
  const normalizedPhone =
    cleanDigits.length === 10 && /^(809|829|849)/.test(cleanDigits)
      ? `1${cleanDigits}`
      : cleanDigits;

  const formattedMessage =
    params.notificationType === 'confirmation'
      ? [
          `¡Qué lo qué ${params.clientName}! Tu silla en *${BARBERSHOP_BRAND_NAME}* está confirmada ✅💈`,
          ``,
          `📋 *Código de Turno:* #${params.bookingCode}`,
          `💺 *Barbero:* ${params.barberName} (Silla #0${params.chairNumber})`,
          `✂️ *Servicio:* ${params.serviceName} ($${params.servicePriceUsd} USD)`,
          `📅 *Fecha:* ${params.date}`,
          `⏰ *Hora:* ${params.time} hrs`,
          `📲 *Vía:* ${params.source === 'phone' ? 'Recepción Telefónica' : 'Reserva Online'}`,
          ``,
          `Cero fallos, te esperamos puntual con la toalla caliente lista. 🔥`,
        ].join('\n')
      : [
          `¡Qué lo qué ${params.clientName}! 💈🔔`,
          `Te escribimos de *${BARBERSHOP_BRAND_NAME}* para avisarte que en *15 minutos* (${params.time} hrs) pasas a la *Silla #0${params.chairNumber}* con *${params.barberName}*.`,
          ``,
          `✂️ *Servicio:* ${params.serviceName}`,
          `📋 *Turno:* #${params.bookingCode}`,
          ``,
          `¡Tu silla se está preparando ahora mismo! 🔥`,
        ].join('\n');

  const whatsappWebUrl = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(
    formattedMessage
  )}`;

  return { whatsappWebUrl, formattedMessage };
}

function getInitialSeededAppointments(): Appointment[] {
  const todayIso = new Date().toISOString().split('T')[0];
  return [
    {
      id: 'apt-seed-101',
      bookingCode: 'RD-8421',
      barberId: 'chair-1',
      barberName: 'Kelvin "El Cirujano" Valdez',
      chairNumber: 1,
      serviceId: 'srv-combo-patron',
      serviceName: 'Combo El Patrón (Corte + Barba Vapor + Facial)',
      servicePriceUsd: 55,
      serviceDurationMinutes: 60,
      date: todayIso,
      time: '10:00',
      endTime: '11:00',
      occupiedSlots: ['10:00', '10:30'],
      clientName: 'Jayson Tatum RD',
      clientPhone: '18095550142',
      source: 'web',
      whatsappStatus: 'sent',
      status: 'confirmada',
      pointsEarned: 550,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-seed-102',
      bookingCode: 'RD-9104',
      barberId: 'chair-2',
      barberName: 'Wilmer "La Máquina" Peña',
      chairNumber: 2,
      serviceId: 'srv-taper-fade',
      serviceName: 'Taper Fade + Textura Superior',
      servicePriceUsd: 35,
      serviceDurationMinutes: 45,
      date: todayIso,
      time: '11:30',
      endTime: '12:15',
      occupiedSlots: ['11:30', '12:00'],
      clientName: 'Emilio Bonifacio',
      clientPhone: '18095550188',
      source: 'phone',
      whatsappStatus: 'sent',
      status: 'en_silla',
      pointsEarned: 350,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-seed-103',
      bookingCode: 'RD-7390',
      barberId: 'chair-3',
      barberName: 'Starlin "El Clásico" Rosario',
      chairNumber: 3,
      serviceId: 'srv-low-fade',
      serviceName: 'Low Fade + Cerquillo a Navaja',
      servicePriceUsd: 30,
      serviceDurationMinutes: 45,
      date: todayIso,
      time: '15:00',
      endTime: '15:45',
      occupiedSlots: ['15:00', '15:30'],
      clientName: 'Vladimir Guerrero Jr.',
      clientPhone: '18095550199',
      source: 'web',
      whatsappStatus: 'pending',
      status: 'confirmada',
      pointsEarned: 300,
      createdAt: new Date().toISOString(),
    },
  ];
}

export interface CreateAppointmentInput {
  barberId: string;
  serviceId: string;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  source: BookingSource;
  notes?: string;
  attachedHaircut?: AttachedHaircutReference;
}

export interface CreateAppointmentResult {
  success: boolean;
  error?: string;
  appointment?: Appointment;
  whatsappUrl?: string;
  whatsappMessage?: string;
  apiDeliveryMethod?: 'meta_cloud_api' | 'wa_me_fallback';
}

interface BarberShopContextValue {
  barbers: Barber[];
  services: Service[];
  appointments: Appointment[];
  calendarDays: CalendarDayOption[];
  attachedTryOnCut: AttachedHaircutReference | null;
  setAttachedTryOnCut: (cut: AttachedHaircutReference | null) => void;
  updateBarberStatus: (barberId: string, status: BarberAvailabilityStatus) => void;
  computeTimeSlotsForBarber: (
    barberId: string,
    dateIso: string,
    serviceDurationMinutes: number
  ) => TimeSlot[];
  createAppointment: (input: CreateAppointmentInput) => Promise<CreateAppointmentResult>;
  triggerPreTurnWhatsAppReminder: (
    appointmentId: string
  ) => Promise<{ whatsappUrl: string; formattedMessage: string } | null>;
  markWhatsAppStatus: (
    appointmentId: string,
    status: 'pending' | 'sent' | 'reminded'
  ) => void;
  updateAppointmentLifecycle: (
    appointmentId: string,
    status: AppointmentLifecycleStatus
  ) => void;
}

const BarberShopContext = createContext<BarberShopContextValue | null>(null);

export const BarberShopProvider: React.FC<{
  children: React.ReactNode;
  onAppointmentCreatedCallback?: (appointment: Appointment) => void;
  onBarberStatusChangedCallback?: (
    barberId: string,
    newStatus: BarberAvailabilityStatus
  ) => void;
}> = ({
  children,
  onAppointmentCreatedCallback,
  onBarberStatusChangedCallback,
}) => {
  const [barbers, setBarbers] = useState<Barber[]>(() => {
    try {
      const saved = localStorage.getItem(BARBERS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_BARBERS_LIST;
  });

  const [services] = useState<Service[]>(() => {
    try {
      const saved = localStorage.getItem(SERVICES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_SERVICES_LIST;
  });

  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    try {
      const saved = localStorage.getItem(APPOINTMENTS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return getInitialSeededAppointments();
  });

  const [attachedTryOnCut, setAttachedTryOnCut] =
    useState<AttachedHaircutReference | null>(null);

  const calendarDays = useMemo(() => generateNext14CalendarDays(), []);

  // Persistir en localStorage y emitir por BroadcastChannel para sincronización multi-pestaña
  useEffect(() => {
    try {
      localStorage.setItem(BARBERS_STORAGE_KEY, JSON.stringify(barbers));
    } catch {}
  }, [barbers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        APPOINTMENTS_STORAGE_KEY,
        JSON.stringify(appointments)
      );
    } catch {}
  }, [appointments]);

  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = (event) => {
          if (event.data?.type === 'SYNC_BARBERS' && event.data.payload) {
            setBarbers(event.data.payload);
          }
          if (event.data?.type === 'SYNC_APPOINTMENTS' && event.data.payload) {
            setAppointments(event.data.payload);
          }
        };
      } catch {}
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === BARBERS_STORAGE_KEY && e.newValue) {
        try {
          setBarbers(JSON.parse(e.newValue));
        } catch {}
      }
      if (e.key === APPOINTMENTS_STORAGE_KEY && e.newValue) {
        try {
          setAppointments(JSON.parse(e.newValue));
        } catch {}
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      if (channel) channel.close();
    };
  }, []);

  const broadcastUpdate = (
    type: 'SYNC_BARBERS' | 'SYNC_APPOINTMENTS',
    payload: unknown
  ) => {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
        ch.postMessage({ type, payload });
        ch.close();
      } catch {}
    }
  };

  const updateBarberStatus = useCallback(
    (barberId: string, status: BarberAvailabilityStatus) => {
      setBarbers((prev) => {
        const updated = prev.map((b) =>
          b.id === barberId ? { ...b, status } : b
        );
        broadcastUpdate('SYNC_BARBERS', updated);
        return updated;
      });
      if (onBarberStatusChangedCallback) {
        onBarberStatusChangedCallback(barberId, status);
      }
    },
    [onBarberStatusChangedCallback]
  );

  /**
   * Calcula dinámicamente la parrilla de bloques horarios de 30 minutos para un barbero,
   * fecha y duración de servicio (ej. 60 min bloquea 2 bloques consecutivos).
   */
  const computeTimeSlotsForBarber = useCallback(
    (
      barberId: string,
      dateIso: string,
      serviceDurationMinutes: number
    ): TimeSlot[] => {
      const barber =
        barbers.find((b) => b.id === barberId) || INITIAL_BARBERS_LIST[0];
      const startMins = timeToMinutes(barber.workHours.start);
      const endMins = timeToMinutes(barber.workHours.end);
      const breakStartMins = timeToMinutes(barber.workHours.breakStart);
      const breakEndMins = timeToMinutes(barber.workHours.breakEnd);

      const todayIso = new Date().toISOString().split('T')[0];
      const isBarberOnBreakToday =
        barber.status === 'descanso' && dateIso === todayIso;

      // Citas activas de este barbero en la fecha seleccionada
      const activeAppointments = appointments.filter(
        (apt) =>
          apt.barberId === barberId &&
          apt.date === dateIso &&
          apt.status !== 'cancelada'
      );

      // Mapa de cada bloque de 30m ocupado por una cita existente
      const occupiedBlockMap = new Map<
        string,
        { appointmentId: string; clientName: string }
      >();
      activeAppointments.forEach((apt) => {
        apt.occupiedSlots.forEach((slotTime) => {
          occupiedBlockMap.set(slotTime, {
            appointmentId: apt.id,
            clientName: apt.clientName,
          });
        });
      });

      const slots: TimeSlot[] = [];

      for (let t = startMins; t < endMins; t += 30) {
        const slotTime = minutesToTime(t);
        const slotEndTime = minutesToTime(t + serviceDurationMinutes);
        const requiredBlocks = calculateOccupied30MinSlots(
          slotTime,
          serviceDurationMinutes
        );

        // 1. Verificar si el bloque inicial ya está reservado por una cita
        const directBooking = occupiedBlockMap.get(slotTime);
        if (directBooking) {
          slots.push({
            time: slotTime,
            endTime: slotEndTime,
            status: 'reservado',
            reason: `Reservado (${directBooking.clientName})`,
            appointmentId: directBooking.appointmentId,
            clientName: directBooking.clientName,
          });
          continue;
        }

        // 2. Si el barbero está marcado como "No Disponible / Descanso" hoy, bloquear todos los turnos de hoy
        if (isBarberOnBreakToday) {
          slots.push({
            time: slotTime,
            endTime: slotEndTime,
            status: 'bloqueado',
            reason: 'Barbero fuera de turno / Descanso activo',
          });
          continue;
        }

        // 3. Verificar si alguno de los bloques consecutivos que requiere el servicio cae en hora de almuerzo
        const overlapsLunchBreak = requiredBlocks.some((blockStr) => {
          const bMins = timeToMinutes(blockStr);
          return bMins >= breakStartMins && bMins < breakEndMins;
        });

        if (overlapsLunchBreak) {
          slots.push({
            time: slotTime,
            endTime: slotEndTime,
            status: 'bloqueado',
            reason: `Descanso del barbero (${barber.workHours.breakStart} - ${barber.workHours.breakEnd})`,
          });
          continue;
        }

        // 4. Verificar si el servicio excede la hora de cierre de la barbería
        if (t + serviceDurationMinutes > endMins) {
          slots.push({
            time: slotTime,
            endTime: slotEndTime,
            status: 'bloqueado',
            reason: 'Excede horario de cierre',
          });
          continue;
        }

        // 5. Verificar si un servicio largo (ej. 60 min) choca con una cita en el siguiente bloque de 30 min
        const overlapsNextAppointment = requiredBlocks.some((blockStr) =>
          occupiedBlockMap.has(blockStr)
        );
        if (overlapsNextAppointment) {
          slots.push({
            time: slotTime,
            endTime: slotEndTime,
            status: 'bloqueado',
            reason: `Requiere ${serviceDurationMinutes} min continuos`,
          });
          continue;
        }

        // Bloque 100% libre
        slots.push({
          time: slotTime,
          endTime: slotEndTime,
          status: 'libre',
        });
      }

      return slots;
    },
    [barbers, appointments]
  );

  const createAppointment = useCallback(
    async (input: CreateAppointmentInput): Promise<CreateAppointmentResult> => {
      const cleanName = input.clientName.trim();
      const cleanPhone = input.clientPhone.replace(/[^\d+]/g, '');

      if (cleanName.length < 2) {
        return {
          success: false,
          error: 'Ingresa el nombre del cliente para registrar la cita.',
        };
      }
      if (cleanPhone.length < 8) {
        return {
          success: false,
          error: 'Ingresa un número de WhatsApp válido (mínimo 8 dígitos).',
        };
      }

      const barber = barbers.find((b) => b.id === input.barberId);
      const service = services.find((s) => s.id === input.serviceId);

      if (!barber || !service) {
        return {
          success: false,
          error: 'Selecciona un barbero y un servicio válidos.',
        };
      }

      // Verificar disponibilidad real del bloque para evitar overbooking
      const currentSlots = computeTimeSlotsForBarber(
        barber.id,
        input.date,
        service.durationMinutes
      );
      const targetSlot = currentSlots.find((s) => s.time === input.time);

      if (!targetSlot || targetSlot.status !== 'libre') {
        return {
          success: false,
          error:
            targetSlot?.reason ||
            'Este bloque horario ya no está disponible para la duración del servicio seleccionado.',
        };
      }

      const occupiedSlots = calculateOccupied30MinSlots(
        input.time,
        service.durationMinutes
      );
      const endTime = minutesToTime(
        timeToMinutes(input.time) + service.durationMinutes
      );
      const bookingCode = `RD-${Math.floor(1000 + Math.random() * 9000)}`;

      const newAppointment: Appointment = {
        id: `apt-${Date.now()}`,
        bookingCode,
        barberId: barber.id,
        barberName: barber.name,
        chairNumber: barber.chairNumber,
        serviceId: service.id,
        serviceName: service.name,
        servicePriceUsd: service.priceUsd,
        serviceDurationMinutes: service.durationMinutes,
        date: input.date,
        time: input.time,
        endTime,
        occupiedSlots,
        clientName: cleanName,
        clientPhone: cleanPhone,
        source: input.source,
        whatsappStatus: 'sent',
        status: 'confirmada',
        attachedHaircut: input.attachedHaircut || attachedTryOnCut || undefined,
        notes: input.notes,
        pointsEarned: service.priceUsd * 10,
        createdAt: new Date().toISOString(),
      };

      setAppointments((prev) => {
        const updated = [newAppointment, ...prev];
        broadcastUpdate('SYNC_APPOINTMENTS', updated);
        return updated;
      });

      if (onAppointmentCreatedCallback) {
        onAppointmentCreatedCallback(newAppointment);
      }

      // Generar enlace directo wa.me Zero-Config
      const { whatsappWebUrl, formattedMessage } =
        buildWhatsAppNotificationLink({
          bookingCode: newAppointment.bookingCode,
          clientName: newAppointment.clientName,
          clientPhone: newAppointment.clientPhone,
          barberName: newAppointment.barberName,
          chairNumber: newAppointment.chairNumber,
          serviceName: newAppointment.serviceName,
          servicePriceUsd: newAppointment.servicePriceUsd,
          date: newAppointment.date,
          time: newAppointment.time,
          notificationType: 'confirmation',
          source: newAppointment.source,
        });

      let apiDeliveryMethod: 'meta_cloud_api' | 'wa_me_fallback' =
        'wa_me_fallback';

      // Invocar webhook /api/whatsapp-notify si está activo
      try {
        const response = await fetch('/api/whatsapp-notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingCode: newAppointment.bookingCode,
            clientName: newAppointment.clientName,
            clientPhone: newAppointment.clientPhone,
            barberName: newAppointment.barberName,
            chairNumber: newAppointment.chairNumber,
            serviceName: newAppointment.serviceName,
            servicePriceUsd: newAppointment.servicePriceUsd,
            date: newAppointment.date,
            time: newAppointment.time,
            notificationType: 'confirmation',
            source: newAppointment.source,
          }),
        });
        if (response.ok) {
          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const data = (await response.json()) as WhatsAppNotifyResponse;
            if (data.deliveryMethod) {
              apiDeliveryMethod = data.deliveryMethod;
            }
          }
        }
      } catch {
        // Fallback automático a wa.me garantizado
      }

      return {
        success: true,
        appointment: newAppointment,
        whatsappUrl: whatsappWebUrl,
        whatsappMessage: formattedMessage,
        apiDeliveryMethod,
      };
    },
    [
      barbers,
      services,
      computeTimeSlotsForBarber,
      attachedTryOnCut,
      onAppointmentCreatedCallback,
    ]
  );

  const triggerPreTurnWhatsAppReminder = useCallback(
    async (appointmentId: string) => {
      const apt = appointments.find((a) => a.id === appointmentId);
      if (!apt) return null;

      setAppointments((prev) => {
        const updated = prev.map((a) =>
          a.id === appointmentId ? { ...a, whatsappStatus: 'reminded' as const } : a
        );
        broadcastUpdate('SYNC_APPOINTMENTS', updated);
        return updated;
      });

      const { whatsappWebUrl, formattedMessage } =
        buildWhatsAppNotificationLink({
          bookingCode: apt.bookingCode,
          clientName: apt.clientName,
          clientPhone: apt.clientPhone,
          barberName: apt.barberName,
          chairNumber: apt.chairNumber,
          serviceName: apt.serviceName,
          servicePriceUsd: apt.servicePriceUsd,
          date: apt.date,
          time: apt.time,
          notificationType: 'pre_turn_reminder',
          source: apt.source,
        });

      try {
        await fetch('/api/whatsapp-notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingCode: apt.bookingCode,
            clientName: apt.clientName,
            clientPhone: apt.clientPhone,
            barberName: apt.barberName,
            chairNumber: apt.chairNumber,
            serviceName: apt.serviceName,
            servicePriceUsd: apt.servicePriceUsd,
            date: apt.date,
            time: apt.time,
            notificationType: 'pre_turn_reminder',
            source: apt.source,
          }),
        });
      } catch {}

      return { whatsappUrl: whatsappWebUrl, formattedMessage };
    },
    [appointments]
  );

  const markWhatsAppStatus = useCallback(
    (appointmentId: string, status: 'pending' | 'sent' | 'reminded') => {
      setAppointments((prev) => {
        const updated = prev.map((a) =>
          a.id === appointmentId ? { ...a, whatsappStatus: status } : a
        );
        broadcastUpdate('SYNC_APPOINTMENTS', updated);
        return updated;
      });
    },
    []
  );

  const updateAppointmentLifecycle = useCallback(
    (appointmentId: string, status: AppointmentLifecycleStatus) => {
      setAppointments((prev) => {
        const updated = prev.map((a) =>
          a.id === appointmentId ? { ...a, status } : a
        );
        broadcastUpdate('SYNC_APPOINTMENTS', updated);
        return updated;
      });
    },
    []
  );

  const value = useMemo(
    () => ({
      barbers,
      services,
      appointments,
      calendarDays,
      attachedTryOnCut,
      setAttachedTryOnCut,
      updateBarberStatus,
      computeTimeSlotsForBarber,
      createAppointment,
      triggerPreTurnWhatsAppReminder,
      markWhatsAppStatus,
      updateAppointmentLifecycle,
    }),
    [
      barbers,
      services,
      appointments,
      calendarDays,
      attachedTryOnCut,
      updateBarberStatus,
      computeTimeSlotsForBarber,
      createAppointment,
      triggerPreTurnWhatsAppReminder,
      markWhatsAppStatus,
      updateAppointmentLifecycle,
    ]
  );

  return (
    <BarberShopContext.Provider value={value}>
      {children}
    </BarberShopContext.Provider>
  );
};

export function useBarberShop(): BarberShopContextValue {
  const ctx = useContext(BarberShopContext);
  if (!ctx) {
    throw new Error(
      'useBarberShop debe utilizarse dentro de un <BarberShopProvider>'
    );
  }
  return ctx;
}
