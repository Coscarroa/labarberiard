/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Next.js App Router Route Handler: app/api/generate-hairstyle/route.ts
 * Implementa conversión binaria segura a Blob (`urlOrBase64ToBlob`),
 * empaquetado `handle_file(blob)` para `@gradio/client`, y una arquitectura
 * Multi-Fallback de 3 niveles con clasificación de código de error
 * (`SPACE_SLEEPING`, `QUEUE_FULL`, `INVALID_IMAGE`) y preservación estricta de identidad.
 *
 * PROHIBIDO devolver fotos de modelos del catálogo como fallback.
 */

import { Client, handle_file } from '@gradio/client';
import fs from 'fs/promises';
import path from 'path';
import { HAIRSTYLES_CATALOG } from '../../../data/hairstyles.ts';
import type {
  GenerateHairstyleApiRequest,
  GenerateHairstyleApiResponse,
  HairColorPreference,
  HairStyle,
  TryOnEngineSource,
  TryOnErrorCode,
} from '../../../types/hairstyle.ts';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ALLOWED_EXTERNAL_STYLE_HOSTS = new Set(['images.unsplash.com']);
const SERVER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 CaballeroLabTryOn/2.0';

function isAllowedHfResultUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return (
      parsed.hostname === 'huggingface.co' ||
      parsed.hostname.endsWith('.hf.space') ||
      parsed.hostname.endsWith('.huggingface.co')
    );
  } catch {
    return false;
  }
}

/**
 * 1. Conversión Segura de Imágenes a Blob en el Backend
 * - Si recibe un Data URL (`data:image/jpeg;base64,...`), lo decodifica a Buffer
 *   y luego a `new Blob([buffer], { type: 'image/jpeg' })`.
 * - Si recibe una ruta local `/styles/...` o URL remota del catálogo, la lee del disco
 *   o la descarga con `fetch(input)` incluyendo `User-Agent` válido, verifica `res.ok`
 *   y la convierte a `Blob` antes de pasarla a `handle_file(blob)`.
 */
export async function urlOrBase64ToBlob(
  input: string,
  originUrl?: string
): Promise<Blob> {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    throw new Error('INVALID_IMAGE: Entrada de imagen vacía.');
  }

  // Caso 1: Data URL Base64 (ej. data:image/jpeg;base64,...)
  if (trimmed.startsWith('data:image/')) {
    const commaIndex = trimmed.indexOf(',');
    if (commaIndex === -1) {
      throw new Error('INVALID_IMAGE: DataURL de imagen malformado.');
    }
    const header = trimmed.slice(0, commaIndex);
    const base64Payload = trimmed.slice(commaIndex + 1).trim();
    if (!base64Payload) {
      throw new Error('INVALID_IMAGE: Payload Base64 vacío.');
    }
    const mimeMatch = header.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/i);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const buffer = Buffer.from(base64Payload, 'base64');
    if (buffer.byteLength < 64) {
      throw new Error('INVALID_IMAGE: Buffer de imagen demasiado pequeño o corrupto.');
    }
    return new Blob([buffer], { type: mimeType });
  }

  // Caso 2: Ruta local del catálogo (/styles/*.jpg) — lectura directa en servidor para evitar latencia de red
  if (trimmed.startsWith('/styles/')) {
    const safeFileName = path.basename(trimmed);
    const localPublicPath = path.resolve(process.cwd(), 'public', 'styles', safeFileName);
    try {
      const fileBuffer = await fs.readFile(localPublicPath);
      if (fileBuffer.byteLength > 64) {
        return new Blob([fileBuffer], { type: 'image/jpeg' });
      }
    } catch {
      // Si no está en disco local, continúa con fetch HTTP normal abajo
    }
  }

  // Caso 3: URL remota o relativa con validación de dominio permitido
  const baseOrigin = originUrl || 'http://127.0.0.1:3000';
  const parsedOrigin = new URL(baseOrigin);
  const parsedTarget = trimmed.startsWith('/')
    ? new URL(trimmed, parsedOrigin.origin)
    : new URL(trimmed);

  const isSameOriginStyles =
    parsedTarget.origin === parsedOrigin.origin &&
    parsedTarget.pathname.startsWith('/styles/');
  const isAllowedExternalHost =
    parsedTarget.protocol === 'https:' &&
    ALLOWED_EXTERNAL_STYLE_HOSTS.has(parsedTarget.hostname);

  if (!isSameOriginStyles && !isAllowedExternalHost) {
    throw new Error('INVALID_IMAGE: Origen de imagen de referencia no permitido.');
  }

  const res = await fetch(parsedTarget.toString(), {
    headers: {
      'User-Agent': SERVER_USER_AGENT,
      Accept: 'image/jpeg,image/png,image/webp,image/*;q=0.8',
    },
  });

  if (!res.ok) {
    throw new Error(
      `INVALID_IMAGE: No se pudo descargar la imagen de referencia (HTTP ${res.status}).`
    );
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.byteLength < 64) {
    throw new Error('INVALID_IMAGE: La imagen descargada está vacía.');
  }

  return new Blob([buffer], {
    type: res.headers.get('content-type') || 'image/jpeg',
  });
}

