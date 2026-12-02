/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Camera,
  Scissors,
  SplitSquareVertical,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  User,
  Phone,
  Calendar,
  ArrowLeft,
} from 'lucide-react';
import {
  HairStyle,
  HairColorPreference,
  TryOnState,
  TryOnWizardStep,
  BookingPayload,
} from '../types/hairstyle';
import {
  HAIRSTYLES_CATALOG,
  DEMO_CLIENT_PORTRAIT_URL,
  PROGRESSIVE_AI_LOADING_STEPS,
} from '../data/hairstyles';
import {
  CameraCapture,
  stopAllActiveCameraStreams,
} from './CameraCapture';
import { StyleSelectionStep } from './StyleSelectionStep';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { useBarberShop } from '../context/BarberShopContext';
import {
  NORMALIZED_TRYON_WIDTH,
  NORMALIZED_TRYON_HEIGHT,
  normalizeImageToAspect,
} from '../utils/imageNormalization';
import { CloseButton } from './ui/CloseButton';
import { useEscapeKey } from '../hooks/useEscapeKey';

export interface BarberOption {
  id: string;
  number: number;
  barberName: string;
  specialty: string;
}

export interface HairTryOnWizardProps {
  brandName?: string;
  availableBarbers?: BarberOption[];
  onBookingConfirmed?: (payload: BookingPayload) => void;
  onClose?: () => void;
}

const DEFAULT_BARBERS: BarberOption[] = [
  {
    id: 'chair-1',
    number: 1,
    barberName: 'Kelvin "El Cirujano" Valdez',
    specialty: 'Skin Fade & Cerquillo Quirúrgico a Navaja',
  },
  {
    id: 'chair-2',
    number: 2,
    barberName: 'Wilmer "La Máquina" Peña',
    specialty: 'Taper Urbano & Diseño de Barba',
  },
  {
    id: 'chair-3',
    number: 3,
    barberName: 'Starlin "El Clásico" Rosario',
    specialty: 'Tijera Ejecutiva & Toalla Caliente',
  },
  {
    id: 'chair-4',
    number: 4,
    barberName: 'Brayan "Flow RD" Almonte',
    specialty: 'Burst Fade, Mullet & Colorimetría',
  },
];

const WIZARD_STEPS: Array<{
  step: TryOnWizardStep;
  code: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    step: 1,
    code: '01',
    title: 'Captura',
    subtitle: 'Rostro frontal',
    icon: Camera,
  },
  {
    step: 2,
    code: '02',
    title: 'Estilo',
    subtitle: 'Catálogo real',
    icon: Scissors,
  },
  {
    step: 3,
    code: '03',
    title: 'Comparar',
    subtitle: 'Antes y después',
    icon: SplitSquareVertical,
  },
  {
    step: 4,
    code: '04',
    title: 'Reserva',
    subtitle: 'Confirmar turno',
    icon: CalendarCheck,
  },
];

/**
 * Convierte una URL o DataURL de imagen en un Blob válido para @gradio/client
 */
async function imageUrlToBlob(imageUrl: string): Promise<Blob> {
  const response = await fetch(imageUrl);
  return await response.blob();
}

