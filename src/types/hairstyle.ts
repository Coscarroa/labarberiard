/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type HairStyleCategory = 'Fade' | 'Clásico' | 'Moderno';

export type HairStyleFilterCategory = 'Todos' | HairStyleCategory;

export type HairColorPreference = 'natural' | 'style';

export type TryOnWizardStep = 1 | 2 | 3 | 4;

export interface HairStyleTechnicalConfig {
  hairFastGanRef: string;
  inpaintingPrompt: string;
  negativePrompt: string;
  alignMode: 'Face' | 'Shape' | 'Color';
}

export interface HairStyle {
  id: string;
  name: string;
  category: HairStyleCategory;
  durationMinutes: number;
  priceUsd: number;
  commercialDescription: string;
  /** Local studio photorealistic portrait in /public/styles/ */
  imageUrl: string;
  /** Verified Unsplash portrait fallback */
  unsplashFallbackUrl: string;
  /** Photorealistic pre-rendered studio result for instant high-resolution demo */
  demoResultUrl: string;
  /** Internal AI pipeline metadata (hidden from main customer view) */
  technicalConfig: HairStyleTechnicalConfig;
}

export interface TryOnState {
  currentStep: TryOnWizardStep;
  /** Imagen original del cliente normalizada a 768x1024 (3:4) para ANTES y entrada exacta de la IA */
  normalizedOriginalImage: string | null;
  normalizedDimensions: { width: number; height: number } | null;
  isDemoPortrait: boolean;
  selectedStyle: HairStyle;
  colorPreference: HairColorPreference;
  /** Resultado generado por IA normalizado exactamente a 768x1024 (3:4) */
  generatedImageUrl: string | null;
  isGenerating: boolean;
  loadingStepIndex: number;
  generationSource: TryOnEngineSource | null;
  errorCode?: TryOnErrorCode | null;
  errorMessage: string | null;
}

export interface BookingPayload {
  clientName: string;
  clientPhone: string;
  preferredDate: string;
  preferredTime: string;
  barberName: string;
  chairId?: string;
  selectedStyle: HairStyle;
  colorPreference: HairColorPreference;
  previewImageUrl: string;
  userOriginalPhotoUrl: string;
  notes?: string;
}

export interface GenerateHairstyleApiRequest {
  /** Imagen fuente del cliente normalizada a 768x1024 (Base64 DataURL) */
  faceImageBase64: string;
  /** Referencia de corte de cabello (solo estructura capilar, nunca sustituye rostro ni fondo) */
  hairStyleImageUrl: string;
  styleId: string;
  colorPreference: HairColorPreference;
  width?: number;
  height?: number;
  preserveIdentity?: boolean;
  prompt?: string;
  negativePrompt?: string;
}

export type TryOnErrorCode =
  | 'SPACE_SLEEPING'
  | 'QUEUE_FULL'
  | 'INVALID_IMAGE'
  | 'SERVER_UNAVAILABLE';

export type TryOnEngineSource =
  | 'hairfastgan-live'
  | 'hf-fallback-space'
  | 'hf-inference-api';

export interface GenerateHairstyleApiResponse {
  success: boolean;
  resultImageUrl: string;
  width?: number;
  height?: number;
  source: TryOnEngineSource;
  executionTimeMs: number;
  retryable?: boolean;
  code?: TryOnErrorCode;
  message?: string;
}