/**
 * Descarga el resultado generado desde Hugging Face en el servidor y lo devuelve como DataURL
 * para que el navegador pueda renderizar y normalizar 768x1024 sin bloqueo CORS.
 */
async function fetchGeneratedResultAsDataUrl(resultUrl: string): Promise<string> {
  if (resultUrl.startsWith('data:image/')) {
    return resultUrl;
  }
  if (!isAllowedHfResultUrl(resultUrl)) {
    throw new Error('URL de resultado fuera del dominio de Hugging Face.');
  }

  const res = await fetch(resultUrl, {
    headers: {
      'User-Agent': SERVER_USER_AGENT,
    },
  });
  if (!res.ok) {
    throw new Error(`No se pudo descargar el resultado generado (HTTP ${res.status}).`);
  }
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  const buffer = Buffer.from(await res.arrayBuffer());
  return `data:${contentType};base64,${buffer.toString('base64')}`;
}

function extractGradioImageOutput(predictionData: unknown): string | null {
  if (!Array.isArray(predictionData) || predictionData.length === 0) {
    return null;
  }
  const firstOutput = predictionData[0];
  if (typeof firstOutput === 'string' && firstOutput.length > 0) {
    return firstOutput;
  }
  if (firstOutput && typeof firstOutput === 'object') {
    const candidate = firstOutput as { url?: string; path?: string };
    if (typeof candidate.url === 'string' && candidate.url.length > 0) {
      return candidate.url;
    }
  }
  return null;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT_EXCEEDED: ${label} excedió ${Math.round(timeoutMs / 1000)}s`));
    }, timeoutMs);

    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Nivel 1 (Motor Principal - AIRI-Institute/HairFastGAN)
 * Conecta con Client.connect("AIRI-Institute/HairFastGAN", { hf_token })
 * y pasa Blob binarios reales envueltos en handle_file().
 */
async function runLevel1HairFastGan(params: {
  faceBlob: Blob;
  shapeBlob: Blob;
  colorBlob: Blob;
  hfToken?: `hf_${string}`;
}): Promise<string> {
  const { faceBlob, shapeBlob, colorBlob, hfToken } = params;
  const app = await Client.connect(
    'AIRI-Institute/HairFastGAN',
    hfToken ? { hf_token: hfToken } : undefined
  );

  // Intento directo con /swap_hair pasando Blobs envueltos en handle_file()
  const prediction = await app.predict('/swap_hair', {
    face: handle_file(faceBlob),
    shape: handle_file(shapeBlob),
    color: handle_file(colorBlob),
    blending: 'Article',
    poisson_iters: 0,
    poisson_erosion: 15,
  });

  // El endpoint /swap_hair devuelve [resultImage, errorText]
  const data = prediction?.data as unknown[];
  if (Array.isArray(data) && typeof data[1] === 'string' && data[1].trim().length > 0) {
    throw new Error(`HairFastGAN: ${data[1]}`);
  }

  const outputUrl = extractGradioImageOutput(data);
  if (!outputUrl) {
    throw new Error('HairFastGAN no devolvió una URL de imagen válida.');
  }

  return outputUrl;
}

/**
 * Nivel 2 (Respaldo Open Source Automático en Hugging Face)
 * Si el Nivel 1 lanza excepción o excede 35 segundos, intenta con un segundo Space
 * gratuito de edición capilar por instrucción (FLUX.1-Kontext-Dev) o Hugging Face Inference API
 * preservando estrictamente el rostro, piel, expresión, ropa y fondo del cliente.
 */
async function runLevel2OpenSourceFallback(params: {
  faceBlob: Blob;
  style: HairStyle;
  colorPreference: HairColorPreference;
  hfToken?: `hf_${string}`;
}): Promise<{ resultUrlOrDataUrl: string; source: TryOnEngineSource }> {
  const { faceBlob, style, colorPreference, hfToken } = params;

  const colorInstruction =
    colorPreference === 'natural'
      ? 'Keep the person’s original natural hair color.'
      : 'Apply the hair color tone and finish shown in the target barbershop style.';

  const editPrompt = [
    `Edit ONLY the hair and haircut of the person in this portrait photo to a ${style.name} (${style.technicalConfig.inpaintingPrompt}).`,
    colorInstruction,
    'CRITICAL: Preserve 100% of the exact same face, eyes, nose, mouth, facial expression, skin tone, head position, shoulders, clothing, and background untouched.',
  ].join(' ');

  // 2A. Spaces gratuitos de edición capilar por contexto en Hugging Face
  const fallbackSpaces = [
    'black-forest-labs/FLUX.1-Kontext-Dev',
    'mcp-tools/FLUX.1-Kontext-Dev',
  ];

  for (const spaceId of fallbackSpaces) {
    try {
      const app = await Client.connect(
        spaceId,
        hfToken ? { hf_token: hfToken } : undefined
      );

      const prediction = await app.predict('/infer', {
        input_image: handle_file(faceBlob),
        prompt: editPrompt,
        seed: 42,
        randomize_seed: false,
        guidance_scale: 2.5,
        steps: 20,
      });

      const outputUrl = extractGradioImageOutput(prediction?.data);
      if (outputUrl) {
        return {
          resultUrlOrDataUrl: outputUrl,
          source: 'hf-fallback-space',
        };
      }
    } catch (spaceErr) {
      console.warn(`[TryOn Fallback Space ${spaceId} Failed]:`, spaceErr);
    }
  }

  // 2B. Hugging Face Inference API si el usuario configuró HF_TOKEN en el servidor
  if (hfToken) {
    const hfInferenceUrl =
      'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-Kontext-dev';
    const faceBuffer = Buffer.from(await faceBlob.arrayBuffer());
    const response = await fetch(hfInferenceUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hfToken}`,
        'Content-Type': 'application/json',
        'User-Agent': SERVER_USER_AGENT,
      },
      body: JSON.stringify({
        inputs: faceBuffer.toString('base64'),
        parameters: {
          prompt: editPrompt,
          guidance_scale: 2.5,
        },
      }),
    });

    if (response.ok) {
      const contentType = response.headers.get('content-type') || 'image/jpeg';
      const resultBuffer = Buffer.from(await response.arrayBuffer());
      if (resultBuffer.byteLength > 128) {
        return {
          resultUrlOrDataUrl: `data:${contentType};base64,${resultBuffer.toString('base64')}`,
          source: 'hf-inference-api',
        };
      }
    }
  }

  throw new Error(
    'SPACE_SLEEPING: Los motores gratuitos de Hugging Face están despertando o con cola saturada.'
  );
}

