/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Next.js App Router Route Handler: app/api/generate-hairstyle/route.ts
 * Conecta con AIRI-Institute/HairFastGAN en Hugging Face mediante @gradio/client.
 */

import { Client, handle_file } from '@gradio/client';
import { HAIRSTYLES_CATALOG } from '../../../data/hairstyles';
import {
  GenerateHairstyleApiRequest,
  GenerateHairstyleApiResponse,
} from '../../../types/hairstyle';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * Convierte un DataURL base64 o una URL de imagen a un objeto Blob
 * compatible con handle_file() de @gradio/client.
 */
async function toImageBlob(input: string, originUrl: string): Promise<Blob> {
  if (input.startsWith('data:image/')) {
    const [header, base64Payload] = input.split(',');
    const mimeMatch = header.match(/data:(.*?);base64/);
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
    parsedTarget.hostname === 'images.unsplash.com';

  if (!isAllowedProtocol || (!isSameOriginStyles && !isAllowedExternalHost)) {
    throw new Error('Origen de imagen no permitido.');
  }

  const res = await fetch(parsedTarget.toString());
  if (!res.ok) {
    throw new Error('No se pudo descargar la imagen de referencia.');
  }
  const arrayBuffer = await res.arrayBuffer();
  return new Blob([arrayBuffer], {
    type: res.headers.get('content-type') || 'image/jpeg',
  });
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();

  try {
    const body = (await request.json()) as GenerateHairstyleApiRequest;
    const {
      faceImageBase64,
      styleImageUrl,
      styleId,
      colorPreference = 'natural',
    } = body;

    if (!faceImageBase64 || !styleId) {
      return Response.json(
        {
          success: false,
          resultImageUrl: '',
          source: 'photorealistic-demo',
          executionTimeMs: Date.now() - startedAt,
          message: 'Faltan parámetros requeridos (faceImageBase64 o styleId).',
        } satisfies GenerateHairstyleApiResponse,
        { status: 400 }
      );
    }

    const matchedStyle =
      HAIRSTYLES_CATALOG.find((s) => s.id === styleId) || HAIRSTYLES_CATALOG[0];

    const origin = new URL(request.url).origin;
    const hfToken = process.env.HF_TOKEN as `hf_${string}` | undefined;

    try {
      const [faceBlob, styleBlob] = await Promise.all([
        toImageBlob(faceImageBase64, origin),
        toImageBlob(
          styleImageUrl || matchedStyle.unsplashFallbackUrl,
          origin
        ),
      ]);

      // Timeout controlado de 18 segundos para evitar bloqueos en colas gratuitas de HF Spaces
      const gradioTransferPromise = (async () => {
        const app = await Client.connect(
          'AIRI-Institute/HairFastGAN',
          hfToken ? { hf_token: hfToken } : undefined
        );

        const colorReferenceBlob =
          colorPreference === 'style' ? styleBlob : faceBlob;

        const prediction = await app.predict('/swap_hair', [
          handle_file(faceBlob),
          handle_file(styleBlob),
          handle_file(colorReferenceBlob),
          ['Face', 'Shape', 'Color'],
        ]);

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
        setTimeout(() => resolve(null), 18000)
      );

      const generatedUrl = await Promise.race([
        gradioTransferPromise,
        timeoutPromise,
      ]);

      if (generatedUrl) {
        return Response.json({
          success: true,
          resultImageUrl: generatedUrl,
          source: 'hairfastgan-live',
          executionTimeMs: Date.now() - startedAt,
        } satisfies GenerateHairstyleApiResponse);
      }
    } catch {
      // Si el Space gratuito de Hugging Face está en cola o en cold-start,
      // respondemos con el retrato fotorrealista pre-renderizado del corte elegido
    }

    return Response.json({
      success: true,
      resultImageUrl: matchedStyle.demoResultUrl,
      source: 'photorealistic-demo',
      executionTimeMs: Date.now() - startedAt,
      message:
        'Space gratuito en cola: se entregó el set fotorrealista de estudio pre-renderizado.',
    } satisfies GenerateHairstyleApiResponse);
  } catch (error) {
    return Response.json(
      {
        success: false,
        resultImageUrl: HAIRSTYLES_CATALOG[0].demoResultUrl,
        source: 'photorealistic-demo',
        executionTimeMs: Date.now() - startedAt,
        message:
          error instanceof Error
            ? error.message
            : 'Error interno al procesar la transferencia capilar.',
      } satisfies GenerateHairstyleApiResponse,
      { status: 200 }
    );
  }
}
