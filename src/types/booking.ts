/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type BarberAvailabilityStatus = 'disponible' | 'en_corte' | 'descanso';

export type BookingSource = 'web' | 'phone';

export type WhatsAppNotificationStatus = 'pending' | 'sent' | 'reminded';

export type AppointmentLifecycleStatus =
  | 'confirmada'
  | 'en_silla'
  | 'completada'
  | 'cancelada';

export type TimeSlotAvailability = 'libre' | 'reservado' | 'bloqueado';

export interface BarberWorkingHours {
  start: string; // e.g., "09:00"
  end: string; // e.g., "20:00"
  breakStart: string; // e.g., "13:00"
  breakEnd: string; // e.g., "14:00"
}

export interface Barber {
  id: string;
  chairNumber: number;
  name: string;
  nickname: string;
  specialty: string;
  status: BarberAvailabilityStatus;
  avatarUrl: string;
  workHours: BarberWorkingHours;
  rating: string;
}

export interface Service {
  id: string;
  name: string;
  category: 'Corte & Fade' | 'Barba & Ritual' | 'Combo VIP';
  priceUsd: number;
  durationMinutes: number; // e.g., 30, 45, 60, 75
  description: string;
  popular?: boolean;
}

export interface AttachedHaircutReference {
  styleId?: string;
  styleName: string;
  previewImageUrl: string;
  colorPreference?: 'natural' | 'style';
}

export interface Appointment {
  id: string;
  bookingCode: string;
  barberId: string;
  barberName: string;
  chairNumber: number;
  serviceId: string;
  serviceName: string;
  servicePriceUsd: number;
  serviceDurationMinutes: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm (start time)
  endTime: string; // HH:mm (calculated from durationMinutes)
  occupiedSlots: string[]; // All 30-min blocks locked by this appointment
  clientName: string;
  clientPhone: string;
  source: BookingSource;
  whatsappStatus: WhatsAppNotificationStatus;
  status: AppointmentLifecycleStatus;
  attachedHaircut?: AttachedHaircutReference;
  notes?: string;
  pointsEarned: number;
  createdAt: string;
}

export interface TimeSlot {
  time: string; // HH:mm
  endTime: string; // HH:mm based on selected service duration
  status: TimeSlotAvailability;
  reason?: string;
  appointmentId?: string;
  clientName?: string;
}

export interface CalendarDayOption {
  dateIso: string; // YYYY-MM-DD
  isToday: boolean;
  isTomorrow: boolean;
  shortWeekday: string; // "Hoy", "Mañana", "Lun", "Mar"...
  dayNumber: string; // "29"
  monthShort: string; // "Nov"
  fullLabel: string; // "Hoy · Sáb 29 Nov"
}

export interface WhatsAppNotifyRequest {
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
}

export interface WhatsAppNotifyResponse {
  success: boolean;
  deliveryMethod: 'meta_cloud_api' | 'wa_me_fallback';
  whatsappWebUrl: string;
  formattedMessage: string;
  timestamp: string;
}
