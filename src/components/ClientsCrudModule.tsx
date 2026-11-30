/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo Centralizado de CRUD de Clientes (Conectado al Login OTP WhatsApp).
 * - Modo `admin` (AdminBarberia · Pestaña "👥 Clientes CRUD"):
 *   Buscador por nombre o teléfono, Crear, Editar, Ajustar Puntos y Eliminar clientes.
 * - Modo `barber` (Operación en Silla):
 *   Botón "➕ Registrar Nuevo Cliente" y botón "✏️ Actualizar Ficha Técnica / Sumar Puntos"
 *   + validación de cupones canjeados y configuración de cuentas 1099 del barbero.
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Edit3,
  Trash2,
  Crown,
  Scissors,
  CheckCircle2,
  Plus,
  Minus,
  Ticket,
  DollarSign,
  X,
  Save,
  QrCode,
} from 'lucide-react';
import {
  BarberDirectTipConfig1099,
  ClientTechnicalHairSpec,
  STORAGE_KEYS_1099,
} from '../types/operations1099';
import {
  COUNTRY_CODES,
  FADE_OPTIONS,
  GUARD_OPTIONS,
  INITIAL_BARBER_TIPS_1099,
  LINEUP_BEARD_OPTIONS,
  TOP_WORK_OPTIONS,
  getClientVipLevel,
  normalizePhoneDigits,
  phonesMatch,
} from '../utils/clientDirectoryStore';

export interface ClientsCrudChairRef {
  id: string;
  number: number;
  barberName: string;
  nickname: string;
}

export interface ClientsCrudModuleProps {
  mode: 'admin' | 'barber';
  chairs: ClientsCrudChairRef[];
  clients: ClientTechnicalHairSpec[];
  onCreateClient: (newClient: ClientTechnicalHairSpec) => void;
  onUpdateClient: (updatedClient: ClientTechnicalHairSpec) => void;
  onDeleteClient?: (clientId: string) => void;
  activeBarberChairId?: string;
  activeBarberName?: string;
  selectedClientNameFocus?: string | null;
  selectedClientIdFocus?: string | null;
  selectedClientFocusNonce?: number;
  onOpenQuickScan?: () => void;
}

