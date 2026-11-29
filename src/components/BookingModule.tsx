/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  PhoneCall,
  Globe,
  Clock,
  CheckCircle2,
  Calendar,
  User,
  Phone,
  Sparkles,
  MessageSquare,
  ExternalLink,
  AlertCircle,
  Lock,
  Scissors,
  X,
} from 'lucide-react';
import { useBarberShop } from '../context/BarberShopContext';
import {
  BookingSource,
  BarberAvailabilityStatus,
  Appointment,
} from '../types/booking';

export interface BookingModuleProps {
  onOpenTryOnWizard?: () => void;
}

function getBarberStatusBadge(status: BarberAvailabilityStatus) {
  if (status === 'disponible') {
    return {
      label: 'Disponible',
      dotClass: 'bg-[#22C55E]',
      badgeClass:
        'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40',
    };
  }
  if (status === 'en_corte') {
    return {
      label: 'En Corte',
      dotClass: 'bg-[#F59E0B]',
      badgeClass:
        'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/40',
    };
  }
  return {
    label: 'No Disponible / Descanso',
    dotClass: 'bg-[#71717A]',
    badgeClass:
      'bg-[#27272A] text-[#A1A1AA] border border-[#3F3F46]',
  };
}

export const BookingModule: React.FC<BookingModuleProps> = ({
  onOpenTryOnWizard,
}) => {
  const {
    barbers,
    services,
    calendarDays,
    attachedTryOnCut,
    setAttachedTryOnCut,
    computeTimeSlotsForBarber,
    createAppointment,
  } = useBarberShop();

  // Interruptor: Modo Cliente ('web') vs Modo Recepción por Llamada ('phone')
  const [bookingMode, setBookingMode] = useState<BookingSource>('web');

  // Selecciones activas
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services[0]?.id || 'srv-low-fade'
  );
  const [selectedBarberId, setSelectedBarberId] = useState<string>(
    barbers.find((b) => b.status !== 'descanso')?.id || barbers[0]?.id || 'chair-1'
  );
  const [selectedDateIso, setSelectedDateIso] = useState<string>(
    calendarDays[0]?.dateIso || new Date().toISOString().split('T')[0]
  );
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');

  // Datos del cliente
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [clientNotes, setClientNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Tarjeta / Modal de Confirmación con disparo a WhatsApp
  const [confirmationData, setConfirmationData] = useState<{
    appointment: Appointment;
    whatsappUrl: string;
    whatsappMessage: string;
    apiDeliveryMethod: 'meta_cloud_api' | 'wa_me_fallback';
  } | null>(null);

  // Si el cliente viene del Virtual Hair Try-On, pre-seleccionamos el servicio equivalente
  useEffect(() => {
    if (!attachedTryOnCut) return;
    const firstWord = attachedTryOnCut.styleName.split(' ')[0].toLowerCase();
    const matched = services.find((s) =>
      s.name.toLowerCase().includes(firstWord)
    );
    if (matched) {
      setSelectedServiceId(matched.id);
    }
  }, [attachedTryOnCut, services]);

  const activeService = useMemo(
    () =>
      services.find((s) => s.id === selectedServiceId) || services[0],
    [services, selectedServiceId]
  );

  const activeBarber = useMemo(
    () =>
      barbers.find((b) => b.id === selectedBarberId) || barbers[0],
    [barbers, selectedBarberId]
  );

  const computedSlots = useMemo(
    () =>
      computeTimeSlotsForBarber(
        activeBarber.id,
        selectedDateIso,
        activeService.durationMinutes
      ),
    [computeTimeSlotsForBarber, activeBarber.id, selectedDateIso, activeService.durationMinutes]
  );

  const freeSlots = useMemo(
    () => computedSlots.filter((s) => s.status === 'libre'),
    [computedSlots]
  );

  // Mantener un bloque horario libre seleccionado automáticamente si el anterior quedó ocupado
  useEffect(() => {
    const stillValid = freeSlots.some((s) => s.time === selectedTimeSlot);
    if (!stillValid) {
      setSelectedTimeSlot(freeSlots[0]?.time || '');
    }
  }, [freeSlots, selectedTimeSlot]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedTimeSlot) {
      setFormError(
        'Por favor selecciona un bloque horario libre (en verde) en el calendario.'
      );
      return;
    }

    setIsSubmitting(true);
    const result = await createAppointment({
      barberId: activeBarber.id,
      serviceId: activeService.id,
      date: selectedDateIso,
      time: selectedTimeSlot,
      clientName,
      clientPhone,
      source: bookingMode,
      notes: clientNotes.trim() || undefined,
      attachedHaircut: attachedTryOnCut || undefined,
    });
    setIsSubmitting(false);

    if (!result.success || !result.appointment) {
      setFormError(
        result.error || 'No se pudo completar la reserva. Revisa los datos.'
      );
      return;
    }

    setConfirmationData({
      appointment: result.appointment,
      whatsappUrl: result.whatsappUrl || '',
      whatsappMessage: result.whatsappMessage || '',
      apiDeliveryMethod: result.apiDeliveryMethod || 'wa_me_fallback',
    });

    setClientName('');
    setClientPhone('');
    setClientNotes('');
  };

  return (
    <section className="bg-[#0B0B0D] text-[#F4F4F6] rounded-3xl border border-[#26262E] p-5 sm:p-7 md:p-8 space-y-8 shadow-2xl">
      {/* =====================================================================
          CABECERA Y SELECTOR DE MODO (RESERVA ONLINE vs 📞 AGENDAR LLAMADA)
         ===================================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-[#26262E]">
        <div>
          <div className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B]">
            SISTEMA INTEGRAL DE RESERVAS &amp; WHATSAPP AUTOMÁTICO
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#F4F4F6] mt-1">
            {bookingMode === 'web'
              ? 'Reserva tu Silla Online'
              : '📞 Recepción Telefónica (Quick-Booking < 15s)'}
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            {bookingMode === 'web'
              ? 'Elige tu servicio, barbero y bloque horario disponible en tiempo real con confirmación inmediata por WhatsApp.'
              : 'Modo rápido para recepción: anota los datos del cliente al teléfono y dispara la confirmación a su WhatsApp en un clic.'}
          </p>
        </div>

        {/* Interruptor Doble Flujo */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#16161A] border border-[#26262E] sm:w-[420px] shrink-0">
          <button
            type="button"
            onClick={() => {
              setBookingMode('web');
              setFormError(null);
            }}
            className={`min-h-[46px] px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              bookingMode === 'web'
                ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-lg'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Reserva Online</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setBookingMode('phone');
              setFormError(null);
            }}
            className={`min-h-[46px] px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              bookingMode === 'phone'
                ? 'bg-[#22C55E] text-[#0B0B0D] shadow-lg'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            <span>📞 Agendar Llamada</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          BANNER DE CORTE ADJUNTO DESDE VIRTUAL HAIR TRY-ON (SI EXISTE)
         ===================================================================== */}
      {attachedTryOnCut && (
        <div className="p-4 rounded-2xl bg-[#16161A] border-2 border-[#D9A05B] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={attachedTryOnCut.previewImageUrl}
              alt={attachedTryOnCut.styleName}
              className="w-16 h-20 rounded-xl object-cover border border-[#D9A05B]"
            />
            <div>
              <div className="text-[11px] font-mono-tabular uppercase text-[#D9A05B] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>CORTE PRESELECCIONADO DESDE PRUEBA VIRTUAL IA</span>
              </div>
              <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                {attachedTryOnCut.styleName}
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                La fotografía de referencia quedará adjunta automáticamente a la ficha del barbero.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {onOpenTryOnWizard && (
              <button
                type="button"
                onClick={onOpenTryOnWizard}
                className="px-3.5 py-2 text-xs font-semibold bg-[#0B0B0D] text-[#D9A05B] border border-[#D9A05B]/40 rounded-xl hover:bg-[#D9A05B]/15 cursor-pointer"
              >
                Cambiar corte IA
              </button>
            )}
            <button
              type="button"
              onClick={() => setAttachedTryOnCut(null)}
              className="p-2 text-[#A1A1AA] hover:text-[#F4F4F6] bg-[#0B0B0D] border border-[#26262E] rounded-xl cursor-pointer"
              title="Quitar referencia adjunta"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          TARJETA DE CONFIRMACIÓN Y DISPARO INMEDIATO A WHATSAPP
         ===================================================================== */}
      {confirmationData && (
        <div className="p-6 md:p-8 rounded-2xl bg-[#16161A] border-2 border-[#22C55E] space-y-6 shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-[#26262E]">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/20 border border-[#22C55E] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-[#22C55E]" />
              </div>
              <div>
                <div className="text-xs font-mono-tabular uppercase text-[#22C55E] font-bold">
                  TURNO #{confirmationData.appointment.bookingCode} REGISTRADO ({confirmationData.appointment.source === 'phone' ? 'RECEPCIÓN TELEFÓNICA' : 'RESERVA WEB'})
                </div>
                <h3 className="font-display text-2xl md:text-3xl font-bold text-[#F4F4F6] mt-0.5">
                  ¡Cita bloqueada en el calendario de {confirmationData.appointment.barberName}!
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Bloques reservados:{' '}
                  <strong className="text-[#D9A05B] font-mono-tabular">
                    {confirmationData.appointment.time} a {confirmationData.appointment.endTime} hrs
                  </strong>{' '}
                  ({confirmationData.appointment.serviceDurationMinutes} min) · Fecha:{' '}
                  <strong className="text-[#F4F4F6]">
                    {confirmationData.appointment.date}
                  </strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmationData(null)}
              className="self-start px-3.5 py-2 text-xs font-semibold bg-[#0B0B0D] text-[#A1A1AA] hover:text-[#F4F4F6] border border-[#26262E] rounded-xl cursor-pointer"
            >
              Agendar otra cita
            </button>
          </div>

          {/* Vista Previa del Mensaje Dominicano de WhatsApp y Botón de Disparo */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 p-4 rounded-xl bg-[#0B0B0D] border border-[#26262E] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#D9A05B]">
                <span>VISTA PREVIA DEL MENSAJE WHATSAPP ({confirmationData.appointment.clientPhone})</span>
                <span>
                  {confirmationData.apiDeliveryMethod === 'meta_cloud_api'
                    ? 'Enviado vía Cloud API'
                    : 'Listo vía wa.me'}
                </span>
              </div>
              <pre className="text-xs text-[#D4D4D8] whitespace-pre-wrap font-sans leading-relaxed">
                {confirmationData.whatsappMessage}
              </pre>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3">
              <a
                href={confirmationData.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[56px] px-6 py-4 text-sm font-bold bg-[#22C55E] text-[#0B0B0D] rounded-xl hover:bg-[#16A34A] transition-all flex items-center justify-center gap-2.5 shadow-xl"
              >
                <MessageSquare className="w-5 h-5" />
                <span>Enviar Confirmación por WhatsApp</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <p className="text-[11px] text-[#A1A1AA] text-center">
                Abre WhatsApp con el mensaje personalizado ya redactado para{' '}
                <strong className="text-[#F4F4F6]">
                  {confirmationData.appointment.clientName}
                </strong>
                .
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          FLUJO A: MODO RECEPCIÓN / LLAMADA TELEFÓNICA (QUICK-BOOKING < 15s)
         ===================================================================== */}
      {bookingMode === 'phone' && (
        <form
          onSubmit={handleConfirmBooking}
          className="bg-[#16161A] border-2 border-[#22C55E]/60 rounded-2xl p-6 md:p-7 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26262E]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#22C55E]/20 border border-[#22C55E] flex items-center justify-center text-[#22C55E]">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                  Terminal Rápida de Recepción Telefónica
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Completa los 6 campos en una sola vista mientras hablas con el cliente
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-md bg-[#22C55E]/15 border border-[#22C55E]/40 text-xs font-mono-tabular text-[#22C55E] font-semibold">
              Tiempo estimado: &lt; 15 seg
            </span>
          </div>

          {formError && (
            <div className="p-3.5 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-xs text-[#fca5a5] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#ef4444] shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* 1. Nombre del Cliente */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                1. Nombre del Cliente *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#22C55E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="Ej. Manny Machado"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#22C55E] focus:outline-none"
                />
              </div>
            </div>

            {/* 2. WhatsApp del Cliente */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                2. WhatsApp del Cliente *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#22C55E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  placeholder="Ej. 8095550177"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#22C55E] focus:outline-none"
                />
              </div>
            </div>

            {/* 3. Barbero */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                3. Barbero Solicitado *
              </label>
              <select
                value={selectedBarberId}
                onChange={(e) => setSelectedBarberId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#22C55E] focus:outline-none"
              >
                {barbers.map((b) => {
                  const statusMeta = getBarberStatusBadge(b.status);
                  return (
                    <option key={b.id} value={b.id}>
                      Silla #0{b.chairNumber} · {b.name} [{statusMeta.label}]
                    </option>
                  );
                })}
              </select>
            </div>

            {/* 4. Servicio */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                4. Servicio ({activeService.durationMinutes} min) *
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#22C55E] focus:outline-none"
              >
                {services.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.name} — ${srv.priceUsd} USD ({srv.durationMinutes}m)
                  </option>
                ))}
              </select>
            </div>

            {/* 5. Día */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                5. Fecha de la Cita *
              </label>
              <select
                value={selectedDateIso}
                onChange={(e) => setSelectedDateIso(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#22C55E] focus:outline-none"
              >
                {calendarDays.map((day) => (
                  <option key={day.dateIso} value={day.dateIso}>
                    {day.fullLabel} ({day.dateIso})
                  </option>
                ))}
              </select>
            </div>

            {/* 6. Bloque Horario Libre */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                6. Hora Libre ({freeSlots.length} disponibles) *
              </label>
              <select
                value={selectedTimeSlot}
                onChange={(e) => setSelectedTimeSlot(e.target.value)}
                disabled={freeSlots.length === 0}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#22C55E] focus:outline-none disabled:opacity-50"
              >
                {freeSlots.length === 0 ? (
                  <option value="">
                    Sin bloques libres (Barbero en descanso o agenda llena)
                  </option>
                ) : (
                  freeSlots.map((slot) => (
                    <option key={slot.time} value={slot.time}>
                      {slot.time} - {slot.endTime} hrs (Libre)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || freeSlots.length === 0}
            className="w-full min-h-[54px] px-6 py-4 text-base font-bold bg-[#22C55E] text-[#0B0B0D] rounded-xl hover:bg-[#16A34A] transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xl disabled:opacity-40"
          >
            <PhoneCall className="w-5 h-5" />
            <span>
              📞 Registrar Cita Telefónica y Generar Confirmación WhatsApp
            </span>
          </button>
        </form>
      )}

      {/* =====================================================================
          FLUJO B: MODO CLIENTE ONLINE + CALENDARIO INTERACTIVO EN TIEMPO REAL
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Columna Izquierda (7 cols): Selección de Servicio + Barbero en Vivo */}
        <div className="lg:col-span-7 space-y-6">
          {/* Paso 1: Selecciona tu Servicio */}
          <div className="bg-[#16161A] border border-[#26262E] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F4F4F6] flex items-center gap-2">
                <Scissors className="w-4 h-4 text-[#D9A05B]" />
                <span>1. Selecciona el Servicio</span>
              </h3>
              <span className="text-xs font-mono-tabular text-[#D9A05B]">
                Bloqueo inteligente por duración
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {services.map((srv) => {
                const isSelected = srv.id === selectedServiceId;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => setSelectedServiceId(srv.id)}
                    className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0B0B0D] border-2 border-[#D9A05B] shadow-md'
                        : 'bg-[#0B0B0D]/60 border-[#26262E] hover:border-[#D9A05B]/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#A1A1AA]">
                        <span>{srv.category}</span>
                        <span className="text-[#D9A05B] font-bold">
                          ${srv.priceUsd} USD
                        </span>
                      </div>
                      <h4 className="font-display text-lg font-bold text-[#F4F4F6] mt-1">
                        {srv.name}
                      </h4>
                      <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2">
                        {srv.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#26262E] flex items-center justify-between text-xs font-mono-tabular">
                      <span className="text-[#D4D4D8] flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#D9A05B]" />
                        {srv.durationMinutes} min (
                        {Math.ceil(srv.durationMinutes / 30)}{' '}
                        {Math.ceil(srv.durationMinutes / 30) > 1
                          ? 'bloques'
                          : 'bloque'}
                        )
                      </span>
                      {isSelected && (
                        <span className="text-[#22C55E] font-semibold">
                          Activo ✓
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 2: Selecciona tu Barbero (Estado en Tiempo Real) */}
          <div className="bg-[#16161A] border border-[#26262E] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F4F4F6]">
                2. Elige tu Barbero (Disponibilidad en Vivo)
              </h3>
              <span className="text-xs text-[#A1A1AA]">
                Sincronizado con recepción
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {barbers.map((barber) => {
                const isSelected = barber.id === selectedBarberId;
                const statusBadge = getBarberStatusBadge(barber.status);

                return (
                  <button
                    key={barber.id}
                    type="button"
                    onClick={() => setSelectedBarberId(barber.id)}
                    className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0B0B0D] border-2 border-[#D9A05B] shadow-lg'
                        : 'bg-[#0B0B0D]/60 border-[#26262E] hover:border-[#D9A05B]/50'
                    }`}
                  >
                    <img
                      src={barber.avatarUrl}
                      alt={barber.name}
                      className="w-14 h-16 rounded-xl object-cover border border-[#26262E] shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono-tabular text-[#D9A05B] font-bold">
                          SILLA #0{barber.chairNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 ${statusBadge.badgeClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${statusBadge.dotClass}`}
                          />
                          {statusBadge.label}
                        </span>
                      </div>

                      <h4 className="font-display text-lg font-bold text-[#F4F4F6] truncate">
                        {barber.name}
                      </h4>
                      <p className="text-xs text-[#A1A1AA] line-clamp-1">
                        {barber.specialty}
                      </p>
                      <div className="text-[11px] font-mono-tabular text-[#71717A]">
                        Turno: {barber.workHours.start} - {barber.workHours.end} ·
                        Almuerzo: {barber.workHours.breakStart}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Columna Derecha (5 cols): Calendario 14 Días + Parrilla de Horas + Confirmación */}
        <div className="lg:col-span-5 bg-[#16161A] border border-[#26262E] rounded-2xl p-6 space-y-6">
          {/* Paso 3: Tira Semanal Táctil (Hoy, Mañana y próximos 14 días) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F4F4F6] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#D9A05B]" />
                <span>3. Fecha y Bloque Horario</span>
              </h3>
              <span className="text-xs font-mono-tabular text-[#D9A05B]">
                Próximos 14 días
              </span>
            </div>

            {/* Tira Horizontal Deslizable de 14 Días */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {calendarDays.map((day) => {
                const isSelected = day.dateIso === selectedDateIso;
                return (
                  <button
                    key={day.dateIso}
                    type="button"
                    onClick={() => setSelectedDateIso(day.dateIso)}
                    className={`min-w-[76px] p-2.5 rounded-xl border text-center transition-all shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] font-bold shadow-md'
                        : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:border-[#D9A05B]/50 hover:text-[#F4F4F6]'
                    }`}
                  >
                    <div className="text-[10px] uppercase tracking-wider font-semibold">
                      {day.shortWeekday}
                    </div>
                    <div className="font-mono-tabular text-lg font-bold leading-tight mt-0.5">
                      {day.dayNumber}
                    </div>
                    <div className="text-[10px] opacity-80">{day.monthShort}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Leyenda Visual de Estados del Calendario */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-[11px]">
            <span className="flex items-center gap-1.5 text-[#22C55E] font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" />
              Libre ({freeSlots.length})
            </span>
            <span className="flex items-center gap-1.5 text-[#F59E0B] font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" />
              Reservado
            </span>
            <span className="flex items-center gap-1.5 text-[#A1A1AA] font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#3F3F46]" />
              Bloqueado / Descanso
            </span>
          </div>

          {/* Parrilla de Bloques Horarios Calculados Dinámicamente */}
          <div className="space-y-2">
            <div className="text-xs text-[#A1A1AA] flex items-center justify-between">
              <span>
                Horarios para <strong className="text-[#F4F4F6]">{activeBarber.nickname}</strong>:
              </span>
              <span className="font-mono-tabular text-[#D9A05B]">
                Duración: {activeService.durationMinutes} min
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[270px] overflow-y-auto pr-1">
              {computedSlots.map((slot) => {
                const isSelected =
                  slot.status === 'libre' && slot.time === selectedTimeSlot;

                if (slot.status === 'libre') {
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => setSelectedTimeSlot(slot.time)}
                      className={`py-2.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#22C55E] text-[#0B0B0D] border-[#22C55E] font-bold shadow-md'
                          : 'bg-[#0B0B0D] text-[#22C55E] border-[#22C55E]/40 hover:bg-[#22C55E]/15'
                      }`}
                    >
                      <div className="font-mono-tabular text-xs font-bold">
                        {slot.time}
                      </div>
                      <div className="text-[10px] opacity-85">Libre</div>
                    </button>
                  );
                }

                if (slot.status === 'reservado') {
                  return (
                    <div
                      key={slot.time}
                      title={slot.reason}
                      className="py-2.5 px-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B] text-center opacity-80 cursor-not-allowed"
                    >
                      <div className="font-mono-tabular text-xs font-bold">
                        {slot.time}
                      </div>
                      <div className="text-[10px] truncate">Reservado</div>
                    </div>
                  );
                }

                return (
                  <div
                    key={slot.time}
                    title={slot.reason}
                    className="py-2.5 px-2 rounded-xl border border-[#27272A] bg-[#0B0B0D]/50 text-[#71717A] text-center opacity-60 cursor-not-allowed"
                  >
                    <div className="font-mono-tabular text-xs font-medium flex items-center justify-center gap-1">
                      <Lock className="w-2.5 h-2.5" />
                      <span>{slot.time}</span>
                    </div>
                    <div className="text-[10px] truncate">Bloqueado</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Formulario de Datos del Cliente (Modo Web) */}
          {bookingMode === 'web' && (
            <form
              onSubmit={handleConfirmBooking}
              className="pt-4 border-t border-[#26262E] space-y-4"
            >
              <h4 className="font-display text-lg font-semibold text-[#F4F4F6]">
                4. Tus Datos para Confirmación por WhatsApp
              </h4>

              {formError && (
                <div className="p-3 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-xs text-[#fca5a5] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[#ef4444] shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                  Nombre Completo *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#D9A05B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Ej. Fernando Tatis Jr."
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-[#0B0B0D] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                  Número de WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#D9A05B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    placeholder="Ej. 8095550123"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-[#0B0B0D] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !selectedTimeSlot}
                className="w-full min-h-[52px] px-6 py-3.5 text-sm font-bold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xl disabled:opacity-40"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {selectedTimeSlot
                    ? `Confirmar Turno (${selectedTimeSlot} hrs · $${activeService.priceUsd} USD)`
                    : 'Selecciona una hora libre'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