export const HairTryOnWizard: React.FC<HairTryOnWizardProps> = ({
  brandName = 'LA BARBERÍA RD · CABALLERO LAB',
  availableBarbers = DEFAULT_BARBERS,
  onBookingConfirmed,
  onClose,
}) => {
  const { setAttachedTryOnCut } = useBarberShop();

  const handleSafeCloseWizard = () => {
    stopAllActiveCameraStreams();
    if (onClose) {
      onClose();
    }
  };

  useEscapeKey(handleSafeCloseWizard, Boolean(onClose), {
    lockBodyScroll: false,
  });
  const [state, setState] = useState<TryOnState>({
    currentStep: 1,
    normalizedOriginalImage: null,
    normalizedDimensions: null,
    isDemoPortrait: false,
    selectedStyle: HAIRSTYLES_CATALOG[0],
    colorPreference: 'natural',
    generatedImageUrl: null,
    isGenerating: false,
    loadingStepIndex: 0,
    generationSource: null,
    errorCode: null,
    errorMessage: null,
  });
  const [isAutoRetrying, setIsAutoRetrying] = useState(false);

  // Estado del formulario de Paso 04 (Reserva)
  const todayIso = new Date().toISOString().split('T')[0];
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [selectedBarberId, setSelectedBarberId] = useState(
    availableBarbers[0]?.id || 'chair-1'
  );
  const [preferredDate, setPreferredDate] = useState(todayIso);
  const [preferredTime, setPreferredTime] = useState('16:00');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<BookingPayload | null>(null);
  const [bookingFormError, setBookingFormError] = useState<string | null>(null);

  const canNavigateToStep = (targetStep: TryOnWizardStep): boolean => {
    if (state.isGenerating) return false;
    if (targetStep === 1) return true;
    if (targetStep === 2) return Boolean(state.normalizedOriginalImage);
    if (targetStep === 3) {
      return Boolean(state.normalizedOriginalImage && state.generatedImageUrl);
    }
    if (targetStep === 4) {
      return Boolean(state.normalizedOriginalImage && state.generatedImageUrl);
    }
    return false;
  };

  /**
   * Normaliza la foto capturada/subida exactamente a 768x1024 (3:4, JPEG calidad 0.88) antes de pasar al Paso 02.
   * Esta imagen (`normalizedOriginalImage`) se usa tanto para "ANTES" como entrada exacta de la IA.
   */
  const handlePhotoConfirmed = async (dataUrl: string, isDemoPortrait: boolean) => {
    try {
      const normalized = await normalizeImageToAspect(
        dataUrl,
        NORMALIZED_TRYON_WIDTH,
        NORMALIZED_TRYON_HEIGHT,
        { quality: 0.88 }
      );
      setState((prev) => ({
        ...prev,
        normalizedOriginalImage: normalized.dataUrl,
        normalizedDimensions: {
          width: normalized.width,
          height: normalized.height,
        },
        isDemoPortrait,
        generatedImageUrl: null,
        generationSource: null,
        currentStep: 2,
        errorCode: null,
        errorMessage: null,
      }));
    } catch {
      setState((prev) => ({
        ...prev,
        errorCode: 'INVALID_IMAGE',
        errorMessage:
          'No se pudo normalizar la imagen capturada a 768×1024. Intenta tomar o subir otra fotografía.',
      }));
    }
  };

  const handleSelectStyle = (style: HairStyle) => {
    setState((prev) => ({
      ...prev,
      selectedStyle: style,
      errorCode: null,
      errorMessage: null,
    }));
  };

  const handleChangeColorPreference = (colorPreference: HairColorPreference) => {
    setState((prev) => ({
      ...prev,
      colorPreference,
      errorCode: null,
      errorMessage: null,
    }));
  };

  /**
   * Ejecuta la transferencia capilar preservando 100% el rostro, tono de piel, expresión,
   * ropa y fondo del cliente (modificando únicamente la región del cabello y cerquillo).
   *
   * Incluye:
   * - Pre-compresión 768x1024 JPEG (0.88) para evitar Payload Too Large en Gradio.
   * - Auto-Retry silencioso (1 reintento automático tras 4 segundos) si el servidor devuelve `SPACE_SLEEPING`.
   */
  const handleGenerateHairTryOn = async () => {
    if (!state.normalizedOriginalImage || state.isGenerating) return;

    setIsAutoRetrying(false);
    setState((prev) => ({
      ...prev,
      isGenerating: true,
      loadingStepIndex: 0,
      errorCode: null,
      errorMessage: null,
    }));

    // Progreso por etapas sincronizado con 0-5s, 5-15s y 15-30s+
    const stepTimer1 = setTimeout(() => {
      setState((prev) =>
        prev.isGenerating ? { ...prev, loadingStepIndex: 1 } : prev
      );
    }, 5000);
    const stepTimer2 = setTimeout(() => {
      setState((prev) =>
        prev.isGenerating ? { ...prev, loadingStepIndex: 2 } : prev
      );
    }, 15000);

    try {
      // 1. Pre-procesamiento obligatorio en Canvas oculto 768x1024 (3:4) JPEG calidad 0.88
      const normalizedSource = await normalizeImageToAspect(
        state.normalizedOriginalImage,
        NORMALIZED_TRYON_WIDTH,
        NORMALIZED_TRYON_HEIGHT,
        { quality: 0.88 }
      );

      const callBackendTransfer = async () => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 50000);

        try {
          const apiResponse = await fetch('/api/generate-hairstyle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              faceImageBase64: normalizedSource.dataUrl,
              hairStyleImageUrl: state.selectedStyle.imageUrl,
              styleId: state.selectedStyle.id,
              colorPreference: state.colorPreference,
              width: NORMALIZED_TRYON_WIDTH,
              height: NORMALIZED_TRYON_HEIGHT,
              preserveIdentity: true,
              prompt: state.selectedStyle.technicalConfig.inpaintingPrompt,
              negativePrompt: state.selectedStyle.technicalConfig.negativePrompt,
            }),
            signal: controller.signal,
          });

          const contentType = apiResponse.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const data = await apiResponse.json();
            return { ok: apiResponse.ok, data };
          }
          return { ok: false, data: null };
        } finally {
          clearTimeout(timeoutId);
        }
      };

      let rawGeneratedImageUrl: string | null = null;
      let activeSource: TryOnState['generationSource'] = 'hairfastgan-live';
      let serverErrorCode: TryOnState['errorCode'] = null;
      let serverErrorMessage: string | null = null;

      // Primer intento contra el backend multi-fallback
      try {
        let attempt = await callBackendTransfer();

        // Auto-Retry Silencioso: si devuelve Cold Start (SPACE_SLEEPING), esperar 4s y reintentar 1 vez automáticamente
        if (
          (!attempt.ok || !attempt.data?.success) &&
          attempt.data?.code === 'SPACE_SLEEPING'
        ) {
          setIsAutoRetrying(true);
          await new Promise((resolve) => setTimeout(resolve, 4000));
          attempt = await callBackendTransfer();
          setIsAutoRetrying(false);
        }

        if (attempt.ok && attempt.data?.success && attempt.data?.resultImageUrl) {
          rawGeneratedImageUrl = attempt.data.resultImageUrl;
          activeSource = attempt.data.source || 'hairfastgan-live';
        } else if (attempt.data) {
          serverErrorCode = attempt.data.code || 'SPACE_SLEEPING';
          serverErrorMessage = attempt.data.message || null;
        }
      } catch {
        setIsAutoRetrying(false);
      }

      // Respaldo cliente @gradio/client si el servidor no devolvió JSON
      if (!rawGeneratedImageUrl && !serverErrorMessage) {
        try {
          const { Client, handle_file } = await import('@gradio/client');
          const styleBlob = await imageUrlToBlob(state.selectedStyle.imageUrl);

          const gradioPromise = (async () => {
            const app = await Client.connect('AIRI-Institute/HairFastGAN');
            const colorBlob =
              state.colorPreference === 'style' ? styleBlob : normalizedSource.blob;

            const result = await app.predict('/swap_hair', {
              face: handle_file(normalizedSource.blob),
              shape: handle_file(styleBlob),
              color: handle_file(colorBlob),
              blending: 'Article',
              poisson_iters: 0,
              poisson_erosion: 15,
            });

            const outputData = result?.data as
              | Array<{ url?: string } | string>
              | undefined;
            const firstItem = outputData?.[0];
            if (typeof firstItem === 'string') return firstItem;
            if (firstItem && typeof firstItem === 'object' && firstItem.url) {
              return firstItem.url;
            }
            return null;
          })();

          const timeoutPromise = new Promise<null>((resolve) =>
            setTimeout(() => resolve(null), 35000)
          );

          rawGeneratedImageUrl = await Promise.race([
            gradioPromise,
            timeoutPromise,
          ]);
        } catch {
          rawGeneratedImageUrl = null;
        }
      }

      // PROHIBIDO sustituir por foto de catálogo: si no hubo salida real de IA, mostrar error con su código
      if (!rawGeneratedImageUrl) {
        setState((prev) => ({
          ...prev,
          normalizedOriginalImage: normalizedSource.dataUrl,
          normalizedDimensions: {
            width: normalizedSource.width,
            height: normalizedSource.height,
          },
          isGenerating: false,
          errorCode: serverErrorCode || 'SPACE_SLEEPING',
          errorMessage:
            serverErrorMessage ||
            'El servidor gratuito de Hugging Face estaba despertando o con cola saturada. Tu foto original se mantiene intacta: pulsa "Reintentar" en unos segundos o configura HF_TOKEN en .env.local.',
        }));
        return;
      }

      // Normalizar también la imagen resultante a 768x1024 (JPEG 0.88) para garantizar coordenadas 1:1 en BeforeAfterSlider
      let finalAlignedAfterUrl = rawGeneratedImageUrl;
      try {
        const normalizedAfter = await normalizeImageToAspect(
          rawGeneratedImageUrl,
          NORMALIZED_TRYON_WIDTH,
          NORMALIZED_TRYON_HEIGHT,
          { quality: 0.88 }
        );
        finalAlignedAfterUrl = normalizedAfter.dataUrl;
      } catch {
        // Si el origen externo no envía CORS para Canvas, la URL directa se renderiza con CSS simétrico estricto
      }

      setState((prev) => ({
        ...prev,
        normalizedOriginalImage: normalizedSource.dataUrl,
        normalizedDimensions: {
          width: normalizedSource.width,
          height: normalizedSource.height,
        },
        generatedImageUrl: finalAlignedAfterUrl,
        generationSource: activeSource,
        isGenerating: false,
        loadingStepIndex: PROGRESSIVE_AI_LOADING_STEPS.length - 1,
        errorCode: null,
        errorMessage: null,
        currentStep: 3,
      }));
    } catch {
      setState((prev) => ({
        ...prev,
        isGenerating: false,
        errorCode: 'INVALID_IMAGE',
        errorMessage:
          'Ocurrió un error al preparar tu fotografía para la transferencia capilar. Por favor, intenta nuevamente.',
      }));
    } finally {
      setIsAutoRetrying(false);
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
    }
  };

  const handleConfirmBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingFormError(null);

    const cleanName = clientName.trim();
    const cleanPhone = clientPhone.replace(/[^\d+]/g, '');

    if (cleanName.length < 2) {
      setBookingFormError('Por favor ingresa tu nombre completo para confirmar el turno.');
      return;
    }

    if (cleanPhone.length < 8) {
      setBookingFormError('Ingresa un número de WhatsApp válido para enviarte la confirmación.');
      return;
    }

    const chosenBarber =
      availableBarbers.find((b) => b.id === selectedBarberId) || availableBarbers[0];

    const payload: BookingPayload = {
      clientName: cleanName,
      clientPhone: cleanPhone,
      preferredDate,
      preferredTime,
      barberName: chosenBarber.barberName,
      chairId: chosenBarber.id,
      selectedStyle: state.selectedStyle,
      colorPreference: state.colorPreference,
      previewImageUrl: state.generatedImageUrl || state.normalizedOriginalImage || state.selectedStyle.imageUrl,
      userOriginalPhotoUrl: state.normalizedOriginalImage || DEMO_CLIENT_PORTRAIT_URL,
      notes: bookingNotes.trim() || undefined,
    };

    setBookingSuccess(payload);
    if (onBookingConfirmed) {
      onBookingConfirmed(payload);
    }
  };

  return (
    <div className="bg-[#0B0B0D] text-[#F4F4F6] rounded-3xl border border-[#26262E] p-4 sm:p-6 md:p-8 space-y-8">
      {/* =====================================================================
          BARRA SUPERIOR DE PROGRESO (STEPPER UI — 4 VISTAS LIMPIAS + CERRAR PROBADOR)
         ===================================================================== */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#26262E]">
          <div>
            <div className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B]">
              {brandName} · EXPERIENCIA VIRTUAL IA
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F4F4F6] mt-1">
              Prueba Virtual de Corte de Cabello
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start md:self-center">
            <div className="px-3 py-2 rounded-xl bg-[#16161A] border border-[#26262E] text-xs text-[#A1A1AA]">
              Paso activo:{' '}
              <strong className="text-[#D9A05B] font-mono-tabular">
                0{state.currentStep} / 04
              </strong>
            </div>

            {onClose && (
              <CloseButton
                onClick={handleSafeCloseWizard}
                label="Cerrar Probador"
                alwaysShowLabel
              />
            )}
          </div>
        </div>

        {/* Stepper Táctil de 4 Pasos */}
        <nav
          aria-label="Progreso de Prueba Virtual"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {WIZARD_STEPS.map((item) => {
            const Icon = item.icon;
            const isActive = state.currentStep === item.step;
            const isCompleted = state.currentStep > item.step;
            const isEnabled = canNavigateToStep(item.step);

            return (
              <button
                key={item.step}
                type="button"
                disabled={!isEnabled}
                onClick={() => {
                  if (isEnabled) {
                    setState((prev) => ({ ...prev, currentStep: item.step }));
                  }
                }}
                className={`text-left p-4 rounded-2xl border transition-all flex items-center gap-3.5 ${
                  isActive
                    ? 'bg-[#16161A] border-2 border-[#D9A05B] shadow-lg cursor-pointer'
                    : isCompleted
                    ? 'bg-[#16161A]/80 border-[#22c55e]/50 hover:border-[#D9A05B] cursor-pointer'
                    : isEnabled
                    ? 'bg-[#16161A]/50 border-[#26262E] hover:border-[#D9A05B]/50 cursor-pointer'
                    : 'bg-[#16161A]/30 border-[#1E1E24] opacity-50 cursor-not-allowed'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-mono-tabular text-xs font-bold ${
                    isActive
                      ? 'bg-[#D9A05B] text-[#0B0B0D]'
                      : isCompleted
                      ? 'bg-[#22c55e]/20 text-[#22c55e] border border-[#22c55e]/40'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border border-[#26262E]'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#D9A05B]">
                    {item.code} · {item.title}
                  </div>
                  <div className="text-xs font-semibold text-[#F4F4F6] truncate">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* =====================================================================
          VISTA 01: CAPTURA DE ROSTRO
         ===================================================================== */}
      {state.currentStep === 1 && (
        <CameraCapture
          currentPhotoUrl={state.normalizedOriginalImage}
          onPhotoConfirmed={handlePhotoConfirmed}
        />
      )}

      {/* =====================================================================
          VISTA 02: SELECCIÓN DE ESTILO (SPLIT LADO A LADO + CATÁLOGO REAL)
         ===================================================================== */}
      {state.currentStep === 2 && state.normalizedOriginalImage && (
        <StyleSelectionStep
          userPhotoUrl={state.normalizedOriginalImage}
          selectedStyle={state.selectedStyle}
          colorPreference={state.colorPreference}
          isGenerating={state.isGenerating}
          loadingStepIndex={state.loadingStepIndex}
          errorCode={state.errorCode}
          errorMessage={state.errorMessage}
          isAutoRetrying={isAutoRetrying}
          onSelectStyle={handleSelectStyle}
          onChangeColorPreference={handleChangeColorPreference}
          onGenerateTryOn={handleGenerateHairTryOn}
          onBackToCamera={() =>
            setState((prev) => ({
              ...prev,
              currentStep: 1,
              errorCode: null,
              errorMessage: null,
            }))
          }
        />
      )}

      {/* =====================================================================
          VISTA 03: COMPARAR (BEFORE / AFTER SLIDER TÁCTIL 1:1)
         ===================================================================== */}
      {state.currentStep === 3 &&
        state.normalizedOriginalImage &&
        state.generatedImageUrl && (
          <BeforeAfterSlider
            beforeImageUrl={state.normalizedOriginalImage}
            afterImageUrl={state.generatedImageUrl}
            selectedStyle={state.selectedStyle}
            colorPreference={state.colorPreference}
            normalizedDimensions={state.normalizedDimensions}
            onProceedToBooking={() => {
              setAttachedTryOnCut({
                styleId: state.selectedStyle.id,
                styleName: state.selectedStyle.name,
                previewImageUrl: state.generatedImageUrl!,
                colorPreference: state.colorPreference,
              });
              setBookingSuccess(null);
              setState((prev) => ({ ...prev, currentStep: 4 }));
            }}
            onBackToStyles={() =>
              setState((prev) => ({ ...prev, currentStep: 2 }))
            }
          />
        )}

      {/* =====================================================================
          VISTA 04: RESERVA CON FOTO DEL CORTE ELEGIDO ADJUNTA
         ===================================================================== */}
      {state.currentStep === 4 && (
        <div className="bg-[#16161A] border border-[#26262E] rounded-2xl p-6 md:p-8 shadow-2xl">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
              <div>
                <span className="text-xs uppercase tracking-widest text-[#D9A05B] font-semibold">
                  Paso 04 · Confirmación de Turno
                </span>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F4F6] mt-1">
                  Reserva tu silla con referencia visual adjunta
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Tu barbero recibirá la fotografía exacta del corte elegido para garantizar precisión total.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({ ...prev, currentStep: 3 }))
                }
                className="self-start sm:self-auto min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#0B0B0D] text-[#F4F4F6] border border-[#2E2E38] rounded-xl hover:border-[#D9A05B] transition-colors flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[#D9A05B]" />
                <span>Volver al comparador</span>
              </button>
            </div>

            {bookingSuccess ? (
              <div className="p-6 md:p-8 rounded-2xl bg-[#0B0B0D] border-2 border-[#22c55e] space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#22c55e]/20 border border-[#22c55e] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6 text-[#22c55e]" />
                  </div>
                  <div>
                    <div className="text-xs font-mono-tabular uppercase text-[#22c55e] font-bold">
                      RESERVA CONFIRMADA CON REFERENCIA IA
                    </div>
                    <h3 className="font-display text-2xl font-bold text-[#F4F4F6] mt-0.5">
                      ¡Tu silla está lista, {bookingSuccess.clientName}!
                    </h3>
                    <p className="text-xs text-[#A1A1AA] mt-1">
                      Hemos adjuntado tu prueba virtual de{' '}
                      <strong className="text-[#D9A05B]">
                        {bookingSuccess.selectedStyle.name}
                      </strong>{' '}
                      a la ficha de{' '}
                      <strong className="text-[#F4F4F6]">
                        {bookingSuccess.barberName}
                      </strong>{' '}
                      para el {bookingSuccess.preferredDate} a las{' '}
                      {bookingSuccess.preferredTime}.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingSuccess(null);
                      setState((prev) => ({ ...prev, currentStep: 2 }));
                    }}
                    className="min-h-[46px] px-5 py-2.5 text-xs font-semibold bg-[#16161A] text-[#F4F4F6] border border-[#2E2E38] rounded-xl hover:border-[#D9A05B] cursor-pointer"
                  >
                    Probar otro estilo
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Columna Izquierda: Tarjeta Visual del Corte Elegido Adjunto */}
                <div className="lg:col-span-5 bg-[#0B0B0D] border-2 border-[#D9A05B] rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 bg-[#16161A] border-b border-[#26262E] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#D9A05B] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Referencia Adjunta</span>
                    </span>
                    <span className="text-xs font-mono-tabular font-bold text-[#F4F4F6]">
                      ${state.selectedStyle.priceUsd} USD
                    </span>
                  </div>

                  <div className="relative aspect-[3/4] w-full bg-[#0B0B0D]">
                    <img
                      src={
                        state.generatedImageUrl || state.selectedStyle.imageUrl
                      }
                      alt={state.selectedStyle.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                      <span>{state.selectedStyle.category}</span>
                      <span className="flex items-center gap-1 font-mono-tabular">
                        <Clock className="w-3.5 h-3.5 text-[#D9A05B]" />
                        {state.selectedStyle.durationMinutes} min
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-[#F4F4F6]">
                      {state.selectedStyle.name}
                    </h3>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed">
                      {state.selectedStyle.commercialDescription}
                    </p>
                  </div>
                </div>

                {/* Columna Derecha: Formulario de Confirmación de Cita */}
                <form
                  onSubmit={handleConfirmBookingSubmit}
                  className="lg:col-span-7 bg-[#0B0B0D] border border-[#26262E] rounded-2xl p-6 space-y-5"
                >
                  <h3 className="font-display text-xl font-semibold text-[#F4F4F6] pb-3 border-b border-[#26262E]">
                    Datos para tu reserva en silla
                  </h3>

                  {bookingFormError && (
                    <div className="p-3.5 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-xs text-[#fca5a5]">
                      {bookingFormError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                        Tu Nombre Completo
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#D9A05B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          placeholder="Ej. Carlos Gómez"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#16161A] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                        WhatsApp de Contacto
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#D9A05B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          placeholder="Ej. 8095550199"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#16161A] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                      Selecciona tu Barbero / Estación
                    </label>
                    <select
                      value={selectedBarberId}
                      onChange={(e) => setSelectedBarberId(e.target.value)}
                      className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#16161A] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                    >
                      {availableBarbers.map((barber) => (
                        <option key={barber.id} value={barber.id}>
                          Silla #0{barber.number} — {barber.barberName} ({barber.specialty})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                        Fecha
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-[#D9A05B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="date"
                          min={todayIso}
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#16161A] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                        Hora Preferida
                      </label>
                      <select
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#16161A] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                      >
                        {[
                          '09:00',
                          '10:00',
                          '11:00',
                          '12:00',
                          '14:00',
                          '15:00',
                          '16:00',
                          '17:00',
                          '18:00',
                          '19:00',
                        ].map((slot) => (
                          <option key={slot} value={slot}>
                            {slot} hrs
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                      Indicaciones adicionales para el barbero (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Cerquillo natural sin marcar demasiado las esquinas"
                      value={bookingNotes}
                      onChange={(e) => setBookingNotes(e.target.value)}
                      className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#16161A] border border-[#2E2E38] rounded-xl text-[#F4F4F6] focus:border-[#D9A05B] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[54px] px-6 py-4 text-base font-semibold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xl"
                  >
                    <CalendarCheck className="w-5 h-5" />
                    <span>
                      Confirmar Turno con {state.selectedStyle.name} (${state.selectedStyle.priceUsd} USD)
                    </span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
