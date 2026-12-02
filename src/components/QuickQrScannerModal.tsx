/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Escáner Rápido QR ("Quick Scan") con cámara del dispositivo para los paneles Barbero y Admin.
 * Lee el Código QR de Lealtad del cliente en tiempo real (BarcodeDetector + fallback jsQR),
 * soporta lectura desde imagen o código manual, y ejecuta automáticamente:
 * - Abrir Ficha Técnica / Perfil completo del cliente, o
 * - Check-In automático (cita pendiente de hoy o ingreso inmediato a la Fila Walk-In).
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  QrCode,
  Camera,
  X,
  RefreshCw,
  CheckCircle2,
  UserCheck,
  FileSearch,
  AlertCircle,
  Upload,
  Keyboard,
  Crown,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { ClientTechnicalHairSpec } from '../types/operations1099';
import {
  getClientVipLevel,
  parseClientFromQrPayload,
} from '../utils/clientDirectoryStore';
import { CloseButton } from './ui/CloseButton';
import { useEscapeKey } from '../hooks/useEscapeKey';

export type QuickScanActionMode = 'open_profile' | 'quick_checkin';

export interface QuickScanCompletedPayload {
  client: ClientTechnicalHairSpec;
  action: QuickScanActionMode;
  rawQrText: string;
}

export interface QuickQrScannerModalProps {
  isOpen: boolean;
  roleLabel: 'Barbero' | 'Admin';
  defaultAction?: QuickScanActionMode;
  clients: ClientTechnicalHairSpec[];
  onClose: () => void;
  onScanMatched: (payload: QuickScanCompletedPayload) => {
    summaryTitle: string;
    summaryDetail: string;
  };
  onOpenMatchedProfile?: (client: ClientTechnicalHairSpec) => void;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: {
      formats?: string[];
    }) => BarcodeDetectorLike;
  }
}

function playSuccessChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 350);
  } catch {
    // Silencioso si el navegador bloquea Web Audio
  }
}

