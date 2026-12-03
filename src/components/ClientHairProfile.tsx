/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo Privado "Mi Ficha" (Perfil Capilar, Historial de Cortes, Billetera de Puntos QR
 * con Canje de Cupones Digitales y Propinas Directas 1099).
 *
 * PRIVACIDAD Y SEGURIDAD:
 * - Cero selector público de clientes: ningún dato de otro cliente es visible sin sesión.
 * - Autenticación por Teléfono + Código OTP de 6 dígitos vía WhatsApp.
 * - Auto-registro rápido conectado a la base de datos central en localStorage.
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Scissors,
  Crown,
  CheckCircle2,
  Save,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Camera,
  Lock,
  LogOut,
  Phone,
  MessageSquare,
  UserPlus,
  KeyRound,
  History,
  Gift,
  Ticket,
  Calendar,
  Sparkles,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  BarberDirectTipConfig1099,
  ClientHaircutHistoryEntry,
  ClientRewardCoupon,
  ClientTechnicalHairSpec,
  STORAGE_KEYS_1099,
} from '../types/operations1099';
import QRCode from 'qrcode';
import {
  COUNTRY_CODES,
  FADE_OPTIONS,
  GUARD_OPTIONS,
  INITIAL_BARBER_TIPS_1099,
  LINEUP_BEARD_OPTIONS,
  REWARD_CATALOG,
  TOP_WORK_OPTIONS,
  buildClientLoyaltyQrPayload,
  generateSecureSixDigitOtp,
  getClientVipLevel,
  isSafeImageUrl,
  normalizePhoneDigits,
  phonesMatch,
} from '../utils/clientDirectoryStore';
import { CloseButton } from './ui/CloseButton';
import {
  SaveButton,
  UnsavedChangesPrompt,
  triggerSaveToast,
} from './ui/SaveButton';
import { useLanguage } from '../context/LanguageContext';
import { JukeboxDrawer } from './JukeboxDrawer';
import { QuickPayTipModal } from './QuickPayTipModal';
import { MembershipsModal } from './MembershipsModal';
import {
  ClientQuinielaCard,
  WatchPartyManagerModal,
} from './WatchPartyManager';
import { WATCH_PARTY_VIP_POINTS_EVENT } from './WatchPartyTvWidget';

export interface HairProfileChairRef {
  id: string;
  number: number;
  barberName: string;
  nickname: string;
  specialty: string;
}

export interface ClientAppointmentMatch {
  id: string;
  date: string;
  time: string;
  serviceName: string;
  barberName: string;
  servicePrice: number;
  clientName: string;
  clientPhone: string;
  tryOnImageUrl?: string;
}

export interface ClientHairProfileProps {
  brandName: string;
  chairs: HairProfileChairRef[];
  clients: ClientTechnicalHairSpec[];
  authenticatedClientId: string | null;
  onAuthenticateClient: (clientId: string) => void;
  onLogoutClient: () => void;
  onRegisterNewClient: (newClient: ClientTechnicalHairSpec) => void;
  onUpdateClient: (updatedClient: ClientTechnicalHairSpec) => void;
  appointments?: ClientAppointmentMatch[];
  lastTryOnBooking?: {
    imageUrl: string;
    styleName: string;
  } | null;
  focusTriggerNonce?: number;
  onClose?: () => void;
}

/**
 * Generador SVG real (ISO/IEC 18004) de Código QR Personal para Billetera VIP y Quick Scan.
 * Legible directamente por cualquier cámara de móvil, tablet o laptop en los paneles Barbero y Admin.
 */
const PersonalQrSvg: React.FC<{
  code: string;
  size?: number;
  encodeAsLoyalty?: boolean;
}> = ({ code, size = 108, encodeAsLoyalty = true }) => {
  const qrData = useMemo(() => {
    const payload = encodeAsLoyalty ? buildClientLoyaltyQrPayload(code) : code;
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const cells: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          cells.push({ x: c, y: r });
        }
      }
    }
    return { count, cells };
  }, [code, encodeAsLoyalty]);

  const margin = 2;
  const viewSize = qrData.count + margin * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      shapeRendering="crispEdges"
      className="rounded-2xl bg-white shadow-xl shrink-0"
      role="img"
      aria-label={`Código QR escaneable ${code}`}
    >
      <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
      {qrData.cells.map((cell) => (
        <rect
          key={`${cell.y}-${cell.x}`}
          x={cell.x + margin}
          y={cell.y + margin}
          width={1}
          height={1}
          fill="#0B0B0D"
        />
      ))}
    </svg>
  );
};

export const PREFILL_MI_FICHA_PHONE_KEY = 'rd_prefill_mi_ficha_phone';
export const PREFILL_MI_FICHA_EVENT = 'rd-prefill-mi-ficha-phone';

