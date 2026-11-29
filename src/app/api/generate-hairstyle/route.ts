/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Next.js App Router Route Handler: app/api/generate-hairstyle/route.ts
 * Recibe la foto normalizada del cliente (768x1024) como `face` y el corte seleccionado
 * únicamente como `shape` (referencia capilar), preservando 100% el rostro, tono de piel,
 * expresión, ropa y fondo del cliente mediante AIRI-Institute/HairFastGAN.
 *
 * PROHIBIDO devolver fotos de modelos del catálogo como fallback.
 */

import { Client, handle_file } from '@gradio/client';
import { HAIRSTYLES_CATALOG } from '../../../data/hairstyles.ts';
import type {
  GenerateHairstyleApiRequest,
  GenerateHairstyleApiResponse,
} from '../../../types/hairstyle.ts';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ALLOWED_EXTERNAL_STYLE_HOSTS = new Set(['images.unsplash.com']);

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
 * Convierte un DataURL base64 o una URL allowlisted a un objeto Blob
 * compatible con handle_file() de @gradio/client.
 */
async function toImageBlob(input: string, originUrl: string): Promise<Blob> {
  if (input.startsWith('data:image/')) {
    const [header, base64Payload] = input.split(',');
    if (!base64Payload) {
      throw new Error('DataURL de imagen vacío o malformado.');
    }
    const mimeMatch = header.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const binaryBuffer = Buffer.from(base64Payload, 'base64');
    return new Blob([binaryBuffer], { type: mimeType });
  }

  const parsedOrigin = new URL(originUrl);
  const parsedTarget = input.startsWith('/')
    ? new URL(input, parsedOrigin.origin)
    : new URL(input);

  const isAllowedProtocol =
    parsedTarget.protocol === 'https:' || parsedTarget.protocol === 'http:';
  const isSameOriginStyles =
    parsedTarget.origin === parsedOrigin.origin &&
    parsedTarget.pathname.startsWith('/styles/');
  const isAllowedExternalHost =
    parsedTarget.protocol === 'https:' &&
    ALLOWED_EXTERNAL_STYLE_HOSTS.has(parsedTarget.hostname);

  if (!isAllowedProtocol || (!isSameOriginStyles && !isAllowedExternalHost)) {
    throw new Error('Origen de imagen de referencia no permitido.');
  }

  const res = await fetch(parsedTarget.toString());
  if (!res.ok) {
    throw new Error('No se pudo descargar la imagen de referencia del corte.');
  }
  const arrayBuffer = await res.arrayBuffer();
  return new Blob([arrayBuffer], {
    type: res.headers.get('content-type') || 'image/jpeg',
  });
}

/**
 * Descarga el resultado generado desde Hugging Face en el servidor y lo devuelve como DataURL
 * para que el navegador pueda verificar y normalizar las coordenadas 768x1024 sin bloqueo CORS.
 */
async function fetchGeneratedResultAsDataUrl(resultUrl: string): Promise<string> {
  if (resultUrl.startsWith('data:image/')) {
    return resultUrl;
  }
  if (!isAllowedHfResultUrl(resultUrl)) {
    throw new Error('URL de resultado fuera del dominio de Hugging Face.');
  }

  const res = await fetch(resultUrl);
  if (!res.ok) {
    throw new Error('No se pudo descargar el resultado generado por HairFastGAN.');
  }
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  const buffer = Buffer.from(await res.arrayBuffer());
  return `data:${contentType};base64,${buffer.toString('base64')}`;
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
          message:
            'Se requiere la fotografía normalizada del cliente (faceImageBase64) y el corte seleccionado.',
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
          message: 'El corte seleccionado no existe en el catálogo.',
        } satisfies GenerateHairstyleApiResponse,
        { status: 400 }
      );
    }

    const origin = new URL(request.url).origin;
    const hfToken = process.env.HF_TOKEN as `hf_${string}` | undefined;

    const [faceBlob, styleBlob] = await Promise.all([
      toImageBlob(faceImageBase64, origin),
      toImageBlob(
        hairStyleImageUrl || matchedStyle.imageUrl,
        origin
      ),
    ]);

    const gradioTransferPromise = (async () => {
      const app = await Client.connect(
        'AIRI-Institute/HairFastGAN',
        hfToken ? { hf_token: hfToken } : undefined
      );

      // Si colorPreference === 'natural', se usa faceBlob como fuente de color para preservar el tono del cliente
      const colorReferenceBlob =
        colorPreference === 'style' ? styleBlob : faceBlob;

      const prediction = await app.predict('/swap_hair', {
        face: handle_file(faceBlob),
        shape: handle_file(styleBlob),
        color: handle_file(colorReferenceBlob),
        blending: 'Article',
        poisson_iters: 0,
        poisson_erosion: 15,
      });

      const data = prediction?.data as
        | Array<{ url?: string } | string>
        | undefined;
      const firstOutput = data?.[0];

      if (typeof firstOutput === 'string') {
        return firstOutput;
      }
      if (firstOutput && typeof firstOutput === 'object' && firstOutput.url) {
        return firstOutput.url;
      }
      return null;
    })();

    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 40000)
    );

    const rawGeneratedUrl = await Promise.race([
      gradioTransferPromise,
      timeoutPromise,
    ]);

    if (!rawGeneratedUrl) {
      return Response.json(
        {
          success: false,
          resultImageUrl: '',
          source: 'hairfastgan-live',
          executionTimeMs: Date.now() - startedAt,
          retryable: true,
          message:
            'El Space gratuito AIRI-Institute/HairFastGAN está en cola o excedió el tiempo de espera. Tu foto original se mantiene intacta: pulsa "Reintentar" en unos segundos o configura HF_TOKEN en .env.local.',
        } satisfies GenerateHairstyleApiResponse,
        { status: 503 }
      );
    }

    const safeDataUrl = await fetchGeneratedResultAsDataUrl(rawGeneratedUrl);

    return Response.json({
      success: true,
      resultImageUrl: safeDataUrl,
      width,
      height,
      source: 'hairfastgan-live',
      executionTimeMs: Date.now() - startedAt,
    } satisfies GenerateHairstyleApiResponse);
  } catch (error) {
    return Response.json(
      {
        success: false,
        resultImageUrl: '',
        source: 'hairfastgan-live',
        executionTimeMs: Date.now() - startedAt,
        retryable: true,
        message:
          error instanceof Error
            ? `El servidor gratuito de IA no respondió: ${error.message}. Intenta nuevamente en unos segundos.`
            : 'El servidor gratuito de Hugging Face no está disponible en este momento. Intenta nuevamente.',
      } satisfies GenerateHairstyleApiResponse,
      { status: 503 }
    );
  }
}
