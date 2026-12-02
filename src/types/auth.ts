/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'barber' | 'tv_display';

export interface StaffUser {
  id: string;
  fullName: string;
  username: string;
  password: string;
  role: UserRole;
  /** Silla asignada si el rol es 'barber' (ej. 'chair-1', 'chair-2', etc.) */
  assignedChairId?: string;
  /** Permitir reservas en Agenda tu Turno aunque el barbero esté en estado 'fuera' (Descanso) */
  allowBookingOnBreak?: boolean;
  active: boolean;
  createdAt: string;
}

export interface ActiveSession {
  userId: string;
  username: string;
  fullName: string;
  role: UserRole;
  assignedChairId?: string;
  loggedInAt: string;
}

export interface WorkScheduleConfig {
  openDays: string[]; // ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  openingTime: string; // '09:00'
  closingTime: string; // '20:00'
  slotIntervalMinutes: number; // 30 o 60
}
