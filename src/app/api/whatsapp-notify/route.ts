/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Next.js App Router Route Handler: app/api/whatsapp-notify/route.ts
 * Envía notificaciones automáticas por WhatsApp Cloud API (Meta) con
 * fallback seguro e instantáneo a enlace directo Zero-Config (wa.me).
 */

import type {
  WhatsAppNotifyRequest,
  WhatsAppNotifyResponse,
} from '../../../types/booking.ts';
import { buildWhatsAppNotificationLink } from '../../../utils/whatsappLink.ts';

export const runtime = 'nodejs';

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Partial<WhatsAppNotifyRequest>;

    const clientName = String(body.clientName || '').trim().slice(0, 80);
    const rawPhone = String(body.clientPhone || '').replace(/[^\d]/g, '');
    const barberName = String(body.barberName || '').trim().slice(0, 80);
    const chairNumber = Number(body.chairNumber) || 1;
    const serviceName = String(body.serviceName || '').trim().slice(0, 100);
    const servicePriceUsd = Number(body.servicePriceUsd) || 30;
    const date = String(body.date || '').trim().slice(0, 20);
    const time = String(body.time || '').trim().slice(0, 10);
    const bookingCode = String(body.bookingCode || 'RD-0000')
      .trim()
      .slice(0, 20);
    const notificationType =
      body.notificationType === 'pre_turn_reminder'
        ? 'pre_turn_reminder'
        : 'confirmation';
    const source = body.source === 'phone' ? 'phone' : 'web';

    // Validación estricta de entrada
    if (!clientName || rawPhone.length < 8 || rawPhone.length > 15) {
      return Response.json(
        {
          success: false,
          deliveryMethod: 'wa_me_fallback',
          whatsappWebUrl: '',
          formattedMessage: 'Parámetros de cliente o teléfono inválidos.',
          timestamp: new Date().toISOString(),
        } satisfies WhatsAppNotifyResponse,
        { status: 400 }
      );
    }

    const { whatsappWebUrl, formattedMessage } =
      buildWhatsAppNotificationLink({
        bookingCode,
        clientName,
        clientPhone: rawPhone,
        barberName,
        chairNumber,
        serviceName,
        servicePriceUsd,
        date,
        time,
        notificationType,
        source,
      });

    const whatsappToken = process.env.WHATSAPP_TOKEN;
    const whatsappPhoneId = process.env.WHATSAPP_PHONE_ID;

    // Si las credenciales de WhatsApp Cloud API están configuradas y el ID es numérico válido
    if (
      whatsappToken &&
      whatsappPhoneId &&
      /^\d{5,25}$/.test(whatsappPhoneId.trim())
    ) {
      const normalizedRecipient =
        rawPhone.length === 10 && /^(809|829|849)/.test(rawPhone)
          ? `1${rawPhone}`
          : rawPhone;

      const metaApiUrl = `https://graph.facebook.com/v20.0/${whatsappPhoneId.trim()}/messages`;

      const metaResponse = await fetch(metaApiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${whatsappToken.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: normalizedRecipient,
          type: 'text',
          text: {
            preview_url: false,
            body: formattedMessage,
          },
        }),
      });

      if (metaResponse.ok) {
        return Response.json({
          success: true,
          deliveryMethod: 'meta_cloud_api',
          whatsappWebUrl,
          formattedMessage,
          timestamp: new Date().toISOString(),
        } satisfies WhatsAppNotifyResponse);
      }
    }

    // Fallback automático Zero-Config mediante wa.me
    return Response.json({
      success: true,
      deliveryMethod: 'wa_me_fallback',
      whatsappWebUrl,
      formattedMessage,
      timestamp: new Date().toISOString(),
    } satisfies WhatsAppNotifyResponse);
  } catch {
    return Response.json(
      {
        success: false,
        deliveryMethod: 'wa_me_fallback',
        whatsappWebUrl: '',
        formattedMessage: 'Error interno al procesar la notificación.',
        timestamp: new Date().toISOString(),
      } satisfies WhatsAppNotifyResponse,
      { status: 500 }
    );
  }
}