export const QuickQrScannerModal: React.FC<QuickQrScannerModalProps> = ({
  isOpen,
  roleLabel,
  defaultAction = 'open_profile',
  clients,
  onClose,
  onScanMatched,
  onOpenMatchedProfile,
}) => {
  const [actionMode, setActionMode] =
    useState<QuickScanActionMode>(defaultAction);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [cameraState, setCameraState] = useState<
    'starting' | 'active' | 'error'
  >('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [matchedResult, setMatchedResult] = useState<{
    client: ClientTechnicalHairSpec;
    action: QuickScanActionMode;
    summaryTitle: string;
    summaryDetail: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDecodeAtRef = useRef<number>(0);
  const lockRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);

  // Sincronizar acción inicial al abrir
  useEffect(() => {
    if (isOpen) {
      setActionMode(defaultAction);
      setMatchedResult(null);
      setScanError(null);
      setManualInput('');
      lockRef.current = false;
    }
  }, [isOpen, defaultAction]);

  // Al abrir perfil automáticamente tras escaneo QR, cerrar el modal tras breve confirmación
  // para que el barbero/admin vea el scroll suave y el enfoque visual en la ficha técnica
  useEffect(() => {
    if (!isOpen || !matchedResult || matchedResult.action !== 'open_profile') {
      return;
    }
    const timer = window.setTimeout(() => {
      onClose();
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [isOpen, matchedResult, onClose]);

  const stopCameraStream = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDecodedRawText = useCallback(
    (rawText: string) => {
      if (lockRef.current) return;
      const client = parseClientFromQrPayload(rawText, clients);
      if (!client) {
        setScanError(
          `Código leído ("${rawText.slice(0, 36)}"), pero no coincide con ningún cliente registrado.`
        );
        return;
      }

      lockRef.current = true;
      setScanError(null);
      playSuccessChime();
      stopCameraStream();

      const outcome = onScanMatched({
        client,
        action: actionMode,
        rawQrText: rawText,
      });

      setMatchedResult({
        client,
        action: actionMode,
        summaryTitle: outcome.summaryTitle,
        summaryDetail: outcome.summaryDetail,
      });
    },
    [actionMode, clients, onScanMatched, stopCameraStream]
  );

  // Inicializar cámara y bucle de lectura QR en tiempo real
  useEffect(() => {
    if (!isOpen || matchedResult) {
      stopCameraStream();
      return;
    }

    let cancelled = false;

    // Preparar BarcodeDetector nativo si el navegador lo soporta
    if (typeof window !== 'undefined' && window.BarcodeDetector && !detectorRef.current) {
      try {
        detectorRef.current = new window.BarcodeDetector({
          formats: ['qr_code'],
        });
      } catch {
        detectorRef.current = null;
      }
    }

    const startCamera = async () => {
      setCameraState('starting');
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('error');
        setCameraError(
          'Tu navegador no expone acceso a la cámara. Puedes subir una captura del QR o ingresar el código VIP manualmente.'
        );
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: facingMode },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          // Fallback genérico para laptops o dispositivos sin selector de cámara trasera
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }
        setCameraState('active');

        const scanFrame = async (timestamp: number) => {
          if (cancelled || lockRef.current) return;

          if (
            timestamp - lastDecodeAtRef.current >= 140 &&
            videoRef.current &&
            videoRef.current.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA
          ) {
            lastDecodeAtRef.current = timestamp;
            const vid = videoRef.current;

            // 1. Intento ultrarrápido con BarcodeDetector nativo
            if (detectorRef.current) {
              try {
                const detected = await detectorRef.current.detect(vid);
                const firstVal = detected.find((d) => d.rawValue)?.rawValue;
                if (firstVal) {
                  handleDecodedRawText(firstVal);
                  return;
                }
              } catch {
                // Continuar al decodificador jsQR universal
              }
            }

            // 2. Decodificador universal jsQR vía canvas oculto
            const canvas = canvasRef.current;
            if (canvas && vid.videoWidth > 0 && vid.videoHeight > 0) {
              const targetW = Math.min(640, vid.videoWidth);
              const scale = targetW / vid.videoWidth;
              const targetH = Math.round(vid.videoHeight * scale);
              if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
              }
              const ctx = canvas.getContext('2d', {
                willReadFrequently: true,
              });
              if (ctx) {
                ctx.drawImage(vid, 0, 0, targetW, targetH);
                const imageData = ctx.getImageData(0, 0, targetW, targetH);
                const qrCode = jsQR(
                  imageData.data,
                  imageData.width,
                  imageData.height,
                  { inversionAttempts: 'attemptBoth' }
                );
                if (qrCode?.data) {
                  handleDecodedRawText(qrCode.data);
                  return;
                }
              }
            }
          }

          rafRef.current = requestAnimationFrame(scanFrame);
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        if (cancelled) return;
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setCameraError(
            'Permiso de cámara denegado. Habilita la cámara en tu navegador o usa "Subir Imagen QR" / "Código Manual" abajo.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setCameraError(
            'No se detectó cámara en este dispositivo. Usa "Subir Imagen QR" o ingresa el código VIP manualmente.'
          );
        } else {
          setCameraError(
            'No se pudo iniciar la cámara en este momento. Puedes subir una foto del QR o escribir el código VIP.'
          );
        }
        setCameraState('error');
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, facingMode, matchedResult, handleDecodedRawText, stopCameraStream]);

  // Subir captura/foto de QR desde galería o escritorio
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        const maxSide = 900;
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(
          imageData.data,
          imageData.width,
          imageData.height,
          { inversionAttempts: 'attemptBoth' }
        );
        if (decoded?.data) {
          handleDecodedRawText(decoded.data);
        } else {
          setScanError(
            'No se encontró un código QR válido en esa imagen. Asegúrate de que el QR sea nítido y esté completo.'
          );
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    setScanError(null);
    handleDecodedRawText(manualInput.trim());
  };

  const handleScanAnother = () => {
    lockRef.current = false;
    setMatchedResult(null);
    setScanError(null);
    setManualInput('');
  };

  const handleSafeCloseScanner = useCallback(() => {
    stopCameraStream();
    onClose();
  }, [stopCameraStream, onClose]);

  useEscapeKey(handleSafeCloseScanner, isOpen);

  if (!isOpen) return null;

  const matchedVip = matchedResult
    ? getClientVipLevel(matchedResult.client.pointsBalance)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-scan-modal-title"
      onClick={handleSafeCloseScanner}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-[#16161A] border-2 border-[#D9A05B] rounded-3xl shadow-2xl overflow-hidden my-auto"
      >
        {/* Cabecera del Escáner */}
        <div className="p-4 sm:p-5 border-b border-[#26262E] flex items-center justify-between gap-3 bg-[#0B0B0D]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#D9A05B]/15 border border-[#D9A05B]/40 flex items-center justify-center text-[#D9A05B] shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold">
                QUICK SCAN · PANEL {roleLabel.toUpperCase()}
              </div>
              <h2
                id="quick-scan-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-[#F4F4F6] truncate"
              >
                Escáner QR de Lealtad VIP
              </h2>
            </div>
          </div>

          <CloseButton
            onClick={handleSafeCloseScanner}
            label="Cerrar"
            alwaysShowLabel
          />
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Selector de Acción Automática al Escanear */}
          {!matchedResult && (
            <div className="space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#A1A1AA]">
                Acción automática al detectar el QR:
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActionMode('open_profile')}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    actionMode === 'open_profile'
                      ? 'bg-[#D9A05B] text-[#0B0B0D] border-[#D9A05B] shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <FileSearch className="w-4 h-4 shrink-0" />
                  <span>Abrir Ficha / Perfil</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActionMode('quick_checkin')}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    actionMode === 'quick_checkin'
                      ? 'bg-[#22C55E] text-[#0B0B0D] border-[#22C55E] shadow-lg'
                      : 'bg-[#0B0B0D] text-[#A1A1AA] border-[#26262E] hover:text-[#F4F4F6]'
                  }`}
                >
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span>Check-In Automático</span>
                </button>
              </div>
            </div>
          )}

          {/* Visor de Cámara en Vivo o Tarjeta de Resultado */}
          {!matchedResult ? (
            <div className="space-y-3">
              <div className="relative w-full aspect-[4/3] sm:aspect-video rounded-2xl overflow-hidden bg-[#0B0B0D] border border-[#26262E]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    cameraState === 'active' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {/* Retícula de Enfoque cuando la cámara está activa */}
                {cameraState === 'active' && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                    <div className="relative w-52 h-52 sm:w-56 sm:h-56">
                      <span className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[#D9A05B] rounded-tl-xl" />
                      <span className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[#D9A05B] rounded-tr-xl" />
                      <span className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[#D9A05B] rounded-bl-xl" />
                      <span className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[#D9A05B] rounded-br-xl" />
                      <div className="absolute inset-x-3 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent animate-pulse shadow-[0_0_12px_#22C55E]" />
                    </div>
                    <div className="mt-3 px-3 py-1 rounded-lg bg-[#0B0B0D]/80 border border-[#26262E] text-[11px] font-mono-tabular text-[#F4F4F6]">
                      Apunta al Código QR de &ldquo;Mi Ficha&rdquo;
                    </div>
                  </div>
                )}

                {/* Estado cargando cámara */}
                {cameraState === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <Camera className="w-8 h-8 text-[#D9A05B] animate-pulse" />
                    <p className="text-xs text-[#A1A1AA]">
                      Activando cámara del dispositivo...
                    </p>
                  </div>
                )}

                {/* Estado error de cámara */}
                {cameraState === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#0B0B0D]">
                    <AlertCircle className="w-9 h-9 text-[#D9A05B]" />
                    <p className="text-xs sm:text-sm text-[#F4F4F6] max-w-sm leading-relaxed">
                      {cameraError}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setFacingMode((prev) =>
                          prev === 'environment' ? 'user' : 'environment'
                        )
                      }
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#16161A] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4 text-[#D9A05B]" />
                      <span>Reintentar cámara</span>
                    </button>
                  </div>
                )}

                {/* Botón flotante para cambiar cámara frontal/trasera */}
                {cameraState === 'active' && (
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) =>
                        prev === 'environment' ? 'user' : 'environment'
                      )
                    }
                    className="absolute top-3 right-3 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0B0B0D]/80 border border-[#26262E] hover:border-[#D9A05B] text-[11px] font-bold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer backdrop-blur-sm"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#D9A05B]" />
                    <span>Cambiar</span>
                  </button>
                )}
              </div>

              {scanError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-xs text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{scanError}</span>
                </div>
              )}

              {/* Herramientas Alternativas: Subir Imagen QR o Ingreso Manual */}
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#D9A05B]" />
                  <span>Escanear desde Imagen</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManualOpen((prev) => !prev)}
                  className="flex-1 min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Keyboard className="w-4 h-4 text-[#D9A05B]" />
                  <span>Código VIP Manual</span>
                </button>
              </div>

              {manualOpen && (
                <form
                  onSubmit={handleManualSubmit}
                  className="p-3.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E] flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="Ej. VIP-PATRON-8824 o teléfono del cliente"
                    className="flex-1 min-h-[48px] px-3.5 py-2 rounded-xl bg-[#16161A] border border-[#26262E] text-sm text-[#F4F4F6] placeholder-[#71717A] focus:outline-none focus:border-[#D9A05B]"
                  />
                  <button
                    type="submit"
                    className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold cursor-pointer shrink-0"
                  >
                    Validar
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* Confirmación Inmediata tras Escaneo Exitoso */
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-[#22C55E]/10 border-2 border-[#22C55E]/60 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono-tabular font-bold text-[#22C55E] uppercase">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>{matchedResult.summaryTitle}</span>
                  </div>
                  {matchedVip && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#D9A05B] text-[#0B0B0D] text-[11px] font-mono-tabular font-bold shrink-0">
                      <Crown className="w-3.5 h-3.5" />
                      {matchedVip.name.toUpperCase()} ·{' '}
                      {matchedResult.client.pointsBalance} PTS
                    </span>
                  )}
                </div>

                <div>
                  <div className="font-display text-2xl font-bold text-[#F4F4F6]">
                    {matchedResult.client.clientName}
                  </div>
                  <div className="text-xs font-mono-tabular text-[#A1A1AA] mt-0.5">
                    {matchedResult.client.clientPhone} · QR:{' '}
                    {matchedResult.client.vipCode}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#F4F4F6] bg-[#0B0B0D] border border-[#26262E] rounded-xl p-3">
                  {matchedResult.summaryDetail}
                </p>

                <div className="p-3 rounded-xl bg-[#0B0B0D] border border-[#26262E] text-xs text-[#A1A1AA] flex items-start gap-2">
                  <Scissors className="w-4 h-4 text-[#D9A05B] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#F4F4F6]">Ficha Técnica:</strong>{' '}
                    {matchedResult.client.fadeType} ·{' '}
                    {matchedResult.client.sideGuardNumber}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleScanAnother}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-[#0B0B0D] border border-[#26262E] hover:border-[#D9A05B] text-xs font-bold text-[#F4F4F6] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-[#D9A05B]" />
                  <span>Escanear Otro Cliente</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      matchedResult.action === 'quick_checkin' &&
                      onOpenMatchedProfile
                    ) {
                      onOpenMatchedProfile(matchedResult.client);
                    }
                    onClose();
                  }}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-[#D9A05B] hover:bg-[#E5B26F] text-[#0B0B0D] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {matchedResult.action === 'quick_checkin' &&
                    onOpenMatchedProfile
                      ? 'Enfocar Ficha Técnica'
                      : 'Ir a la Ficha'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