export const ClientHairProfile: React.FC<ClientHairProfileProps> = ({
  brandName,
  chairs,
  clients,
  authenticatedClientId,
  onAuthenticateClient,
  onLogoutClient,
  onRegisterNewClient,
  onUpdateClient,
  appointments = [],
  lastTryOnBooking,
  focusTriggerNonce = 0,
  onClose,
}) => {
  // =========================================================================
  // 1. ESTADO DE ACCESO PRIVADO (TELÉFONO + OTP WHATSAPP / AUTO-REGISTRO)
  // =========================================================================
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginCountryCode, setLoginCountryCode] = useState<string>('1');
  const [loginPhoneInput, setLoginPhoneInput] = useState<string>(() => {
    try {
      return sessionStorage.getItem(PREFILL_MI_FICHA_PHONE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [prefillNotice, setPrefillNotice] = useState<string | null>(null);
  const [pendingOtpState, setPendingOtpState] = useState<{
    otpSessionId: string;
    clientId: string;
    clientName: string;
    normalizedPhone: string;
    otpCode: string;
    expiresAt: number;
    resendAvailableAt: number;
    attemptsRemaining: number;
  } | null>(null);
  const [otpCodeInput, setOtpCodeInput] = useState<string>('');
  const [otpToastVisible, setOtpToastVisible] = useState<boolean>(false);
  const [otpCopied, setOtpCopied] = useState<boolean>(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  // Enfoque visual automático + scroll suave sobre la Ficha Técnica al acceder o escanear QR
  const fichaTecnicaRef = useRef<HTMLElement | null>(null);
  const [isFichaFocused, setIsFichaFocused] = useState<boolean>(false);

  // Auto-registro rápido de cliente
  const [regForm, setRegForm] = useState({
    fullName: '',
    countryCode: '1',
    phone: '',
    preferredBarberChairId: chairs[0]?.id || 'chair-1',
    specialNotes: '',
  });
  const [regError, setRegError] = useState<string | null>(null);

  // =========================================================================
  // 2. ESTADO INTERNO DE PERFIL AUTENTICADO (FICHA, CUPONES Y PROPINAS 1099)
  // =========================================================================
  const { t } = useLanguage();

  // Escuchar redirección automática desde "Agenda tu Turno" cuando el teléfono ya existe
  useEffect(() => {
    const applyPrefilledPhone = (rawPhone: string) => {
      if (!rawPhone) return;
      const digits = rawPhone.replace(/[^\d]/g, '');
      const local10 = digits.length > 10 ? digits.slice(-10) : digits;
      setAuthTab('login');
      setLoginPhoneInput(local10);
      setLoginError(null);
      setPrefillNotice(t.bookingSection.existingClientNotice);
      try {
        sessionStorage.removeItem(PREFILL_MI_FICHA_PHONE_KEY);
      } catch {}
    };

    try {
      const stored = sessionStorage.getItem(PREFILL_MI_FICHA_PHONE_KEY);
      if (stored) {
        applyPrefilledPhone(stored);
      }
    } catch {}

    const handlePrefillEvent = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) {
        applyPrefilledPhone(custom.detail);
      }
    };

    window.addEventListener(PREFILL_MI_FICHA_EVENT, handlePrefillEvent);
    return () =>
      window.removeEventListener(PREFILL_MI_FICHA_EVENT, handlePrefillEvent);
  }, [t.bookingSection.existingClientNotice]);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [isProfileDirty, setIsProfileDirty] = useState<boolean>(false);
  const [profileSavedTrigger, setProfileSavedTrigger] = useState<number>(0);
  const [unsavedClosePromptOpen, setUnsavedClosePromptOpen] =
    useState<boolean>(false);
  const [isJukeboxOpen, setIsJukeboxOpen] = useState<boolean>(false);
  const [isQuickPayModalOpen, setIsQuickPayModalOpen] = useState<boolean>(false);
  const [isMembershipsModalOpen, setIsMembershipsModalOpen] =
    useState<boolean>(false);
  const [isWatchPartyAdminOpen, setIsWatchPartyAdminOpen] =
    useState<boolean>(false);
  const initialClientSnapshotRef = useRef<ClientTechnicalHairSpec | null>(null);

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

  // Escuchar actualizaciones de cuentas 1099 desde el panel del barbero
  useEffect(() => {
    const syncTips = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEYS_1099.BARBER_TIPS_1099);
        if (saved) setBarberTipConfigs(JSON.parse(saved));
      } catch {}
    };
    window.addEventListener('barber-tips-1099-updated', syncTips);
    window.addEventListener('storage', syncTips);
    return () => {
      window.removeEventListener('barber-tips-1099-updated', syncTips);
      window.removeEventListener('storage', syncTips);
    };
  }, []);

  const authenticatedClient = useMemo(
    () => clients.find((c) => c.id === authenticatedClientId) || null,
    [clients, authenticatedClientId]
  );

  useEffect(() => {
    if (authenticatedClient && !initialClientSnapshotRef.current) {
      initialClientSnapshotRef.current = { ...authenticatedClient };
    } else if (!authenticatedClient) {
      initialClientSnapshotRef.current = null;
      setIsProfileDirty(false);
    }
  }, [authenticatedClient]);

  // Sincronizar último Try-On IA si el cliente está autenticado
  useEffect(() => {
    if (!authenticatedClient || !lastTryOnBooking) return;
    if (
      authenticatedClient.referencePhotoUrl === lastTryOnBooking.imageUrl &&
      authenticatedClient.referenceStyleName ===
        `Try-On IA: ${lastTryOnBooking.styleName}`
    ) {
      return;
    }
    onUpdateClient({
      ...authenticatedClient,
      referencePhotoUrl: lastTryOnBooking.imageUrl,
      referenceStyleName: `Try-On IA: ${lastTryOnBooking.styleName}`,
      lastUpdatedDate: new Date().toISOString().slice(0, 10),
    });
  }, [lastTryOnBooking, authenticatedClient, onUpdateClient]);

  // Estado del módulo de Propinas Directas 1099
  const [selectedTipChairId, setSelectedTipChairId] = useState<string>(
    authenticatedClient?.preferredBarberChairId || chairs[0]?.id || 'chair-1'
  );
  const [selectedTipAmount, setSelectedTipAmount] = useState<number>(10);
  const [customTipAmount, setCustomTipAmount] = useState<string>('');
  const [selectedPaymentPlatform, setSelectedPaymentPlatform] = useState<
    'cashapp' | 'venmo' | 'zelle'
  >('cashapp');
  const [copiedHandle, setCopiedHandle] = useState(false);

  useEffect(() => {
    if (authenticatedClient?.preferredBarberChairId) {
      setSelectedTipChairId(authenticatedClient.preferredBarberChairId);
    }
  }, [authenticatedClient?.preferredBarberChairId]);

  // Reloj en vivo para vigencia (5 min) y enfriamiento de reenvío del OTP
  useEffect(() => {
    if (!pendingOtpState) return;
    const interval = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pendingOtpState]);

  // Aplicar focus visual + scroll suave a la Ficha Técnica al verificar OTP o recibir trigger de QR
  useEffect(() => {
    if (!authenticatedClient) return;
    setIsFichaFocused(true);
    const scrollTimer = window.setTimeout(() => {
      fichaTecnicaRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 140);
    const clearFocusTimer = window.setTimeout(() => {
      setIsFichaFocused(false);
    }, 3200);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearFocusTimer);
    };
  }, [authenticatedClient?.id, focusTriggerNonce]);

  const issueUniqueWhatsappOtp = (client: ClientTechnicalHairSpec) => {
    const now = Date.now();
    const otpCode = generateSecureSixDigitOtp();
    setPendingOtpState({
      otpSessionId: `otp-${now}-${Math.floor(Math.random() * 10000)}`,
      clientId: client.id,
      clientName: client.clientName,
      normalizedPhone: client.normalizedPhone,
      otpCode,
      expiresAt: now + 5 * 60 * 1000,
      resendAvailableAt: now + 20 * 1000,
      attemptsRemaining: 5,
    });
    setNowTick(now);
    setOtpCodeInput('');
    setOtpCopied(false);
    setOtpToastVisible(true);
  };

  // =========================================================================
  // HANDLERS DE LOGIN OTP WHATSAPP & AUTO-REGISTRO
  // =========================================================================
  const handleValidatePhoneAndGenerateOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const normalizedInput = normalizePhoneDigits(
      loginPhoneInput,
      loginCountryCode
    );
    if (normalizedInput.length < 8) {
      setLoginError(
        'Ingresa un número de WhatsApp válido (mínimo 8 dígitos).'
      );
      return;
    }

    const foundClient = clients.find((c) =>
      phonesMatch(c.normalizedPhone, normalizedInput)
    );

    if (!foundClient) {
      setPendingOtpState(null);
      setOtpToastVisible(false);
      setLoginError(
        'Este número aún no está registrado. Crea tu perfil rápido abajo o pídele a tu barbero que te registre en silla.'
      );
      return;
    }

    issueUniqueWhatsappOtp(foundClient);
  };

  const handleResendUniqueOtp = () => {
    if (!pendingOtpState) return;
    if (Date.now() < pendingOtpState.resendAvailableAt) return;
    const foundClient = clients.find((c) => c.id === pendingOtpState.clientId);
    if (!foundClient) return;
    setLoginError(null);
    issueUniqueWhatsappOtp(foundClient);
  };

  const handleCopyOtpCode = () => {
    if (!pendingOtpState) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(pendingOtpState.otpCode).catch(() => {});
    }
    setOtpCopied(true);
    window.setTimeout(() => setOtpCopied(false), 2000);
  };

  const handleVerifyOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!pendingOtpState) return;

    if (Date.now() > pendingOtpState.expiresAt) {
      setLoginError(
        'El código OTP ha expirado. Solicita un nuevo código único por WhatsApp.'
      );
      setPendingOtpState(null);
      setOtpToastVisible(false);
      return;
    }

    const cleanedInput = otpCodeInput.replace(/[^\d]/g, '').trim();
    if (cleanedInput !== pendingOtpState.otpCode) {
      const nextAttempts = pendingOtpState.attemptsRemaining - 1;
      if (nextAttempts <= 0) {
        setPendingOtpState(null);
        setOtpToastVisible(false);
        setOtpCodeInput('');
        setLoginError(
          'Demasiados intentos fallidos. Por seguridad, solicita un nuevo código OTP.'
        );
      } else {
        setPendingOtpState({
          ...pendingOtpState,
          attemptsRemaining: nextAttempts,
        });
        setLoginError(
          `El código de 6 dígitos no coincide. Te quedan ${nextAttempts} intento${
            nextAttempts === 1 ? '' : 's'
          }.`
        );
      }
      return;
    }

    const verifiedClientId = pendingOtpState.clientId;
    setPendingOtpState(null);
    setOtpToastVisible(false);
    setOtpCodeInput('');
    setLoginPhoneInput('');
    setLoginError(null);
    onAuthenticateClient(verifiedClientId);
  };

  const handleQuickSelfRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    const cleanName = regForm.fullName.trim();
    const normalizedPhone = normalizePhoneDigits(
      regForm.phone,
      regForm.countryCode
    );

    if (cleanName.length < 2) {
      setRegError('Escribe tu nombre completo para crear tu ficha.');
      return;
    }
    if (normalizedPhone.length < 8) {
      setRegError('Ingresa un número de WhatsApp válido (mínimo 8 dígitos).');
      return;
    }

    const duplicate = clients.find((c) =>
      phonesMatch(c.normalizedPhone, normalizedPhone)
    );
    if (duplicate) {
      setRegError(
        'Este número ya está registrado en el sistema. Usa la pestaña "Iniciar Sesión" con tu código OTP de WhatsApp.'
      );
      return;
    }

    const prefixLabel =
      regForm.countryCode.length > 1
        ? `+1-${regForm.countryCode.slice(1)}`
        : `+${regForm.countryCode}`;
    const formattedPhone = `${prefixLabel} ${regForm.phone.trim()}`;

    const newClient: ClientTechnicalHairSpec = {
      id: `spec-${Date.now()}`,
      clientName: cleanName,
      clientPhone: formattedPhone,
      normalizedPhone,
      vipCode: `VIP-PATRON-${Math.floor(1000 + Math.random() * 9000)}`,
      pointsBalance: 100, // Bono de bienvenida
      fadeType: FADE_OPTIONS[0],
      sideGuardNumber: GUARD_OPTIONS[0],
      topWorkStyle: TOP_WORK_OPTIONS[0],
      lineupAndBeardStyle: LINEUP_BEARD_OPTIONS[0],
      specialNotes:
        regForm.specialNotes.trim() ||
        'Perfil creado por el cliente. Completar detalles exactos en próxima visita.',
      referencePhotoUrl:
        lastTryOnBooking?.imageUrl ||
        'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=700&q=85',
      referenceStyleName: lastTryOnBooking
        ? `Try-On IA: ${lastTryOnBooking.styleName}`
        : 'Mid Skin Fade · Referencia Inicial',
      preferredBarberChairId: regForm.preferredBarberChairId,
      lastUpdatedDate: new Date().toISOString().slice(0, 10),
      lastUpdatedBy: 'Auto-Registro Cliente',
      haircutHistory: [],
      redeemedCoupons: [],
    };

    onRegisterNewClient(newClient);
    onAuthenticateClient(newClient.id);
    setRegForm({
      fullName: '',
      countryCode: '1',
      phone: '',
      preferredBarberChairId: chairs[0]?.id || 'chair-1',
      specialNotes: '',
    });
  };

  // =========================================================================
  // HANDLERS DEL PERFIL PRIVADO AUTENTICADO
  // =========================================================================
  const handleUpdateOwnSpecField = (
    field: keyof ClientTechnicalHairSpec,
    value: string
  ) => {
    if (!authenticatedClient) return;
    if (!initialClientSnapshotRef.current) {
      initialClientSnapshotRef.current = { ...authenticatedClient };
    }
    setIsProfileDirty(true);
    onUpdateClient({
      ...authenticatedClient,
      [field]: value,
      lastUpdatedDate: new Date().toISOString().slice(0, 10),
      lastUpdatedBy: `${authenticatedClient.clientName} (Móvil)`,
    });
  };

  const handleSaveOwnSpec = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticatedClient) return;
    onUpdateClient({
      ...authenticatedClient,
      lastUpdatedDate: new Date().toISOString().slice(0, 10),
      lastUpdatedBy: `${authenticatedClient.clientName} (VIP)`,
    });
    initialClientSnapshotRef.current = { ...authenticatedClient };
    setIsProfileDirty(false);
    setProfileSavedTrigger((n) => n + 1);
    setSaveFeedback(
      '✅ Tu Ficha Técnica Capilar ha sido actualizada y sincronizada con tu barbero.'
    );
    setTimeout(() => setSaveFeedback(null), 4000);
  };

  const handleRequestCloseProfile = () => {
    if (!onClose) return;
    if (isProfileDirty) {
      setUnsavedClosePromptOpen(true);
      return;
    }
    onClose();
  };

  const handleRedeemRewardCoupon = (
    rewardTitle: string,
    pointsCost: number
  ) => {
    if (!authenticatedClient) return;
    if (authenticatedClient.pointsBalance < pointsCost) {
      setCouponFeedback(
        `Te faltan ${
          pointsCost - authenticatedClient.pointsBalance
        } pts para canjear "${rewardTitle}".`
      );
      setTimeout(() => setCouponFeedback(null), 4000);
      return;
    }

    const couponCode = `CUP-PATRON-${Math.floor(1000 + Math.random() * 9000)}`;
    const newCoupon: ClientRewardCoupon = {
      id: `cpn-${Date.now()}`,
      code: couponCode,
      rewardTitle,
      pointsCost,
      redeemedAtDate: new Date().toISOString().slice(0, 10),
      status: 'activo',
    };

    onUpdateClient({
      ...authenticatedClient,
      pointsBalance: authenticatedClient.pointsBalance - pointsCost,
      redeemedCoupons: [newCoupon, ...(authenticatedClient.redeemedCoupons || [])],
    });

    setCouponFeedback(
      `🎁 ¡Canje exitoso! Cupón ${couponCode} generado y listo para mostrar en silla.`
    );
    setTimeout(() => setCouponFeedback(null), 5000);
  };

  // Historial combinado: cortes guardados + citas del mismo teléfono/nombre
  const combinedHaircutHistory = useMemo<ClientHaircutHistoryEntry[]>(() => {
    if (!authenticatedClient) return [];
    const baseHistory = authenticatedClient.haircutHistory || [];
    const matchedAppointments: ClientHaircutHistoryEntry[] = appointments
      .filter((apt) => {
        const aptNormPhone = normalizePhoneDigits(apt.clientPhone);
        const byPhone =
          aptNormPhone.length >= 8 &&
          phonesMatch(authenticatedClient.normalizedPhone, aptNormPhone);
        const byName =
          apt.clientName.trim().toLowerCase() ===
          authenticatedClient.clientName.trim().toLowerCase();
        return byPhone || byName;
      })
      .map((apt) => ({
        id: `apt-hist-${apt.id}`,
        date: apt.date,
        serviceName: apt.serviceName,
        barberName: apt.barberName,
        priceUsd: apt.servicePrice,
        tryOnPhotoUrl: apt.tryOnImageUrl,
        notes: `Turno agendado (${apt.time} h)`,
      }));

    const merged = [...matchedAppointments, ...baseHistory];
    return merged.sort((a, b) => b.date.localeCompare(a.date));
  }, [authenticatedClient, appointments]);

  // Propinas Directas 1099
  const activeBarberTipConfig = useMemo(() => {
    return (
      barberTipConfigs.find((b) => b.chairId === selectedTipChairId) ||
      barberTipConfigs[0]
    );
  }, [barberTipConfigs, selectedTipChairId]);

  const effectiveTipUsd = useMemo(() => {
    const parsedCustom = parseFloat(customTipAmount);
    if (!Number.isNaN(parsedCustom) && parsedCustom > 0) {
      return Number(parsedCustom.toFixed(2));
    }
    return selectedTipAmount;
  }, [customTipAmount, selectedTipAmount]);

  const directTipPaymentUrl = useMemo(() => {
    const cleanCashtag = activeBarberTipConfig.cashAppTag.replace(/^\$/, '');
    const cleanVenmo = activeBarberTipConfig.venmoHandle.replace(/^@/, '');
    if (selectedPaymentPlatform === 'cashapp') {
      return `https://cash.app/$${encodeURIComponent(
        cleanCashtag
      )}/${effectiveTipUsd}`;
    }
    if (selectedPaymentPlatform === 'venmo') {
      return `https://venmo.com/${encodeURIComponent(
        cleanVenmo
      )}?txn=pay&amount=${effectiveTipUsd}&note=${encodeURIComponent(
        `Propina 100% Directa 1099 - Corte de Cabello ($${effectiveTipUsd})`
      )}`;
    }
    return 'https://www.zellepay.com/';
  }, [activeBarberTipConfig, selectedPaymentPlatform, effectiveTipUsd]);

  const activePlatformHandle =
    selectedPaymentPlatform === 'cashapp'
      ? activeBarberTipConfig.cashAppTag
      : selectedPaymentPlatform === 'venmo'
      ? activeBarberTipConfig.venmoHandle
      : activeBarberTipConfig.zelleContact;

  const handleCopyTipHandle = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(activePlatformHandle).catch(() => {});
    }
    setCopiedHandle(true);
    setTimeout(() => setCopiedHandle(false), 2500);
  };

  // =========================================================================
  // RENDER A: BLOQUEO DE PRIVACIDAD (VISITANTE SIN SESIÓN ACTIVA)
  // =========================================================================
  if (!authenticatedClient) {
    const whatsappOtpHref = pendingOtpState
      ? `https://wa.me/${pendingOtpState.normalizedPhone}?text=${encodeURIComponent(
          `Tu codigo de acceso a ${brandName} es: ${pendingOtpState.otpCode}`
        )}`
      : '#';

    const otpRemainingSec = pendingOtpState
      ? Math.max(0, Math.ceil((pendingOtpState.expiresAt - nowTick) / 1000))
      : 0;
    const otpMins = Math.floor(otpRemainingSec / 60);
    const otpSecs = String(otpRemainingSec % 60).padStart(2, '0');
    const resendWaitSec = pendingOtpState
      ? Math.max(
          0,
          Math.ceil((pendingOtpState.resendAvailableAt - nowTick) / 1000)
        )
      : 0;

    return (
      <>
        {/* Notificación UI flotante simulando llegada de mensaje WhatsApp con OTP único */}
        {pendingOtpState && otpToastVisible && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-20 right-4 left-4 sm:left-auto z-50 sm:w-full sm:max-w-sm bg-[#16161A] border-2 border-[#22C55E] rounded-2xl p-4 shadow-[0_12px_40px_rgba(34,197,94,0.28)] space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#22C55E] text-[#0B0B0D] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-mono-tabular font-bold text-[#22C55E] uppercase">
                    WhatsApp · {brandName}
                  </div>
                  <div className="text-[10px] text-[#A1A1AA]">
                    Notificación simulada · Ahora mismo
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOtpToastVisible(false)}
                aria-label="Cerrar notificación OTP"
                className="w-7 h-7 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-[#A1A1AA] hover:text-[#F4F4F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-[#F4F4F6] leading-relaxed">
              Hola <strong>{pendingOtpState.clientName}</strong>, tu código único de acceso a tu Ficha Capilar Privada es:
            </p>

            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#0B0B0D] border border-[#D9A05B]/50">
              <span className="font-mono-tabular text-xl font-bold tracking-[0.28em] text-[#D9A05B] pl-1">
                {pendingOtpState.otpCode}
              </span>
              <button
                type="button"
                onClick={handleCopyOtpCode}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {otpCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            <div className="text-[10px] font-mono-tabular text-[#A1A1AA] flex items-center justify-between">
              <span>Válido por {otpMins}:{otpSecs} min</span>
              <span>Un solo uso</span>
            </div>
          </div>
        )}

        <section className="max-w-2xl mx-auto bg-[#16161A] border border-[#26262E] rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6">
        <div className="space-y-3 pb-5 border-b border-[#26262E]">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D9A05B]/15 border border-[#D9A05B]/40 text-[#D9A05B] text-xs font-mono-tabular font-bold">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>ACCESO PRIVADO · WHATSAPP OTP</span>
            </div>
            {onClose && (
              <CloseButton
                onClick={onClose}
                label="Cerrar"
                alwaysShowLabel
              />
            )}
          </div>
          <div className="text-center space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
              Mi Ficha Capilar, Puntos VIP &amp; Historial
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-lg mx-auto">
              Para proteger tu privacidad, tu ficha técnica, historial de cortes y billetera de puntos solo son visibles tras verificar tu número de WhatsApp.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsMembershipsModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-amber-400 text-zinc-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
              >
                <span>{t.memberships.triggerBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsJukeboxOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
              >
                <span>{t.jukebox.triggerBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsQuickPayModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
              >
                <span>{t.quickPayTip.triggerBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Selector de Pestaña: Iniciar Sesión vs Auto-Registro Rápido */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E]">
          <button
            type="button"
            onClick={() => {
              setAuthTab('login');
              setRegError(null);
            }}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
              authTab === 'login'
                ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-md'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>Iniciar Sesión (OTP)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthTab('register');
              setLoginError(null);
            }}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
              authTab === 'register'
                ? 'bg-[#D9A05B] text-[#0B0B0D] shadow-md'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>Crear Mi Perfil Rápido</span>
          </button>
        </div>

        {/* OPCIÓN 1: INICIAR SESIÓN (CLIENTE REGISTRADO CON OTP WHATSAPP) */}
        {authTab === 'login' && (
          <div className="space-y-5">
            {prefillNotice && (
              <div
                role="status"
                className="p-4 rounded-2xl bg-[#D9A05B]/15 border border-[#D9A05B]/50 text-xs sm:text-sm text-[#D9A05B] font-semibold flex items-center gap-2.5"
              >
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#D9A05B]" />
                <span>{prefillNotice}</span>
              </div>
            )}
            {loginError && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-xs sm:text-sm text-[#fca5a5] space-y-2.5"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ef4444]" />
                  <span>{loginError}</span>
                </div>
                {loginError.includes('aún no está registrado') && (
                  <button
                    type="button"
                    onClick={() => {
                      setRegForm((prev) => ({
                        ...prev,
                        countryCode: loginCountryCode,
                        phone: loginPhoneInput,
                      }));
                      setAuthTab('register');
                      setLoginError(null);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D9A05B] text-[#0B0B0D] text-xs font-bold cursor-pointer"
                  >
                    Crear Mi Perfil Rápido Ahora →
                  </button>
                )}
              </div>
            )}

            {!pendingOtpState ? (
              <form
                onSubmit={handleValidatePhoneAndGenerateOtp}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#F4F4F6]">
                    Paso 1 · Ingresa tu Teléfono Registrado (WhatsApp)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <select
                      aria-label="Código de país"
                      value={loginCountryCode}
                      onChange={(e) => setLoginCountryCode(e.target.value)}
                      className="sm:col-span-5 min-h-[50px] px-3 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-xs sm:text-sm font-mono-tabular text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="Ej. 570 555 0164"
                      value={loginPhoneInput}
                      onChange={(e) => setLoginPhoneInput(e.target.value)}
                      className="sm:col-span-7 min-h-[50px] px-4 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-sm font-mono-tabular text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>Continuar y Generar Código WhatsApp</span>
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="p-4 sm:p-5 rounded-2xl bg-[#0B0B0D] border border-[#22C55E]/50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular uppercase font-bold text-[#22C55E]">
                      PASO 2 · CÓDIGO OTP DE 6 DÍGITOS GENERADO
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingOtpState(null);
                        setOtpCodeInput('');
                        setLoginError(null);
                      }}
                      className="text-xs text-[#A1A1AA] hover:text-[#F4F4F6] underline cursor-pointer"
                    >
                      Cambiar número
                    </button>
                  </div>

                  <p className="text-xs text-[#E4E4E7]">
                    Hemos encontrado tu cuenta registrada. Toca el botón verde para recibir tu código de verificación en WhatsApp e ingrésalo abajo:
                  </p>

                  <a
                    href={whatsappOtpHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0B0D] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>📲 Recibir Código por WhatsApp</span>
                  </a>

                  {/* Notificación de simulación WhatsApp + temporizador y reenvío */}
                  <div className="p-3 rounded-xl bg-[#16161A] border border-dashed border-[#D9A05B]/50 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#A1A1AA]">
                        Simulación de envío WhatsApp (expira en{' '}
                        <strong className="font-mono-tabular text-[#F4F4F6]">
                          {otpMins}:{otpSecs}
                        </strong>
                        ):
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-lg bg-[#D9A05B]/15 border border-[#D9A05B]/40 font-mono-tabular font-bold text-[#D9A05B] tracking-widest">
                          {pendingOtpState.otpCode}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyOtpCode}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-[11px] font-bold text-[#F4F4F6] cursor-pointer"
                        >
                          {otpCopied ? 'Copiado' : 'Copiar'}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#26262E]/70">
                      <span className="text-[11px] text-[#A1A1AA]">
                        Intentos restantes: {pendingOtpState.attemptsRemaining}
                      </span>
                      <button
                        type="button"
                        disabled={resendWaitSec > 0}
                        onClick={handleResendUniqueOtp}
                        className="text-[11px] font-bold text-[#D9A05B] hover:underline disabled:text-[#71717A] disabled:no-underline flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>
                          {resendWaitSec > 0
                            ? `Reenviar código en ${resendWaitSec}s`
                            : 'Generar nuevo código OTP'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                      Ingresa tu Código de Verificación de 6 Dígitos
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={otpCodeInput}
                      onChange={(e) =>
                        setOtpCodeInput(e.target.value.replace(/[^\d]/g, ''))
                      }
                      className="w-full min-h-[54px] px-4 py-3 rounded-xl bg-[#0B0B0D] border-2 border-[#D9A05B] text-center font-mono-tabular text-2xl tracking-[0.4em] font-bold text-[#F4F4F6] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
                  >
                    <ShieldCheck className="w-5 h-5" />
                    <span>Verificar Código y Entrar a Mi Ficha</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* OPCIÓN 2: AUTO-REGISTRO RÁPIDO DE CLIENTE */}
        {authTab === 'register' && (
          <form onSubmit={handleQuickSelfRegister} className="space-y-4">
            {regError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-xs text-[#fca5a5]"
              >
                {regError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Nombre Completo *
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Luis Miguel Marte"
                value={regForm.fullName}
                onChange={(e) =>
                  setRegForm({ ...regForm, fullName: e.target.value })
                }
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-sm text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Teléfono WhatsApp (Tu llave única de acceso) *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <select
                  aria-label="Código de país para registro"
                  value={regForm.countryCode}
                  onChange={(e) =>
                    setRegForm({ ...regForm, countryCode: e.target.value })
                  }
                  className="sm:col-span-5 min-h-[48px] px-3 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-xs sm:text-sm font-mono-tabular text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  required
                  placeholder="Ej. 570 555 0199"
                  value={regForm.phone}
                  onChange={(e) =>
                    setRegForm({ ...regForm, phone: e.target.value })
                  }
                  className="sm:col-span-7 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-sm font-mono-tabular text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Barbero Habitual
              </label>
              <select
                value={regForm.preferredBarberChairId}
                onChange={(e) =>
                  setRegForm({
                    ...regForm,
                    preferredBarberChairId: e.target.value,
                  })
                }
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-sm text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              >
                {chairs.map((c) => (
                  <option key={c.id} value={c.id}>
                    Silla #0{c.number} · {c.barberName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                Notas de Corte Opcionales (Degradado, remolinos o piel sensible)
              </label>
              <textarea
                rows={2}
                placeholder="Ej. Mid Skin Fade con guía #0.5 lateral y cerquillo natural..."
                value={regForm.specialNotes}
                onChange={(e) =>
                  setRegForm({ ...regForm, specialNotes: e.target.value })
                }
                className="w-full p-3.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-xs sm:text-sm text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Crear Mi Perfil (+100 pts de Bienvenida) y Entrar</span>
            </button>
          </form>
        )}
      </section>
      <div className="max-w-2xl mx-auto mt-6">
        <ClientQuinielaCard
          onOpenAdminManager={() => setIsWatchPartyAdminOpen(true)}
        />
      </div>
      <JukeboxDrawer
        isOpen={isJukeboxOpen}
        onClose={() => setIsJukeboxOpen(false)}
      />
      <QuickPayTipModal
        isOpen={isQuickPayModalOpen}
        onClose={() => setIsQuickPayModalOpen(false)}
        initialChairId={selectedTipChairId}
        chairsList={chairs}
      />
      <MembershipsModal
        isOpen={isMembershipsModalOpen}
        onClose={() => setIsMembershipsModalOpen(false)}
      />
      <WatchPartyManagerModal
        isOpen={isWatchPartyAdminOpen}
        onClose={() => setIsWatchPartyAdminOpen(false)}
      />
      </>
    );
  }

  // =========================================================================
  // RENDER B: VISTA PRIVADA DEL CLIENTE AUTENTICADO (SOLO SU PROPIO PERFIL)
  // =========================================================================
  const clientVip = getClientVipLevel(authenticatedClient.pointsBalance);
  const safeRefPhoto = isSafeImageUrl(authenticatedClient.referencePhotoUrl)
    ? authenticatedClient.referencePhotoUrl
    : 'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=700&q=85';

  return (
    <div className="space-y-8">
      {/* BARRA DE SESIÓN PRIVADA DEL CLIENTE + BOTÓN CERRAR SESIÓN */}
      <section className="bg-[#16161A] border border-[#D9A05B]/50 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] text-xs font-mono-tabular font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>SESIÓN PRIVADA VERIFICADA · {authenticatedClient.vipCode}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
            Bienvenido, {authenticatedClient.clientName}
          </h1>
          <p className="text-xs font-mono-tabular text-[#A1A1AA]">
            WhatsApp: {authenticatedClient.clientPhone} · Nivel{' '}
            <strong className="text-[#D9A05B]">{clientVip.name}</strong> (
            {authenticatedClient.pointsBalance} pts)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center shrink-0">
          <button
            type="button"
            onClick={() => setIsMembershipsModalOpen(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-amber-400 text-zinc-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md transition-all shrink-0"
          >
            <span>{t.memberships.triggerBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsJukeboxOpen(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
          >
            <span>{t.jukebox.triggerBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsQuickPayModalOpen(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
          >
            <span>{t.quickPayTip.triggerBtn}</span>
          </button>
          <button
            type="button"
            onClick={onLogoutClient}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B0B0D] border border-[#26262E] hover:border-[#ef4444] text-xs font-bold text-[#F4F4F6] hover:text-[#ef4444] flex items-center gap-2 cursor-pointer transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
          {onClose && (
            <CloseButton
              onClick={handleRequestCloseProfile}
              label={t.nav.close}
              alwaysShowLabel
            />
          )}
        </div>
      </section>

      <UnsavedChangesPrompt
        isOpen={unsavedClosePromptOpen}
        onKeepEditing={() => setUnsavedClosePromptOpen(false)}
        onDiscardAndClose={() => {
          if (initialClientSnapshotRef.current) {
            onUpdateClient(initialClientSnapshotRef.current);
          }
          setIsProfileDirty(false);
          setUnsavedClosePromptOpen(false);
          onClose?.();
        }}
        onSaveAndClose={() => {
          if (authenticatedClient) {
            onUpdateClient({
              ...authenticatedClient,
              lastUpdatedDate: new Date().toISOString().slice(0, 10),
            });
            initialClientSnapshotRef.current = { ...authenticatedClient };
          }
          setIsProfileDirty(false);
          setUnsavedClosePromptOpen(false);
          triggerSaveToast(t.saveSystem.toastProfileSaved);
          onClose?.();
        }}
      />

      {/* Tarjeta Interactiva Watch Party & Quiniela Deportiva del Día conectada a Puntos VIP */}
      <ClientQuinielaCard
        onOpenAdminManager={() => setIsWatchPartyAdminOpen(true)}
      />

      {/* =====================================================================
          1. MI FICHA TÉCNICA & REFERENCIA VISUAL (SOLO DEL CLIENTE EN SESIÓN)
         ===================================================================== */}
      <section
        id="modulo-ficha-capilar"
        ref={fichaTecnicaRef}
        tabIndex={-1}
        className={`bg-[#16161A] rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-6 transition-all duration-500 outline-none ${
          isFichaFocused
            ? 'border-2 border-[#D9A05B] ring-2 ring-[#D9A05B]/50 shadow-[0_0_34px_rgba(217,160,91,0.28)]'
            : 'border border-[#26262E]'
        }`}
      >
        <div className="pb-4 border-b border-[#26262E] flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold flex items-center gap-1.5">
              <Scissors className="w-3.5 h-3.5" />
              <span>1. MI FICHA TÉCNICA &amp; REFERENCIA VISUAL</span>
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6] mt-1">
              Especificaciones Exactas de Mi Corte
            </h2>
          </div>
          {isFichaFocused && (
            <span className="px-3 py-1 rounded-lg bg-[#D9A05B]/15 border border-[#D9A05B] text-[11px] font-mono-tabular font-bold text-[#D9A05B] animate-pulse">
              FICHA VERIFICADA ENFOCADA
            </span>
          )}
        </div>

        {saveFeedback && (
          <div className="p-3.5 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/50 text-xs sm:text-sm text-[#22C55E] font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveFeedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Foto de Referencia Guardada */}
          <div className="lg:col-span-4 bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular uppercase text-[#D9A05B] font-bold flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5" />
                <span>MI FOTO DE REFERENCIA</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-[#16161A] border border-[#26262E] text-[10px] font-mono-tabular text-[#22C55E]">
                Guardada
              </span>
            </div>

            <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-[#26262E] bg-[#16161A]">
              <img
                src={safeRefPhoto}
                alt={authenticatedClient.referenceStyleName}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/90 via-black/65 to-transparent">
                <div className="text-[10px] font-mono-tabular uppercase text-[#D9A05B]">
                  ESTILO DE REFERENCIA
                </div>
                <div className="text-sm font-bold text-[#F4F4F6]">
                  {authenticatedClient.referenceStyleName}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#16161A] border border-[#26262E] text-[11px] text-[#A1A1AA] space-y-1">
              <div className="flex justify-between">
                <span>Actualizada:</span>
                <strong className="text-[#F4F4F6] font-mono-tabular">
                  {authenticatedClient.lastUpdatedDate}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Validado por:</span>
                <strong className="text-[#D9A05B]">
                  {authenticatedClient.lastUpdatedBy}
                </strong>
              </div>
            </div>
          </div>

          {/* Formulario de Medidas Exactas y Contacto VIP */}
          <form
            onSubmit={handleSaveOwnSpec}
            className="lg:col-span-8 bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            {/* Datos de Contacto y Barbero Habitual Editables */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pb-3 border-b border-[#26262E]">
              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Mi Nombre
                </label>
                <input
                  type="text"
                  required
                  value={authenticatedClient.clientName}
                  onChange={(e) =>
                    handleUpdateOwnSpecField('clientName', e.target.value)
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Teléfono WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={authenticatedClient.clientPhone}
                  onChange={(e) =>
                    handleUpdateOwnSpecField('clientPhone', e.target.value)
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-mono-tabular bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                  Barbero Habitual
                </label>
                <select
                  value={authenticatedClient.preferredBarberChairId}
                  onChange={(e) =>
                    handleUpdateOwnSpecField(
                      'preferredBarberChairId',
                      e.target.value
                    )
                  }
                  className="w-full min-h-[44px] px-3 py-2 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                >
                  {chairs.map((c) => (
                    <option key={c.id} value={c.id}>
                      Silla #0{c.number} · {c.barberName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#D9A05B] mb-1.5">
                  Tipo de Degradado (Fade / Taper)
                </label>
                <select
                  value={authenticatedClient.fadeType}
                  onChange={(e) =>
                    handleUpdateOwnSpecField('fadeType', e.target.value)
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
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
                  Número de Guía / Peine Lateral
                </label>
                <select
                  value={authenticatedClient.sideGuardNumber}
                  onChange={(e) =>
                    handleUpdateOwnSpecField('sideGuardNumber', e.target.value)
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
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
                  value={authenticatedClient.topWorkStyle}
                  onChange={(e) =>
                    handleUpdateOwnSpecField('topWorkStyle', e.target.value)
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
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
                  Estilo de Cerquillo &amp; Barba
                </label>
                <select
                  value={authenticatedClient.lineupAndBeardStyle}
                  onChange={(e) =>
                    handleUpdateOwnSpecField(
                      'lineupAndBeardStyle',
                      e.target.value
                    )
                  }
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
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
                Notas Especiales (Remolinos, piel sensible, producto preferido)
              </label>
              <textarea
                rows={3}
                value={authenticatedClient.specialNotes}
                onChange={(e) =>
                  handleUpdateOwnSpecField('specialNotes', e.target.value)
                }
                placeholder="Degradado bajo con navaja, sin rebajar arriba..."
                className="w-full p-3.5 text-xs sm:text-sm bg-[#16161A] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#26262E]">
              <div className="text-xs text-[#A1A1AA]">
                Barbero habitual:{' '}
                <strong className="text-[#F4F4F6]">
                  {chairs.find(
                    (c) => c.id === authenticatedClient.preferredBarberChairId
                  )?.barberName || chairs[0]?.barberName}
                </strong>
              </div>

              <SaveButton
                type="submit"
                label={t.saveSystem.saveProfile}
                isDirty={isProfileDirty}
                externalSavedTrigger={profileSavedTrigger}
                toastMessage={t.saveSystem.toastProfileSaved}
              />
            </div>
          </form>
        </div>
      </section>

      {/* =====================================================================
          2. MI HISTORIAL DE CORTES (LISTA CRONOLÓGICA)
         ===================================================================== */}
      <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26262E]">
          <div>
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" />
              <span>2. MI HISTORIAL DE CORTES</span>
            </span>
            <h2 className="font-display text-2xl font-bold text-[#F4F4F6] mt-1">
              Registro Cronológico de Visitas ({combinedHaircutHistory.length})
            </h2>
          </div>
        </div>

        {combinedHaircutHistory.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#0B0B0D] border border-[#26262E] text-center space-y-1.5">
            <div className="text-sm font-bold text-[#F4F4F6]">
              Aún no tienes cortes registrados en tu historial
            </div>
            <p className="text-xs text-[#A1A1AA]">
              Cada reserva o corte completado en la barbería aparecerá aquí automáticamente con la fecha, servicio, barbero y tu foto Try-On IA.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {combinedHaircutHistory.map((item) => (
              <article
                key={item.id}
                className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex items-start justify-between gap-3.5"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#16161A] border border-[#26262E] font-mono-tabular text-[11px] text-[#D9A05B] font-bold">
                    <Calendar className="w-3 h-3" />
                    <span>{item.date}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#F4F4F6]">
                    {item.serviceName}
                  </h3>
                  <div className="text-xs text-[#A1A1AA]">
                    Barbero:{' '}
                    <strong className="text-[#F4F4F6]">{item.barberName}</strong>
                  </div>
                  <div className="font-mono-tabular text-sm font-bold text-[#22C55E]">
                    ${item.priceUsd} USD
                  </div>
                  {item.notes && (
                    <p className="text-[11px] text-[#A1A1AA] line-clamp-2">
                      {item.notes}
                    </p>
                  )}
                </div>

                {isSafeImageUrl(item.tryOnPhotoUrl) && (
                  <div className="shrink-0 text-center">
                    <img
                      src={item.tryOnPhotoUrl}
                      alt={`Resultado ${item.serviceName}`}
                      className="w-16 h-20 rounded-xl object-cover border border-[#D9A05B]/60"
                    />
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-mono-tabular text-[#D9A05B] mt-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      Try-On
                    </span>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          3. BILLETERA DE PUNTOS & CANJE DE CUPONES + 4. PROPINA DIRECTA 1099
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 3. Billetera de Puntos, Código QR y Catálogo de Canje */}
        <section className="lg:col-span-6 bg-[#16161A] border border-[#26262E] rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-6">
          <div className="pb-4 border-b border-[#26262E]">
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
              3. BILLETERA DE PUNTOS &amp; RECOMPENSAS VIP
            </span>
            <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
              Mi Tarjeta Digital QR &amp; Canje Directo
            </h3>
          </div>

          {/* Tarjeta VIP Personal */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-[#0B0B0D] via-[#18181F] to-[#D9A05B]/25 border-2 border-[#D9A05B] shadow-[0_0_25px_rgba(217,160,91,0.18)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#D9A05B] text-[#0B0B0D] font-mono-tabular text-xs font-bold">
                <Crown className="w-3.5 h-3.5" />
                <span>
                  NIVEL {clientVip.name.toUpperCase()} ·{' '}
                  {clientVip.discountLabel}
                </span>
              </div>
              <div className="font-display text-2xl font-bold text-[#F4F4F6]">
                {authenticatedClient.clientName}
              </div>
              <div className="font-mono-tabular text-xs text-[#D9A05B]">
                QR PERSONAL: {authenticatedClient.vipCode}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[10px] font-mono-tabular uppercase text-[#A1A1AA]">
                  MI SALDO
                </div>
                <div className="font-mono-tabular text-3xl font-bold text-[#D9A05B]">
                  {authenticatedClient.pointsBalance}{' '}
                  <span className="text-sm">PTS</span>
                </div>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <PersonalQrSvg code={authenticatedClient.vipCode} size={108} />
                <span className="text-[10px] font-mono-tabular text-[#A1A1AA]">
                  Listo para Quick Scan
                </span>
              </div>
            </div>
          </div>

          {couponFeedback && (
            <div className="p-3.5 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/50 text-xs text-[#22C55E] font-semibold">
              {couponFeedback}
            </div>
          )}

          {/* Catálogo de Canje Interactivo */}
          <div className="space-y-3">
            <div className="text-xs font-mono-tabular uppercase font-bold text-[#D9A05B] flex items-center gap-1.5">
              <Gift className="w-4 h-4" />
              <span>CATÁLOGO DE CANJE INTERACTIVO</span>
            </div>

            {REWARD_CATALOG.map((rew) => {
              const canRedeem =
                authenticatedClient.pointsBalance >= rew.pointsCost;
              return (
                <div
                  key={rew.id}
                  className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#D9A05B]/15 text-[#D9A05B] font-mono-tabular text-[11px] font-bold">
                        {rew.badge}
                      </span>
                      <span className="text-sm font-bold text-[#F4F4F6]">
                        {rew.title}
                      </span>
                    </div>
                    <p className="text-xs text-[#A1A1AA]">{rew.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!canRedeem}
                    onClick={() =>
                      handleRedeemRewardCoupon(rew.title, rew.pointsCost)
                    }
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                      canRedeem
                        ? 'bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] cursor-pointer shadow-md'
                        : 'bg-[#16161A] border border-[#26262E] text-[#71717A] cursor-not-allowed'
                    }`}
                  >
                    {canRedeem
                      ? 'Canjear Cupón'
                      : `Faltan ${
                          rew.pointsCost - authenticatedClient.pointsBalance
                        } pts`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Cupones Digitales Generados (Listos para mostrar en silla) */}
          {(authenticatedClient.redeemedCoupons || []).length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-[#26262E]">
              <div className="text-xs font-mono-tabular uppercase font-bold text-[#22C55E] flex items-center gap-1.5">
                <Ticket className="w-4 h-4" />
                <span>MIS CUPONES DIGITALES (MOSTRAR EN SILLA)</span>
              </div>
              {authenticatedClient.redeemedCoupons.map((cpn) => (
                <div
                  key={cpn.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                    cpn.status === 'activo'
                      ? 'bg-[#22C55E]/10 border-[#22C55E]/50'
                      : 'bg-[#0B0B0D] border-[#26262E] opacity-60'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-[#F4F4F6]">
                      {cpn.rewardTitle}
                    </div>
                    <div className="font-mono-tabular text-xs font-bold text-[#D9A05B]">
                      CÓDIGO: {cpn.code} · {cpn.redeemedAtDate}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-mono-tabular text-[11px] font-bold uppercase ${
                      cpn.status === 'activo'
                        ? 'bg-[#22C55E] text-[#0B0B0D]'
                        : 'bg-[#26262E] text-[#A1A1AA]'
                    }`}
                  >
                    {cpn.status === 'activo' ? 'Válido en Silla' : 'Usado'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Propina Directa al Barbero (100% Independiente 1099) */}
        <section
          id="modulo-propinas-1099"
          className="lg:col-span-6 bg-[#16161A] border border-[#26262E] rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-6"
        >
          <div className="pb-4 border-b border-[#26262E]">
            <span className="text-xs font-mono-tabular uppercase tracking-widest text-[#22C55E] font-bold">
              4. SEPARACIÓN FISCAL 1099 · SCRANTON, PA
            </span>
            <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
              💸 Enviar Propina Directa a mi Barbero
            </h3>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#22C55E]/40 text-xs text-[#E4E4E7] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
            <span>
              <strong>100% Directo al Barbero (1099):</strong> Tu propina va directamente al CashApp, Venmo o Zelle personal del barbero independiente sin pasar por la cuenta comercial de la barbería.
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                1. Selecciona tu Barbero
              </label>
              <select
                value={selectedTipChairId}
                onChange={(e) => setSelectedTipChairId(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-sm font-bold text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              >
                {barberTipConfigs.map((b) => (
                  <option key={b.chairId} value={b.chairId}>
                    Silla #0{b.chairNumber} · {b.barberName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                2. Monto de Propina ($ USD)
              </label>
              <div className="grid grid-cols-4 gap-2 mb-2.5">
                {[5, 10, 15, 20].map((amt) => {
                  const isSelected =
                    customTipAmount === '' && selectedTipAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedTipAmount(amt);
                        setCustomTipAmount('');
                      }}
                      className={`min-h-[48px] rounded-xl font-mono-tabular text-sm font-bold border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] shadow-md'
                          : 'bg-[#0B0B0D] text-[#F4F4F6] border-[#26262E] hover:border-[#D9A05B]'
                      }`}
                    >
                      ${amt}
                    </button>
                  );
                })}
              </div>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="O escribe un monto libre en $ USD (ej. 25)"
                value={customTipAmount}
                onChange={(e) => setCustomTipAmount(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 text-xs sm:text-sm font-mono-tabular bg-[#0B0B0D] border border-[#26262E] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F4F4F6] mb-1.5">
                3. Plataforma Directa del Barbero
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPaymentPlatform('cashapp')}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                    selectedPaymentPlatform === 'cashapp'
                      ? 'bg-[#22C55E] text-[#0B0B0D] border-[#22C55E]'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                  }`}
                >
                  CashApp
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPaymentPlatform('venmo')}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                    selectedPaymentPlatform === 'venmo'
                      ? 'bg-[#38bdf8] text-[#0B0B0D] border-[#38bdf8]'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                  }`}
                >
                  Venmo
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPaymentPlatform('zelle')}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                    selectedPaymentPlatform === 'zelle'
                      ? 'bg-[#a855f7] text-[#F4F4F6] border-[#a855f7]'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E]'
                  }`}
                >
                  Zelle
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1.5 text-center sm:text-left">
                <div className="text-[11px] font-mono-tabular uppercase text-[#A1A1AA]">
                  CUENTA PERSONAL DE {activeBarberTipConfig.nickname.toUpperCase()}
                </div>
                <div className="font-mono-tabular text-base font-bold text-[#D9A05B] break-all">
                  {activePlatformHandle}
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyTipHandle}
                    className="min-h-[42px] px-3 py-1.5 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-semibold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedHandle ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span className="text-[#22C55E]">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#D9A05B]" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>

                  <a
                    href={directTipPaymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 py-1.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#0B0B0D] text-xs font-bold flex items-center gap-1.5 shadow-md"
                  >
                    <span>
                      Enviar ${effectiveTipUsd} USD a{' '}
                      {activeBarberTipConfig.nickname}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <PersonalQrSvg
                code={`${activePlatformHandle}-${effectiveTipUsd}`}
                size={94}
                encodeAsLoyalty={false}
              />
            </div>
          </div>
        </section>
      </div>

      <JukeboxDrawer
        isOpen={isJukeboxOpen}
        onClose={() => setIsJukeboxOpen(false)}
        defaultClientName={authenticatedClient.clientName}
      />
      <QuickPayTipModal
        isOpen={isQuickPayModalOpen}
        onClose={() => setIsQuickPayModalOpen(false)}
        initialChairId={selectedTipChairId}
        chairsList={chairs}
      />
      <MembershipsModal
        isOpen={isMembershipsModalOpen}
        onClose={() => setIsMembershipsModalOpen(false)}
        clientName={authenticatedClient.clientName}
      />
      <WatchPartyManagerModal
        isOpen={isWatchPartyAdminOpen}
        onClose={() => setIsWatchPartyAdminOpen(false)}
        onAwardVipPoints={(pts) => {
          onUpdateClient({
            ...authenticatedClient,
            pointsBalance: authenticatedClient.pointsBalance + pts,
          });
        }}
      />
    </div>
  );
};
