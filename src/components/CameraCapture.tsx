/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Camera, RotateCcw, Upload, CheckCircle2, UserCheck, AlertCircle } from 'lucide-react';
import { DEMO_CLIENT_PORTRAIT_URL } from '../data/hairstyles';
import {
  NORMALIZED_TRYON_WIDTH,
  NORMALIZED_TRYON_HEIGHT,
  normalizeImageToAspect,
  normalizeVideoFrameToAspect,
} from '../utils/imageNormalization';
import { CloseButton } from './ui/CloseButton';

export const STOP_TRYON_CAMERA_EVENT = 'rd-stop-tryon-camera';

/**
 * Detiene de forma segura todos los tracks de cualquier MediaStream activo en el documento
 * antes de cerrar el Probador Virtual IA.
 */
export function stopAllActiveCameraStreams(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(STOP_TRYON_CAMERA_EVENT));
  }
  if (typeof document !== 'undefined') {
    const videos = document.querySelectorAll('video');
    videos.forEach((videoEl) => {
      const stream = videoEl.srcObject as MediaStream | null;
      if (stream && typeof stream.getTracks === 'function') {
        stream.getTracks().forEach((track) => track.stop());
      }
      videoEl.srcObject = null;
    });
  }
}

export interface CameraCaptureProps {
  currentPhotoUrl: string | null;
  onPhotoConfirmed: (dataUrl: string, isDemoPortrait: boolean) => void;
}

