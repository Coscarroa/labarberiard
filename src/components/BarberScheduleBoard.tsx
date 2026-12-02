/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  BellRing,
  Clock,
  PhoneCall,
  Globe,
  CheckCircle2,
  XCircle,
  Scissors,
  ExternalLink,
  Calendar,
  Sparkles,
  MessageSquare,
  Edit3,
} from 'lucide-react';
import {
  useBarberShop,
  buildWhatsAppNotificationLink,
} from '../context/BarberShopContext';
import {
  BarberAvailabilityStatus,
  Appointment,
} from '../types/booking';
import { SaveButton } from './ui/SaveButton';
import { useLanguage } from '../context/LanguageContext';

export const BarberScheduleBoard: React.FC = () => {
  const { t } = useLanguage();
  const {
    barbers,
    appointments,
    calendarDays,
    updateBarberStatus,
    triggerPreTurnWhatsAppReminder,
    updateAppointmentLifecycle,
  } = useBarberShop();

  const [editingBarberId, setEditingBarberId] = useState<string | null>(null);
  const [stationDrafts, setStationDrafts] = useState<
    Record<
      string,
      { name: string; specialty: string; startHour: string; endHour: string }
    >
  >({});

  const [selectedDateIso, setSelectedDateIso] = useState<string>(
    calendarDays[0]?.dateIso || new Date().toISOString().split('T')[0]
  );
  const [filterBarberId, setFilterBarberId] = useState<string>('ALL');
  const [activeWhatsAppPreview, setActiveWhatsAppPreview] = useState<{
    appointment: Appointment;
    whatsappUrl: string;
    formattedMessage: string;
  } | null>(null);

  const filteredAppointments = useMemo(() => {
    return appointments
      .filter((apt) => {
        const matchesDate = apt.date === selectedDateIso;
        const matchesBarber =
          filterBarberId === 'ALL' || apt.barberId === filterBarberId;
        return matchesDate && matchesBarber;
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [appointments, selectedDateIso, filterBarberId]);

  const handleSendPreTurnReminder = async (apt: Appointment) => {
    const res = await triggerPreTurnWhatsAppReminder(apt.id);
    if (res) {
      setActiveWhatsAppPreview({
        appointment: apt,
        whatsappUrl: res.whatsappUrl,
        formattedMessage: res.formattedMessage,
      });
    }
  };

  return (
    <div className="bg-[#0B0B0D] text-[#F4F4F6] rounded-3xl border border-[#26262E] p-5 sm:p-7 md:p-8 space-y-8 shadow-2xl">
      {/* =====================================================================
          CABECERA OPERATIVA DE BARBEROS Y RECEPCIÓN
         ===================================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#26262E]">
        <div>
          <div className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B]">
            TABLERO OPERATIVO EN TIEMPO REAL · PISO &amp; RECEPCIÓN
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#F4F4F6] mt-1">
            Control de Disponibilidad y Agenda Diaria
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Cambia tu estado con un clic (si pasas a <strong className="text-[#F4F4F6]">No Disponible / Descanso</strong> el calendario bloquea tus horas automáticamente) y envía recordatorios pre-turno por WhatsApp.
          </p>
        </div>

        {/* Filtro Rápido por Fecha */}
        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="w-4 h-4 text-[#D9A05B]" />
          <select
            value={selectedDateIso}
            onChange={(e) => setSelectedDateIso(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 text-xs font-semibold bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
          >
            {calendarDays.map((day) => (
              <option key={day.dateIso} value={day.dateIso}>
                {day.fullLabel} ({day.dateIso})
              </option>
            ))}
          </select>

          <select
            value={filterBarberId}
            onChange={(e) => setFilterBarberId(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 text-xs font-semibold bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
          >
            <option value="ALL">Todas las Sillas ({barbers.length})</option>
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>
                Silla #0{b.chairNumber} · {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* =====================================================================
          SECCIÓN 1: TARJETAS DE ESTADO DE BARBEROS EN VIVO (1-CLIC)
         ===================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {barbers.map((barber) => {
          const barberDayCount = appointments.filter(
            (a) =>
              a.barberId === barber.id &&
              a.date === selectedDateIso &&
              a.status !== 'cancelada'
          ).length;

          const statusOptions: Array<{
            value: BarberAvailabilityStatus;
            label: string;
            activeClass: string;
          }> = [
            {
              value: 'disponible',
              label: 'Disponible',
              activeClass: 'bg-[#22C55E] text-[#0B0B0D] border-[#22C55E] font-bold',
            },
            {
              value: 'en_corte',
              label: 'En Corte',
              activeClass: 'bg-[#F59E0B] text-[#0B0B0D] border-[#F59E0B] font-bold',
            },
            {
              value: 'descanso',
              label: 'Descanso',
              activeClass: 'bg-[#EF4444] text-[#F4F4F6] border-[#EF4444] font-bold',
            },
          ];

          const draft = stationDrafts[barber.id] || {
            name: barber.name,
            specialty: barber.specialty,
            startHour: barber.workHours.start,
            endHour: barber.workHours.end,
          };
          const isEditingThisBarber = editingBarberId === barber.id;

          return (
            <div
              key={barber.id}
              className="bg-[#16161A] border border-[#26262E] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3.5 min-w-0">
                  <img
                    src={barber.avatarUrl}
                    alt={draft.name}
                    className="w-12 h-14 rounded-xl object-cover border border-[#26262E] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-tabular text-[#D9A05B] font-bold">
                      SILLA #0{barber.chairNumber} · {barberDayCount} CITAS
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#F4F4F6] truncate">
                      {draft.name}
                    </h3>
                    <p className="text-[11px] text-[#A1A1AA] truncate">
                      {draft.specialty}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (isEditingThisBarber) {
                      setEditingBarberId(null);
                    } else {
                      setStationDrafts((prev) => ({
                        ...prev,
                        [barber.id]: {
                          name: draft.name,
                          specialty: draft.specialty,
                          startHour: draft.startHour,
                          endHour: draft.endHour,
                        },
                      }));
                      setEditingBarberId(barber.id);
                    }
                  }}
                  title="Editar estación"
                  className="p-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>

              {isEditingThisBarber && (
                <div className="p-3 rounded-xl bg-[#0B0B0D] border border-[#D9A05B]/40 space-y-2.5">
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) =>
                      setStationDrafts((prev) => ({
                        ...prev,
                        [barber.id]: { ...draft, name: e.target.value },
                      }))
                    }
                    placeholder="Nombre del barbero"
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-[#16161A] border border-[#26262E] rounded-lg text-[#F4F4F6]"
                  />
                  <input
                    type="text"
                    value={draft.specialty}
                    onChange={(e) =>
                      setStationDrafts((prev) => ({
                        ...prev,
                        [barber.id]: { ...draft, specialty: e.target.value },
                      }))
                    }
                    placeholder="Especialidad técnica"
                    className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-[#16161A] border border-[#26262E] rounded-lg text-[#F4F4F6]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      value={draft.startHour}
                      onChange={(e) =>
                        setStationDrafts((prev) => ({
                          ...prev,
                          [barber.id]: { ...draft, startHour: e.target.value },
                        }))
                      }
                      className="min-h-[36px] px-2.5 py-1 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-lg text-[#F4F4F6]"
                    />
                    <input
                      type="time"
                      value={draft.endHour}
                      onChange={(e) =>
                        setStationDrafts((prev) => ({
                          ...prev,
                          [barber.id]: { ...draft, endHour: e.target.value },
                        }))
                      }
                      className="min-h-[36px] px-2.5 py-1 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-lg text-[#F4F4F6]"
                    />
                  </div>
                  <SaveButton
                    label={t.saveSystem.saveChanges}
                    size="sm"
                    fullWidth
                    toastMessage={t.saveSystem.toastBarberSaved}
                    onSave={() => {
                      window.setTimeout(() => setEditingBarberId(null), 500);
                    }}
                  />
                </div>
              )}

              {/* Botonera 1-Clic de Estado */}
              <div className="grid grid-cols-3 gap-1.5">
                {statusOptions.map((opt) => {
                  const isCurrent = barber.status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateBarberStatus(barber.id, opt.value)}
                      className={`py-2 px-2 rounded-lg text-[11px] border transition-all cursor-pointer ${
                        isCurrent
                          ? opt.activeClass
                          : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* =====================================================================
          MODAL / PANEL DE ENVÍO DE RECORDATORIO PRE-TURNO (15 MIN ANTES)
         ===================================================================== */}
      {activeWhatsAppPreview && (
        <div className="p-6 rounded-2xl bg-[#16161A] border-2 border-[#D9A05B] space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BellRing className="w-5 h-5 text-[#D9A05B]" />
              <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                Recordatorio Pre-Turno Listo para {activeWhatsAppPreview.appointment.clientName}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveWhatsAppPreview(null)}
              className="text-xs text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
            >
              Cerrar ✕
            </button>
          </div>

          <pre className="p-4 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-xs text-[#D4D4D8] whitespace-pre-wrap font-sans">
            {activeWhatsAppPreview.formattedMessage}
          </pre>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <a
              href={activeWhatsAppPreview.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-6 py-3 text-xs font-bold bg-[#22C55E] text-[#0B0B0D] rounded-xl hover:bg-[#16A34A] flex items-center gap-2 shadow-lg"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Abrir WhatsApp y Enviar Aviso de 15 Minutos</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* =====================================================================
          SECCIÓN 2: LÍNEA DE TIEMPO DEL DÍA Y RECORDATORIOS WHATSAPP
         ===================================================================== */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl font-semibold text-[#F4F4F6]">
            Línea de Tiempo de Citas ({filteredAppointments.length})
          </h3>
          <span className="text-xs font-mono-tabular text-[#A1A1AA]">
            Fecha: {selectedDateIso}
          </span>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#16161A] border border-[#26262E] text-center space-y-2">
            <p className="font-display text-xl text-[#F4F4F6]">
              No hay citas registradas para este filtro
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Las reservas creadas online o desde recepción telefónica aparecerán aquí en tiempo real.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredAppointments.map((apt) => {
              const isCancelled = apt.status === 'cancelada';
              const isCompleted = apt.status === 'completada';
              const isInChair = apt.status === 'en_silla';

              const { whatsappWebUrl: directPreTurnUrl } =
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

              return (
                <article
                  key={apt.id}
                  className={`p-5 rounded-2xl border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${
                    isCancelled
                      ? 'bg-[#16161A]/40 border-[#27272A] opacity-55'
                      : isInChair
                      ? 'bg-[#16161A] border-2 border-[#D9A05B]'
                      : isCompleted
                      ? 'bg-[#16161A]/80 border-[#22C55E]/40'
                      : 'bg-[#16161A] border-[#26262E]'
                  }`}
                >
                  {/* Bloque Horario + Foto Adjunta IA + Datos del Cliente */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    {/* Indicador de Hora y Bloques Bloqueados */}
                    <div className="px-4 py-3 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-center min-w-[115px]">
                      <div className="font-mono-tabular text-lg font-bold text-[#D9A05B]">
                        {apt.time}
                      </div>
                      <div className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                        a {apt.endTime} ({apt.serviceDurationMinutes}m)
                      </div>
                      <div className="mt-1 text-[10px] font-mono-tabular text-[#22C55E]">
                        {apt.occupiedSlots.length}{' '}
                        {apt.occupiedSlots.length > 1 ? 'bloques' : 'bloque'}
                      </div>
                    </div>

                    {/* Miniatura de Corte Adjunto si viene del Try-On */}
                    {apt.attachedHaircut && (
                      <img
                        src={apt.attachedHaircut.previewImageUrl}
                        alt={apt.attachedHaircut.styleName}
                        title={`Referencia IA: ${apt.attachedHaircut.styleName}`}
                        className="w-14 h-16 rounded-xl object-cover border border-[#D9A05B] shrink-0"
                      />
                    )}

                    {/* Información del Cliente y Servicio */}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono-tabular font-bold text-[#D9A05B]">
                          #{apt.bookingCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                            apt.source === 'phone'
                              ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30'
                              : 'bg-[#D9A05B]/15 text-[#D9A05B] border border-[#D9A05B]/30'
                          }`}
                        >
                          {apt.source === 'phone' ? (
                            <>
                              <PhoneCall className="w-3 h-3" />
                              <span>Llamada Recepción</span>
                            </>
                          ) : (
                            <>
                              <Globe className="w-3 h-3" />
                              <span>Reserva Online</span>
                            </>
                          )}
                        </span>

                        {apt.attachedHaircut && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#D9A05B] text-[#0B0B0D] flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Ref IA: {apt.attachedHaircut.styleName}</span>
                          </span>
                        )}

                        <span className="px-2 py-0.5 rounded text-[10px] font-mono-tabular bg-[#0B0B0D] border border-[#26262E] text-[#A1A1AA]">
                          {apt.whatsappStatus === 'reminded'
                            ? '🔔 Recordatorio 15m enviado'
                            : '✅ Confirmado WA'}
                        </span>
                      </div>

                      <h4 className="font-display text-xl font-bold text-[#F4F4F6]">
                        {apt.clientName}{' '}
                        <span className="text-xs font-mono-tabular font-normal text-[#A1A1AA]">
                          (+{apt.clientPhone})
                        </span>
                      </h4>

                      <div className="text-xs text-[#D4D4D8] flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#D9A05B]">
                          Silla #0{apt.chairNumber} ({apt.barberName})
                        </span>
                        <span>·</span>
                        <span>{apt.serviceName}</span>
                        <span>·</span>
                        <span className="font-mono-tabular font-bold text-[#22C55E]">
                          ${apt.servicePriceUsd} USD
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Controles Operativos y Botón de Recordatorio Pre-Turno WhatsApp */}
                  {!isCancelled && (
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {/* Botón Principal: 🔔 Avisar turno por WhatsApp (15 min antes) */}
                      <a
                        href={directPreTurnUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleSendPreTurnReminder(apt)}
                        className="min-h-[42px] px-4 py-2 text-xs font-bold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-all flex items-center gap-2 shadow-md"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span>🔔 Avisar turno por WhatsApp</span>
                      </a>

                      {apt.status === 'confirmada' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateAppointmentLifecycle(apt.id, 'en_silla')
                          }
                          className="min-h-[42px] px-3.5 py-2 text-xs font-semibold bg-[#0B0B0D] text-[#F4F4F6] border border-[#26262E] rounded-xl hover:border-[#D9A05B] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Scissors className="w-3.5 h-3.5 text-[#D9A05B]" />
                          <span>Pasar a Silla</span>
                        </button>
                      )}

                      {apt.status !== 'completada' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateAppointmentLifecycle(apt.id, 'completada')
                          }
                          className="min-h-[42px] px-3.5 py-2 text-xs font-semibold bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40 rounded-xl hover:bg-[#22C55E]/25 flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Completar</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          updateAppointmentLifecycle(apt.id, 'cancelada')
                        }
                        title="Cancelar cita y liberar bloques horarios"
                        className="min-h-[42px] px-3 py-2 text-xs font-semibold bg-[#0B0B0D] text-[#EF4444] border border-[#EF4444]/30 rounded-xl hover:bg-[#EF4444]/10 flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Liberar</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
