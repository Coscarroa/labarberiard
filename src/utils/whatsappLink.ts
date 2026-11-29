/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { BookingSource } from '../types/booking.ts';

export const BARBERSHOP_BRAND_NAME = 'LA BARBERÍA RD · CABALLERO LAB';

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