export const CameraCapture: React.FC<CameraCaptureProps> = ({
  currentPhotoUrl,
  onPhotoConfirmed,
}) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentPhotoUrl);
  const [isDemoSelected, setIsDemoSelected] = useState<boolean>(
    currentPhotoUrl === DEMO_CLIENT_PORTRAIT_URL
  );
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const vidStream = videoRef.current.srcObject as MediaStream;
      if (vidStream && typeof vidStream.getTracks === 'function') {
        vidStream.getTracks().forEach((track) => track.stop());
      }
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  };

  useEffect(() => {
    const handleGlobalStop = () => {
      stopCameraStream();
    };
    window.addEventListener(STOP_TRYON_CAMERA_EVENT, handleGlobalStop);
    return () => {
      window.removeEventListener(STOP_TRYON_CAMERA_EVENT, handleGlobalStop);
      stopCameraStream();
    };
  }, []);

  const startFrontCamera = async () => {
    setCameraError(null);
    setPreviewUrl(null);
    setIsDemoSelected(false);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('WebRTC no disponible en este navegador.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1080 },
          height: { ideal: 1350 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setIsStreaming(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        'No pudimos acceder a la cámara frontal. Puedes subir una fotografía desde tu galería o probar con el retrato fotorrealista de estudio.'
      );
    }
  };

  const triggerCountdownAndCapture = () => {
    if (!isStreaming || countdown !== null) return;
    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown((prev) => (prev !== null ? prev - 1 : null));
      }, 850);
      return () => clearTimeout(timer);
    }

    if (countdown === 0) {
      if (videoRef.current) {
        const video = videoRef.current;
        normalizeVideoFrameToAspect(
          video,
          NORMALIZED_TRYON_WIDTH,
          NORMALIZED_TRYON_HEIGHT,
          true
        )
          .then((normalized) => {
            setPreviewUrl(normalized.dataUrl);
            setIsDemoSelected(false);
            stopCameraStream();
          })
          .catch(() => {
            setCameraError(
              'No se pudo normalizar el fotograma de la cámara. Intenta capturar de nuevo o sube una fotografía.'
            );
            stopCameraStream();
          });
      }
      setCountdown(null);
    }
  }, [countdown]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCameraStream();
    setCameraError(null);

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        try {
          const normalized = await normalizeImageToAspect(
            reader.result,
            NORMALIZED_TRYON_WIDTH,
            NORMALIZED_TRYON_HEIGHT
          );
          setPreviewUrl(normalized.dataUrl);
          setIsDemoSelected(false);
        } catch {
          setCameraError(
            'No pudimos procesar la fotografía seleccionada. Prueba con una imagen JPG o PNG válida.'
          );
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadStudioDemoPortrait = async () => {
    stopCameraStream();
    setCameraError(null);
    try {
      const normalized = await normalizeImageToAspect(
        DEMO_CLIENT_PORTRAIT_URL,
        NORMALIZED_TRYON_WIDTH,
        NORMALIZED_TRYON_HEIGHT
      );
      setPreviewUrl(normalized.dataUrl);
      setIsDemoSelected(true);
    } catch {
      setPreviewUrl(DEMO_CLIENT_PORTRAIT_URL);
      setIsDemoSelected(true);
    }
  };

  return (
    <div className="bg-[#16161A] border border-[#26262E] rounded-2xl p-6 md:p-8 shadow-2xl">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Encabezado limpio centrado en el cliente */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#26262E]">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#D9A05B] font-semibold">
              Paso 01 · Captura Facial
            </span>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F4F4F6] mt-1">
              Centra tu rostro frente a la cámara
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Asegúrate de tener buena iluminación frontal y el cabello despejado de la frente.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2.5 text-xs font-semibold bg-[#0B0B0D] text-[#F4F4F6] border border-[#2E2E38] rounded-xl hover:border-[#D9A05B] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#D9A05B]" />
              <span>Subir desde Galería</span>
            </button>

            <button
              type="button"
              onClick={handleLoadStudioDemoPortrait}
              className="min-h-[44px] px-4 py-2.5 text-xs font-semibold bg-[#D9A05B]/15 text-[#D9A05B] border border-[#D9A05B]/40 rounded-xl hover:bg-[#D9A05B]/25 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>Probar con Modelo de Estudio</span>
            </button>
          </div>
        </div>

        {cameraError && (
          <div className="p-4 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/40 text-xs text-[#fca5a5] flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-[#ef4444] shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p>{cameraError}</p>
              <button
                type="button"
                onClick={handleLoadStudioDemoPortrait}
                className="underline font-semibold text-[#D9A05B] cursor-pointer"
              >
                Cargar retrato fotorrealista de estudio ahora →
              </button>
            </div>
          </div>
        )}

        {/* Visor Principal Aspect Ratio 3:4 */}
        <div className="relative mx-auto w-full max-w-[440px] aspect-[3/4] bg-[#0B0B0D] border-2 border-[#26262E] rounded-2xl overflow-hidden flex items-center justify-center shadow-inner">
          {/* 1. Estado Inicial (Sin cámara ni foto aún) */}
          {!isStreaming && !previewUrl && (
            <div className="p-8 text-center space-y-6 max-w-sm">
              <div className="w-20 h-20 rounded-full bg-[#D9A05B]/10 border border-[#D9A05B]/40 flex items-center justify-center mx-auto">
                <Camera className="w-9 h-9 text-[#D9A05B]" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-2xl font-semibold text-[#F4F4F6]">
                  Activa tu Espejo Digital
                </h3>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  Usa la cámara frontal con guía ovalada, sube una selfie desde tu dispositivo o prueba con nuestro retrato de estudio en alta definición.
                </p>
              </div>
              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={startFrontCamera}
                  className="w-full min-h-[52px] px-6 py-3.5 text-sm font-semibold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Camera className="w-4 h-4" />
                  <span>Activar Cámara Frontal</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[48px] px-5 py-3 text-xs font-semibold bg-[#16161A] text-[#F4F4F6] border border-[#2E2E38] rounded-xl hover:border-[#D9A05B] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#D9A05B]" />
                  <span>Subir Foto desde mi Dispositivo</span>
                </button>
              </div>
            </div>
          )}

          {/* 2. Cámara Activa en Espejo con Guía Ovalada Sutil */}
          {isStreaming && (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />

              {/* Botón superior derecho para apagar la cámara en cualquier momento */}
              <div className="absolute top-3 right-3 z-10">
                <CloseButton
                  onClick={stopCameraStream}
                  label="Apagar Cámara"
                  alwaysShowLabel
                />
              </div>

              {/* Guía Ovalada Facial Sutil */}
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                <svg
                  className="w-full h-full max-w-[330px] max-h-[430px]"
                  viewBox="0 0 300 400"
                  fill="none"
                >
                  <ellipse
                    cx="150"
                    cy="195"
                    rx="96"
                    ry="132"
                    stroke="#D9A05B"
                    strokeWidth="2"
                    strokeDasharray="8 6"
                  />
                  {/* Marcas sutiles de encuadre superior e inferior */}
                  <line
                    x1="150"
                    y1="45"
                    x2="150"
                    y2="63"
                    stroke="#D9A05B"
                    strokeWidth="2"
                  />
                  <line
                    x1="150"
                    y1="327"
                    x2="150"
                    y2="345"
                    stroke="#D9A05B"
                    strokeWidth="2"
                  />
                </svg>
                <span className="mt-2 px-3.5 py-1.5 rounded-md bg-[#0B0B0D]/85 border border-[#D9A05B]/40 text-[11px] font-medium text-[#F4F4F6]">
                  Ubica tu rostro dentro del óvalo
                </span>
              </div>

              {/* Cuenta Regresiva Táctil 3, 2, 1 */}
              {countdown !== null && countdown > 0 && (
                <div className="absolute inset-0 bg-[#0B0B0D]/60 backdrop-blur-[2px] flex items-center justify-center">
                  <div className="w-28 h-28 rounded-full bg-[#0B0B0D]/90 border-2 border-[#D9A05B] flex items-center justify-center">
                    <span className="font-display text-6xl font-bold text-[#D9A05B]">
                      {countdown}
                    </span>
                  </div>
                </div>
              )}

              {/* Botón Grande de Captura */}
              <div className="absolute bottom-5 inset-x-5 flex items-center justify-center">
                <button
                  type="button"
                  onClick={triggerCountdownAndCapture}
                  disabled={countdown !== null}
                  className="w-full min-h-[54px] px-6 py-3.5 text-sm font-semibold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xl"
                >
                  <Camera className="w-5 h-5" />
                  <span>
                    {countdown !== null
                      ? `Capturando en ${countdown}...`
                      : 'Tomar Foto (Temporizador 3s)'}
                  </span>
                </button>
              </div>
            </>
          )}

          {/* 3. Foto Capturada o Subida */}
          {!isStreaming && previewUrl && (
            <>
              <img
                src={previewUrl}
                alt="Rostro capturado"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-[#0B0B0D]/85 border border-[#22c55e]/50 text-xs font-medium text-[#22c55e] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {isDemoSelected ? 'Retrato de Estudio Listo' : 'Fotografía Lista'}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Barra de Acciones tras capturar foto */}
        {previewUrl && !isStreaming && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 max-w-[440px] mx-auto">
            <button
              type="button"
              onClick={startFrontCamera}
              className="w-full sm:w-auto min-h-[48px] px-5 py-3 text-xs font-semibold bg-[#0B0B0D] text-[#F4F4F6] border border-[#2E2E38] rounded-xl hover:border-[#D9A05B] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#D9A05B]" />
              <span>Repetir Foto</span>
            </button>

            <button
              type="button"
              onClick={() => onPhotoConfirmed(previewUrl, isDemoSelected)}
              className="w-full sm:flex-1 min-h-[48px] px-6 py-3 text-sm font-semibold bg-[#D9A05B] text-[#0B0B0D] rounded-xl hover:bg-[#E5B26F] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Continuar a Elegir Corte →</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