/**
 * Clasifica cualquier error real en uno de los códigos estructurados para que la UI
 * active auto-retry en Cold Start (`SPACE_SLEEPING`) o muestre el mensaje apropiado.
 */
function classifyTryOnError(error: unknown): {
  code: TryOnErrorCode;
  retryable: boolean;
  userMessage: string;
} {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : JSON.stringify(error);

  const lower = rawMessage.toLowerCase();

  if (lower.includes('invalid_image') || lower.includes('malformado')) {
    return {
      code: 'INVALID_IMAGE',
      retryable: false,
      userMessage:
        'La fotografía enviada o la imagen de referencia no tienen un formato válido (768×1024 JPEG). Por favor captura o sube otra foto.',
    };
  }

  if (
    lower.includes('queue') ||
    lower.includes('quota') ||
    lower.includes('zerogpu') ||
    lower.includes('too many requests') ||
    lower.includes('429') ||
    lower.includes('exceeded')
  ) {
    return {
      code: 'QUEUE_FULL',
      retryable: true,
      userMessage:
        'La cola pública de GPU en Hugging Face está temporalmente llena. Tu foto original sigue intacta: pulsa "Reintentar" en unos segundos o configura HF_TOKEN en .env.local.',
    };
  }

  if (
    lower.includes('sleep') ||
    lower.includes('timeout') ||
    lower.includes('cold') ||
    lower.includes('building') ||
    lower.includes('starting') ||
    lower.includes('503') ||
    lower.includes('504') ||
    lower.includes('an error occurred') ||
    lower.includes('connection')
  ) {
    return {
      code: 'SPACE_SLEEPING',
      retryable: true,
      userMessage:
        'El servidor gratuito de IA estaba en reposo (Cold Start) o su nodo gRPC está despertando. Pulsa "Reintentar" para completar la transferencia capilar sobre tu rostro.',
    };
  }

  return {
    code: 'SPACE_SLEEPING',
    retryable: true,
    userMessage:
      'El servidor gratuito de IA tardó en responder mientras despertaba el motor capilar. Tu fotografía original se conserva intacta: intenta de nuevo en unos segundos.',
  };
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();

  try {
    const body = (await request.json()) as GenerateHairstyleApiRequest;
    const {
      faceImageBase64,
      hairStyleImageUrl,
      styleId,
      colorPreference = 'natural',
      width = 768,
      height = 1024,
    } = body;

    if (!faceImageBase64 || !faceImageBase64.startsWith('data:image/') || !styleId) {
      return Response.json(
        {
          success: false,
          resultImageUrl: '',
          source: 'hairfastgan-live',
          executionTimeMs: Date.now() - startedAt,
          retryable: false,
          code: 'INVALID_IMAGE',
          message:
            'Se requiere la fotografía normalizada del cliente (faceImageBase64 en 768×1024) y el corte seleccionado.',
        } satisfies GenerateHairstyleApiResponse,
        { status: 400 }
      );
    }

    const matchedStyle = HAIRSTYLES_CATALOG.find((s) => s.id === styleId);
    if (!matchedStyle) {
      return Response.json(
        {
          success: false,
          resultImageUrl: '',
          source: 'hairfastgan-live',
          executionTimeMs: Date.now() - startedAt,
          retryable: false,
          code: 'INVALID_IMAGE',
          message: 'El corte seleccionado no existe en el catálogo.',
        } satisfies GenerateHairstyleApiResponse,
        { status: 400 }
      );
    }

    const origin = new URL(request.url).origin;
    const rawHfToken = process.env.HF_TOKEN?.trim();
    const hfToken =
      rawHfToken && rawHfToken.startsWith('hf_')
        ? (rawHfToken as `hf_${string}`)
        : undefined;

    // 1. Conversión binaria segura de la foto del cliente y del estilo de referencia a Blob
    let faceBlob: Blob;
    let shapeBlob: Blob;
    try {
      [faceBlob, shapeBlob] = await Promise.all([
        urlOrBase64ToBlob(faceImageBase64, origin),
        urlOrBase64ToBlob(hairStyleImageUrl || matchedStyle.imageUrl, origin).catch(
          () => urlOrBase64ToBlob(matchedStyle.unsplashFallbackUrl, origin)
        ),
      ]);
    } catch (blobErr) {
      console.error('[TryOn Error - Blob Conversion]:', blobErr);
      const classified = classifyTryOnError(blobErr);
      return Response.json(
        {
          success: false,
          resultImageUrl: '',
          source: 'hairfastgan-live',
          executionTimeMs: Date.now() - startedAt,
          retryable: classified.retryable,
          code: 'INVALID_IMAGE',
          message: classified.userMessage,
        } satisfies GenerateHairstyleApiResponse,
        { status: 400 }
      );
    }

    // Cuando el usuario elige "Mi color natural", se pasa faceBlob como color_image
    const colorBlob = colorPreference === 'style' ? shapeBlob : faceBlob;

    let generatedOutputUrlOrDataUrl: string | null = null;
    let activeSource: TryOnEngineSource = 'hairfastgan-live';
    let level1Error: unknown = null;

    // 2. Nivel 1: Motor Principal AIRI-Institute/HairFastGAN (timeout 35s)
    try {
      generatedOutputUrlOrDataUrl = await withTimeout(
        runLevel1HairFastGan({
          faceBlob,
          shapeBlob,
          colorBlob,
          hfToken,
        }),
        35000,
        'AIRI-Institute/HairFastGAN'
      );
      activeSource = 'hairfastgan-live';
    } catch (err1) {
      level1Error = err1;
      console.warn(
        '[TryOn Level 1 Warning - Switching to Level 2 Open Source Fallback]:',
        err1 instanceof Error ? err1.message : err1
      );
    }

    // 3. Nivel 2: Respaldo Open Source Automático si Nivel 1 falló o excedió 35s
    if (!generatedOutputUrlOrDataUrl) {
      try {
        const fallbackResult = await withTimeout(
          runLevel2OpenSourceFallback({
            faceBlob,
            style: matchedStyle,
            colorPreference,
            hfToken,
          }),
          30000,
          'OpenSource-Hair-Fallback'
        );
        generatedOutputUrlOrDataUrl = fallbackResult.resultUrlOrDataUrl;
        activeSource = fallbackResult.source;
      } catch (err2) {
        // Nivel 3: Log real en servidor y clasificación estructurada de error
        console.error('[TryOn Error]:', {
          level1: level1Error instanceof Error ? level1Error.message : level1Error,
          level2: err2 instanceof Error ? err2.message : err2,
        });

        const classified = classifyTryOnError(err2 || level1Error);
        return Response.json(
          {
            success: false,
            resultImageUrl: '',
            source: 'hairfastgan-live',
            executionTimeMs: Date.now() - startedAt,
            retryable: classified.retryable,
            code: classified.code,
            message: classified.userMessage,
          } satisfies GenerateHairstyleApiResponse,
          { status: 503 }
        );
      }
    }

    const safeDataUrl = await fetchGeneratedResultAsDataUrl(
      generatedOutputUrlOrDataUrl
    );

    return Response.json({
      success: true,
      resultImageUrl: safeDataUrl,
      width,
      height,
      source: activeSource,
      executionTimeMs: Date.now() - startedAt,
    } satisfies GenerateHairstyleApiResponse);
  } catch (err) {
    console.error('[TryOn Error]:', err);
    const classified = classifyTryOnError(err);

    return Response.json(
      {
        success: false,
        resultImageUrl: '',
        source: 'hairfastgan-live',
        executionTimeMs: Date.now() - startedAt,
        retryable: classified.retryable,
        code: classified.code,
        message: classified.userMessage,
      } satisfies GenerateHairstyleApiResponse,
      { status: 503 }
    );
  }
}