export const ClientsCrudModule: React.FC<ClientsCrudModuleProps> = ({
  mode,
  chairs,
  clients,
  onCreateClient,
  onUpdateClient,
  onDeleteClient,
  activeBarberChairId,
  activeBarberName,
  selectedClientNameFocus,
  selectedClientIdFocus,
  selectedClientFocusNonce,
  onOpenQuickScan,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Modo Barbero: alternar entre "Registrar Nuevo Cliente" y "Actualizar Ficha / Sumar Puntos"
  const [barberPanelMode, setBarberPanelMode] = useState<
    'none' | 'create' | 'edit_spec' | 'tips_config'
  >('edit_spec');

  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [isVisuallyFocused, setIsVisuallyFocused] = useState(false);
  const technicalCardRef = useRef<HTMLDivElement | null>(null);
  const clientItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const focusTimeoutRef = useRef<number | null>(null);

  const [formState, setFormState] = useState({
    clientName: '',
    countryCode: '1',
    clientPhone: '',
    pointsBalance: '100',
    preferredBarberChairId: activeBarberChairId || chairs[0]?.id || 'chair-1',
    fadeType: FADE_OPTIONS[0],
    sideGuardNumber: GUARD_OPTIONS[0],
    topWorkStyle: TOP_WORK_OPTIONS[0],
    lineupAndBeardStyle: LINEUP_BEARD_OPTIONS[0],
    specialNotes: '',
  });

  // Registro rápido de corte completado al sumar puntos (Modo Barbero)
  const [completedServiceName, setCompletedServiceName] = useState(
    'Corte + Barba Imperial (Toalla Caliente)'
  );
  const [completedServicePrice, setCompletedServicePrice] = useState('40');

  // Configuración de cuentas directas 1099 del barbero
  const [barberTipConfigs, setBarberTipConfigs] = useState<
    BarberDirectTipConfig1099[]
  >(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS_1099.BARBER_TIPS_1099);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_BARBER_TIPS_1099;
  });

  const triggerVisualFocusOnClient = (clientId: string) => {
    setSearchQuery('');
    setIsVisuallyFocused(true);
    if (focusTimeoutRef.current !== null) {
      window.clearTimeout(focusTimeoutRef.current);
    }
    focusTimeoutRef.current = window.setTimeout(() => {
      setIsVisuallyFocused(false);
    }, 3600);

    window.setTimeout(() => {
      const listItemEl = clientItemRefs.current[clientId];
      if (listItemEl) {
        listItemEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      if (technicalCardRef.current) {
        technicalCardRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (focusTimeoutRef.current !== null) {
        window.clearTimeout(focusTimeoutRef.current);
      }
    };
  }, []);

  // Si se escaneó un QR de cliente por ID, abrir automáticamente su perfil/ficha con scroll suave y focus visual
  useEffect(() => {
    if (!selectedClientIdFocus) return;
    const match = clients.find((c) => c.id === selectedClientIdFocus);
    if (match) {
      loadClientIntoForm(match);
      if (mode === 'barber') setBarberPanelMode('edit_spec');
      setFeedback({
        type: 'success',
        message: `Ficha enfocada vía Quick Scan QR: ${match.clientName} (${match.vipCode} · ${match.pointsBalance} pts).`,
      });
      triggerVisualFocusOnClient(match.id);
    }
  }, [selectedClientIdFocus, selectedClientFocusNonce, clients, mode]);

  // Si en modo barbero se tocó "Ver Ficha Técnica Capilar" en una cita, seleccionar y enfocar ese cliente
  useEffect(() => {
    if (!selectedClientNameFocus) return;
    const match = clients.find((c) =>
      c.clientName.toLowerCase().includes(selectedClientNameFocus.toLowerCase())
    );
    if (match) {
      loadClientIntoForm(match);
      if (mode === 'barber') setBarberPanelMode('edit_spec');
      triggerVisualFocusOnClient(match.id);
    }
  }, [selectedClientNameFocus, clients, mode]);

  // En modo barbero, inicializar con el primer cliente al abrir edit_spec si ninguno está seleccionado
  useEffect(() => {
    if (
      mode === 'barber' &&
      barberPanelMode === 'edit_spec' &&
      !editingClientId &&
      clients.length > 0
    ) {
      loadClientIntoForm(clients[0]);
    }
  }, [mode, barberPanelMode, editingClientId, clients]);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4500);
  };

  const resetFormForCreate = () => {
    setEditingClientId(null);
    setFormState({
      clientName: '',
      countryCode: '1',
      clientPhone: '',
      pointsBalance: '100',
      preferredBarberChairId: activeBarberChairId || chairs[0]?.id || 'chair-1',
      fadeType: FADE_OPTIONS[0],
      sideGuardNumber: GUARD_OPTIONS[0],
      topWorkStyle: TOP_WORK_OPTIONS[0],
      lineupAndBeardStyle: LINEUP_BEARD_OPTIONS[0],
      specialNotes: '',
    });
  };

  const loadClientIntoForm = (client: ClientTechnicalHairSpec) => {
    setEditingClientId(client.id);
    setFormState({
      clientName: client.clientName,
      countryCode: '1',
      clientPhone: client.clientPhone,
      pointsBalance: String(client.pointsBalance),
      preferredBarberChairId:
        client.preferredBarberChairId || chairs[0]?.id || 'chair-1',
      fadeType: client.fadeType,
      sideGuardNumber: client.sideGuardNumber,
      topWorkStyle: client.topWorkStyle,
      lineupAndBeardStyle: client.lineupAndBeardStyle,
      specialNotes: client.specialNotes,
    });
  };

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clients;
    const qDigits = q.replace(/[^\d]/g, '');
    return clients.filter(
      (c) =>
        c.clientName.toLowerCase().includes(q) ||
        c.clientPhone.toLowerCase().includes(q) ||
        c.vipCode.toLowerCase().includes(q) ||
        (qDigits.length >= 3 && c.normalizedPhone.includes(qDigits))
    );
  }, [clients, searchQuery]);

  const handleSubmitClientForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formState.clientName.trim();
    const normalizedPhone = normalizePhoneDigits(
      formState.clientPhone,
      formState.clientPhone.trim().startsWith('+') ? '' : formState.countryCode
    );

    if (cleanName.length < 2) {
      showNotice('error', 'Ingresa el nombre completo del cliente.');
      return;
    }
    if (normalizedPhone.length < 8) {
      showNotice(
        'error',
        'Ingresa un teléfono WhatsApp válido (mínimo 8 dígitos).'
      );
      return;
    }

    const duplicate = clients.find(
      (c) =>
        c.id !== editingClientId &&
        phonesMatch(c.normalizedPhone, normalizedPhone)
    );
    if (duplicate) {
      showNotice(
        'error',
        `El teléfono ingresado ya pertenece al cliente ${duplicate.clientName}. Cada teléfono es clave única de acceso OTP.`
      );
      return;
    }

    const parsedPoints = Math.max(
      0,
      parseInt(formState.pointsBalance || '0', 10) || 0
    );
    const editorLabel =
      mode === 'admin'
        ? 'AdminBarberia'
        : activeBarberName || 'Barbero en Turno';

    if (editingClientId) {
      const existing = clients.find((c) => c.id === editingClientId);
      if (!existing) return;
      onUpdateClient({
        ...existing,
        clientName: cleanName,
        clientPhone: formState.clientPhone.trim(),
        normalizedPhone,
        pointsBalance: parsedPoints,
        preferredBarberChairId: formState.preferredBarberChairId,
        fadeType: formState.fadeType,
        sideGuardNumber: formState.sideGuardNumber,
        topWorkStyle: formState.topWorkStyle,
        lineupAndBeardStyle: formState.lineupAndBeardStyle,
        specialNotes: formState.specialNotes.trim(),
        lastUpdatedDate: new Date().toISOString().slice(0, 10),
        lastUpdatedBy: editorLabel,
      });
      showNotice(
        'success',
        `✅ Perfil y ficha técnica de ${cleanName} actualizados correctamente.`
      );
      if (mode === 'admin') resetFormForCreate();
    } else {
      const displayPhone = formState.clientPhone.trim().startsWith('+')
        ? formState.clientPhone.trim()
        : `+${formState.countryCode} ${formState.clientPhone.trim()}`;

      const newClient: ClientTechnicalHairSpec = {
        id: `spec-${Date.now()}`,
        clientName: cleanName,
        clientPhone: displayPhone,
        normalizedPhone,
        vipCode: `VIP-PATRON-${Math.floor(1000 + Math.random() * 9000)}`,
        pointsBalance: parsedPoints,
        fadeType: formState.fadeType,
        sideGuardNumber: formState.sideGuardNumber,
        topWorkStyle: formState.topWorkStyle,
        lineupAndBeardStyle: formState.lineupAndBeardStyle,
        specialNotes:
          formState.specialNotes.trim() ||
          'Cliente registrado en silla. Listo para acceso OTP por WhatsApp.',
        referencePhotoUrl:
          'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=700&q=85',
        referenceStyleName: formState.fadeType.split('(')[0].trim(),
        preferredBarberChairId: formState.preferredBarberChairId,
        lastUpdatedDate: new Date().toISOString().slice(0, 10),
        lastUpdatedBy: editorLabel,
        haircutHistory: [],
        redeemedCoupons: [],
      };
      onCreateClient(newClient);
      showNotice(
        'success',
        `✅ Cliente ${cleanName} registrado. Ya puede iniciar sesión con su WhatsApp y código OTP en "Mi Ficha".`
      );
      if (mode === 'barber') {
        loadClientIntoForm(newClient);
        setBarberPanelMode('edit_spec');
      } else {
        resetFormForCreate();
      }
    }
  };

  const handleQuickAdjustPoints = (
    client: ClientTechnicalHairSpec,
    delta: number,
    recordHaircutInHistory = false
  ) => {
    const nextBalance = Math.max(0, client.pointsBalance + delta);
    const updatedHistory = recordHaircutInHistory
      ? [
          {
            id: `hc-${Date.now()}`,
            date: new Date().toISOString().slice(0, 10),
            serviceName: completedServiceName,
            barberName:
              activeBarberName ||
              chairs.find((c) => c.id === client.preferredBarberChairId)
                ?.barberName ||
              'Barbero en Turno',
            priceUsd: Number(completedServicePrice) || 35,
            notes: `${client.fadeType} · ${client.sideGuardNumber}`,
          },
          ...(client.haircutHistory || []),
        ]
      : client.haircutHistory || [];

    const updatedClient: ClientTechnicalHairSpec = {
      ...client,
      pointsBalance: nextBalance,
      haircutHistory: updatedHistory,
      lastUpdatedDate: new Date().toISOString().slice(0, 10),
      lastUpdatedBy:
        mode === 'admin'
          ? 'AdminBarberia'
          : activeBarberName || 'Barbero en Turno',
    };

    onUpdateClient(updatedClient);
    if (editingClientId === client.id) {
      setFormState((prev) => ({ ...prev, pointsBalance: String(nextBalance) }));
    }
    showNotice(
      'success',
      delta >= 0
        ? `⭐ +${delta} pts acreditados a ${client.clientName} (Saldo: ${nextBalance} pts).`
        : `📉 ${delta} pts ajustados a ${client.clientName} (Saldo: ${nextBalance} pts).`
    );
  };

  const handleMarkCouponUsed = (
    client: ClientTechnicalHairSpec,
    couponId: string
  ) => {
    onUpdateClient({
      ...client,
      redeemedCoupons: (client.redeemedCoupons || []).map((c) =>
        c.id === couponId ? { ...c, status: 'usado' } : c
      ),
    });
    showNotice('success', `✅ Cupón validado y marcado como usado en silla.`);
  };

  const handleSaveBarberTipAccount = (
    chairId: string,
    field: 'cashAppTag' | 'venmoHandle' | 'zelleContact',
    value: string
  ) => {
    const updated = barberTipConfigs.map((cfg) =>
      cfg.chairId === chairId ? { ...cfg, [field]: value } : cfg
    );
    setBarberTipConfigs(updated);
    try {
      localStorage.setItem(
        STORAGE_KEYS_1099.BARBER_TIPS_1099,
        JSON.stringify(updated)
      );
      window.dispatchEvent(new Event('barber-tips-1099-updated'));
    } catch {}
  };

  const currentEditedClient = useMemo(
    () => clients.find((c) => c.id === editingClientId) || null,
    [clients, editingClientId]
  );

  // =========================================================================
  // VISTA MODO BARBERO (OPERACIÓN EN SILLA)
  // =========================================================================
  if (mode === 'barber') {
    const myTipConfig =
      barberTipConfigs.find((b) => b.chairId === activeBarberChairId) ||
      barberTipConfigs[0];

    return (
      <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-5 sm:p-6 md:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div>
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
              OPERACIÓN EN SILLA · BASE CENTRAL DE CLIENTES ({clients.length})
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6] mt-1">
              Clientes en Silla, Ficha Técnica &amp; Puntos VIP
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenQuickScan && (
              <button
                type="button"
                onClick={onOpenQuickScan}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg transition-colors"
              >
                <QrCode className="w-4 h-4" />
                <span>Quick Scan QR</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                resetFormForCreate();
                setBarberPanelMode('create');
              }}
              className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                barberPanelMode === 'create'
                  ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-lg'
                  : 'bg-[#0B0B0D] border border-[#D9A05B]/60 text-[#D9A05B] hover:bg-[#D9A05B] hover:text-[#0B0B0D]'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>➕ Registrar Nuevo Cliente</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!editingClientId && clients[0]) {
                  loadClientIntoForm(clients[0]);
                }
                setBarberPanelMode('edit_spec');
              }}
              className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                barberPanelMode === 'edit_spec'
                  ? 'bg-[#22C55E] text-[#0B0B0D] shadow-lg'
                  : 'bg-[#0B0B0D] border border-[#22C55E]/50 text-[#22C55E] hover:bg-[#22C55E] hover:text-[#0B0B0D]'
              }`}
            >
              <Edit3 className="w-4 h-4" />
              <span>✏️ Actualizar Ficha Técnica / Sumar Puntos</span>
            </button>

            <button
              type="button"
              onClick={() => setBarberPanelMode('tips_config')}
              className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                barberPanelMode === 'tips_config'
                  ? 'bg-[#D9A05B] text-[#0B0B0D]'
                  : 'bg-[#0B0B0D] border border-[#26262E] text-[#A1A1AA] hover:text-[#F4F4F6]'
              }`}
            >
              <DollarSign className="w-4 h-4 text-[#22C55E]" />
              <span>Mis Cuentas Propinas 1099</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="alert"
            className={`p-3.5 rounded-xl text-xs sm:text-sm font-semibold border ${
              feedback.type === 'success'
                ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#22C55E]'
                : 'bg-[#ef4444]/15 border-[#ef4444]/50 text-[#fca5a5]'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* PANEL 1 BARBERO: REGISTRAR NUEVO CLIENTE EN SEGUNDOS */}
        {barberPanelMode === 'create' && (
          <form
            onSubmit={handleSubmitClientForm}
            className="p-5 sm:p-6 rounded-2xl bg-[#0B0B0D] border-2 border-[#D9A05B] space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#26262E]">
              <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                Alta Rápida de Cliente en Silla (Acceso OTP Inmediato)
              </h3>
              <button
                type="button"
                onClick={() => setBarberPanelMode('edit_spec')}
                className="text-xs text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Kevin Almonte"
                  value={formState.clientName}
                  onChange={(e) =>
                    setFormState({ ...formState, clientName: e.target.value })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  WhatsApp (Clave OTP) *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ej. +1 570 555 0180"
                  value={formState.clientPhone}
                  onChange={(e) =>
                    setFormState({ ...formState, clientPhone: e.target.value })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-sm font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Degradado Inicial
                </label>
                <select
                  value={formState.fadeType}
                  onChange={(e) =>
                    setFormState({ ...formState, fadeType: e.target.value })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                >
                  {FADE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Guía / Peine Lateral
                </label>
                <select
                  value={formState.sideGuardNumber}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      sideGuardNumber: e.target.value,
                    })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                >
                  {GUARD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Notas Técnicas en Silla
                </label>
                <input
                  type="text"
                  placeholder="Ej. Remolino atrás, prefiere cerquillo natural..."
                  value={formState.specialNotes}
                  onChange={(e) =>
                    setFormState({ ...formState, specialNotes: e.target.value })
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Guardar Nuevo Cliente (+100 pts de Bienvenida)</span>
            </button>
          </form>
        )}

        {/* PANEL 2 BARBERO: ACTUALIZAR FICHA TÉCNICA + SUMAR PUNTOS + VALIDAR CUPÓN */}
        {barberPanelMode === 'edit_spec' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Buscador y Selector de Cliente (Solo Staff Autenticado) */}
            <div className="lg:col-span-4 bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar cliente por nombre o teléfono..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                />
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {filteredClients.map((client) => {
                  const isSelected = editingClientId === client.id;
                  const vip = getClientVipLevel(client.pointsBalance);
                  return (
                    <button
                      key={client.id}
                      ref={(el) => {
                        clientItemRefs.current[client.id] = el;
                      }}
                      type="button"
                      onClick={() => loadClientIntoForm(client)}
                      className={`w-full p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected && isVisuallyFocused
                          ? 'bg-[#22C55E]/20 border-[#22C55E] ring-2 ring-[#22C55E]/60 shadow-[0_0_20px_rgba(34,197,94,0.3)]'
                          : isSelected
                          ? 'bg-[#D9A05B]/15 border-[#D9A05B]'
                          : 'bg-[#16161A] border-[#26262E] hover:border-[#D9A05B]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#F4F4F6] truncate">
                          {client.clientName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#0B0B0D] font-mono-tabular text-[10px] font-bold text-[#D9A05B]">
                          {client.pointsBalance} pts
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#A1A1AA] mt-0.5">
                        {client.clientPhone} · {vip.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editor de Ficha Técnica & Terminal de Puntos tras Completar Corte */}
            {currentEditedClient && (
              <div
                ref={technicalCardRef}
                tabIndex={-1}
                className={`lg:col-span-8 space-y-5 rounded-3xl transition-all duration-500 outline-none ${
                  isVisuallyFocused
                    ? 'p-2 sm:p-3 bg-[#22C55E]/10 ring-2 ring-[#22C55E] shadow-[0_0_36px_rgba(34,197,94,0.32)]'
                    : ''
                }`}
              >
                {isVisuallyFocused && (
                  <div className="px-4 py-2 rounded-xl bg-[#22C55E] text-[#0B0B0D] text-xs font-mono-tabular font-bold flex items-center justify-between gap-2 animate-pulse">
                    <span>
                      ENFOQUE AUTOMÁTICO QR · FICHA TÉCNICA CARGADA:{' '}
                      {currentEditedClient.clientName.toUpperCase()}
                    </span>
                    <span>{currentEditedClient.vipCode}</span>
                  </div>
                )}

                {/* Bloque Rápido: Sumar Puntos tras Completar Corte & Validar Cupones */}
                <div className="p-5 rounded-2xl bg-[#0B0B0D] border border-[#22C55E]/40 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono-tabular uppercase font-bold text-[#22C55E]">
                        COMPLETAR CORTE &amp; SUMAR PUNTOS VIP
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#F4F4F6]">
                        {currentEditedClient.clientName} ·{' '}
                        <span className="text-[#D9A05B]">
                          {currentEditedClient.pointsBalance} pts
                        </span>
                      </h3>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-[#D9A05B]/15 border border-[#D9A05B]/40 font-mono-tabular text-xs font-bold text-[#D9A05B]">
                      {currentEditedClient.vipCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={completedServiceName}
                      onChange={(e) => setCompletedServiceName(e.target.value)}
                      placeholder="Servicio realizado"
                      className="sm:col-span-2 min-h-[44px] px-3 py-2 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                    />
                    <input
                      type="number"
                      min="1"
                      value={completedServicePrice}
                      onChange={(e) => setCompletedServicePrice(e.target.value)}
                      placeholder="Precio $ USD"
                      className="min-h-[44px] px-3 py-2 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickAdjustPoints(currentEditedClient, 100, true)
                      }
                      className="min-h-[46px] px-3 py-2 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0B0D] text-xs font-bold cursor-pointer"
                    >
                      +100 pts · Corte Completado
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickAdjustPoints(currentEditedClient, 150, true)
                      }
                      className="min-h-[46px] px-3 py-2 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold cursor-pointer"
                    >
                      +150 pts · Combo VIP
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickAdjustPoints(currentEditedClient, 50, false)
                      }
                      className="min-h-[46px] px-3 py-2 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-[#F4F4F6] text-xs font-bold cursor-pointer"
                    >
                      +50 pts · Referido
                    </button>
                  </div>

                  {/* Cupones Digitales Activos del Cliente para Validar en Silla */}
                  {(currentEditedClient.redeemedCoupons || []).filter(
                    (c) => c.status === 'activo'
                  ).length > 0 && (
                    <div className="pt-3 border-t border-[#26262E] space-y-2">
                      <div className="text-[11px] font-mono-tabular uppercase font-bold text-[#D9A05B] flex items-center gap-1.5">
                        <Ticket className="w-3.5 h-3.5" />
                        <span>CUPONES ACTIVOS DEL CLIENTE PARA APLICAR:</span>
                      </div>
                      {currentEditedClient.redeemedCoupons
                        .filter((c) => c.status === 'activo')
                        .map((cpn) => (
                          <div
                            key={cpn.id}
                            className="p-3 rounded-xl bg-[#16161A] border border-[#D9A05B]/40 flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <strong className="text-[#F4F4F6]">
                                {cpn.rewardTitle}
                              </strong>{' '}
                              <span className="font-mono-tabular text-[#D9A05B]">
                                ({cpn.code})
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleMarkCouponUsed(
                                  currentEditedClient,
                                  cpn.id
                                )
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#22C55E] text-[#0B0B0D] font-bold cursor-pointer"
                            >
                              Validar en Silla
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Formulario de Actualización de Ficha Técnica */}
                <form
                  onSubmit={handleSubmitClientForm}
                  className="p-5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                        Tipo de Degradado
                      </label>
                      <select
                        value={formState.fadeType}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            fadeType: e.target.value,
                          })
                        }
                        className="w-full min-h-[46px] px-3 py-2 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                      >
                        {FADE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                        Número de Guía Lateral
                      </label>
                      <select
                        value={formState.sideGuardNumber}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            sideGuardNumber: e.target.value,
                          })
                        }
                        className="w-full min-h-[46px] px-3 py-2 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                      >
                        {GUARD_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                        Trabajo Superior (Tijera / Textura)
                      </label>
                      <select
                        value={formState.topWorkStyle}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            topWorkStyle: e.target.value,
                          })
                        }
                        className="w-full min-h-[46px] px-3 py-2 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                      >
                        {TOP_WORK_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                        Cerquillo &amp; Barba
                      </label>
                      <select
                        value={formState.lineupAndBeardStyle}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            lineupAndBeardStyle: e.target.value,
                          })
                        }
                        className="w-full min-h-[46px] px-3 py-2 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                      >
                        {LINEUP_BEARD_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                      Notas Especiales del Barbero
                    </label>
                    <textarea
                      rows={2}
                      value={formState.specialNotes}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          specialNotes: e.target.value,
                        })
                      }
                      className="w-full p-3 text-xs bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Guardar Ficha Técnica Actualizada</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* PANEL 3 BARBERO: CONFIGURAR CUENTAS PERSONALES DE PROPINAS 1099 */}
        {barberPanelMode === 'tips_config' && myTipConfig && (
          <div className="p-5 rounded-2xl bg-[#0B0B0D] border border-[#22C55E]/40 space-y-4">
            <div className="text-xs font-mono-tabular uppercase font-bold text-[#22C55E]">
              CUENTAS PERSONALES DE PROPINA DIRECTA 1099 · {myTipConfig.barberName}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">
                  CashApp ($cashtag)
                </label>
                <input
                  type="text"
                  value={myTipConfig.cashAppTag}
                  onChange={(e) =>
                    handleSaveBarberTipAccount(
                      myTipConfig.chairId,
                      'cashAppTag',
                      e.target.value
                    )
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">
                  Venmo (@usuario)
                </label>
                <input
                  type="text"
                  value={myTipConfig.venmoHandle}
                  onChange={(e) =>
                    handleSaveBarberTipAccount(
                      myTipConfig.chairId,
                      'venmoHandle',
                      e.target.value
                    )
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">
                  Zelle Directo (Email / Teléfono)
                </label>
                <input
                  type="text"
                  value={myTipConfig.zelleContact}
                  onChange={(e) =>
                    handleSaveBarberTipAccount(
                      myTipConfig.chairId,
                      'zelleContact',
                      e.target.value
                    )
                  }
                  className="w-full min-h-[46px] px-3.5 py-2 text-xs font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6]"
                />
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  // =========================================================================
  // VISTA MODO ADMIN ("👥 CLIENTES CRUD" EN PORTAL RBAC ADMINBARBERIA)
  // =========================================================================
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Formulario Crear / Editar Cliente (5 cols) */}
      <div
        ref={technicalCardRef}
        tabIndex={-1}
        className={`lg:col-span-5 bg-[#16161A] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 transition-all duration-500 outline-none ${
          isVisuallyFocused
            ? 'border-2 border-[#22C55E] ring-2 ring-[#22C55E]/60 shadow-[0_0_36px_rgba(34,197,94,0.3)]'
            : 'border border-[#26262E]'
        }`}
      >
        {isVisuallyFocused && editingClientId && (
          <div className="px-3.5 py-2 rounded-xl bg-[#22C55E] text-[#0B0B0D] text-[11px] font-mono-tabular font-bold animate-pulse">
            ENFOQUE AUTOMÁTICO QR · PERFIL DE {formState.clientName.toUpperCase()}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#26262E]">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-[#D9A05B]" />
            <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
              {editingClientId ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onOpenQuickScan && (
              <button
                type="button"
                onClick={onOpenQuickScan}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#D9A05B]/15 border border-[#D9A05B]/50 hover:bg-[#D9A05B] text-[#D9A05B] hover:text-[#0B0B0D] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Quick Scan QR</span>
              </button>
            )}
            {editingClientId && (
              <button
                type="button"
                onClick={resetFormForCreate}
                className="text-xs text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div
            role="alert"
            className={`p-3.5 rounded-xl text-xs border ${
              feedback.type === 'success'
                ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
                : 'bg-[#ef4444]/15 border-[#ef4444]/40 text-[#fca5a5]'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <form onSubmit={handleSubmitClientForm} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
              Nombre Completo *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Mateo Ventura"
              value={formState.clientName}
              onChange={(e) =>
                setFormState({ ...formState, clientName: e.target.value })
              }
              className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                WhatsApp (Clave Única OTP) *
              </label>
              <input
                type="tel"
                required
                placeholder="+1 (570) 555-0164"
                value={formState.clientPhone}
                onChange={(e) =>
                  setFormState({ ...formState, clientPhone: e.target.value })
                }
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Saldo de Puntos VIP
              </label>
              <input
                type="number"
                min="0"
                step="10"
                value={formState.pointsBalance}
                onChange={(e) =>
                  setFormState({ ...formState, pointsBalance: e.target.value })
                }
                className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#D9A05B] font-bold focus:border-[#D9A05B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
              Barbero Preferido
            </label>
            <select
              value={formState.preferredBarberChairId}
              onChange={(e) =>
                setFormState({
                  ...formState,
                  preferredBarberChairId: e.target.value,
                })
              }
              className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
            >
              {chairs.map((c) => (
                <option key={c.id} value={c.id}>
                  Silla #0{c.number} · {c.barberName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                Degradado (Fade)
              </label>
              <select
                value={formState.fadeType}
                onChange={(e) =>
                  setFormState({ ...formState, fadeType: e.target.value })
                }
                className="w-full min-h-[46px] px-3 py-2 text-xs bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
              >
                {FADE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                Guía / Peine Lateral
              </label>
              <select
                value={formState.sideGuardNumber}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    sideGuardNumber: e.target.value,
                  })
                }
                className="w-full min-h-[46px] px-3 py-2 text-xs bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
              >
                {GUARD_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
              Notas de Ficha Técnica Capilar
            </label>
            <textarea
              rows={2}
              placeholder="Remolinos, piel sensible, preferencias de barba o productos..."
              value={formState.specialNotes}
              onChange={(e) =>
                setFormState({ ...formState, specialNotes: e.target.value })
              }
              className="w-full p-3 text-xs bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6]"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[50px] py-3 px-5 text-xs sm:text-sm font-bold bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] rounded-xl cursor-pointer transition-colors shadow-lg"
          >
            {editingClientId
              ? 'Guardar Cambios del Cliente'
              : '+ Crear Cliente en Base Central'}
          </button>
        </form>
      </div>

      {/* Directorio y Buscador de Clientes CRUD (7 cols) */}
      <div className="lg:col-span-7 bg-[#16161A] border border-[#26262E] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#26262E]">
          <div>
            <span className="text-xs font-mono-tabular uppercase text-[#D9A05B] font-bold">
              BASE CENTRAL SINCRONIZADA CON LOGIN OTP WHATSAPP
            </span>
            <h2 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
              👥 Clientes Registrados ({filteredClients.length})
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nombre o teléfono..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-xs bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
          {filteredClients.map((client) => {
            const vip = getClientVipLevel(client.pointsBalance);
            const prefBarber = chairs.find(
              (c) => c.id === client.preferredBarberChairId
            );

            return (
              <article
                key={client.id}
                className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B]/40 transition-colors space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-[#F4F4F6]">
                        {client.clientName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#D9A05B]/15 border border-[#D9A05B]/40 font-mono-tabular text-[10px] font-bold text-[#D9A05B]">
                        {vip.name.toUpperCase()} · {client.pointsBalance} PTS
                      </span>
                    </div>
                    <div className="text-xs font-mono-tabular text-[#22C55E]">
                      WhatsApp: {client.clientPhone} · QR: {client.vipCode}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">
                      Barbero preferido:{' '}
                      <strong className="text-[#F4F4F6]">
                        {prefBarber ? prefBarber.barberName : 'Cualquiera'}
                      </strong>
                    </div>
                  </div>

                  {/* Controles rápidos de Puntos + Editar + Eliminar */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustPoints(client, 100)}
                      className="min-h-[38px] px-2.5 py-1 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 hover:bg-[#22C55E] hover:text-[#0B0B0D] text-[#22C55E] text-[11px] font-mono-tabular font-bold flex items-center gap-1 cursor-pointer"
                      title="Sumar +100 pts"
                    >
                      <Plus className="w-3 h-3" />
                      <span>100 pts</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustPoints(client, -100)}
                      className="min-h-[38px] px-2.5 py-1 rounded-lg bg-[#16161A] border border-[#26262E] hover:border-[#f59e0b] text-[#f59e0b] text-[11px] font-mono-tabular font-bold flex items-center gap-1 cursor-pointer"
                      title="Restar 100 pts"
                    >
                      <Minus className="w-3 h-3" />
                      <span>100</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => loadClientIntoForm(client)}
                      className="min-h-[38px] min-w-[38px] p-2 rounded-lg bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
                      title="Editar cliente y ficha técnica"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {onDeleteClient && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteClient(client.id);
                          if (editingClientId === client.id) {
                            resetFormForCreate();
                          }
                          showNotice(
                            'success',
                            `Cliente ${client.clientName} eliminado del directorio.`
                          );
                        }}
                        className="min-h-[38px] min-w-[38px] p-2 rounded-lg bg-[#16161A] border border-[#26262E] hover:border-[#ef4444] text-[#A1A1AA] hover:text-[#ef4444] flex items-center justify-center cursor-pointer"
                        title="Eliminar cliente"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Resumen Técnico Compacto */}
                <div className="p-3 rounded-xl bg-[#16161A] border border-[#26262E] text-[11px] text-[#E4E4E7] flex items-start gap-2">
                  <Scissors className="w-3.5 h-3.5 text-[#D9A05B] shrink-0 mt-0.5" />
                  <div>
                    <strong>{client.fadeType.split('(')[0].trim()}</strong> ·{' '}
                    {client.sideGuardNumber}
                    {client.specialNotes && (
                      <span className="text-[#A1A1AA]">
                        {' '}
                        — {client.specialNotes}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
