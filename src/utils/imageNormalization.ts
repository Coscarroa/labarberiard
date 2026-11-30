/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const NORMALIZED_TRYON_WIDTH = 768;
export const NORMALIZED_TRYON_HEIGHT = 1024;

export interface NormalizedImageResult {
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Carga una imagen (DataURL, Blob URL o ruta relativa/absoluta) de forma segura en memoria.
 */
function loadHtmlImage(imageSrc: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(imageSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('No se pudo cargar la imagen para normalizar sus dimensiones.'));
    img.src = imageSrc;
  });
}

/**
 * Normaliza cualquier imagen (captura WebRTC, foto de galería o resultado de IA)
 * a dimensiones exactas fijas (por defecto 768x1024, relación de aspecto 3:4)
 * mediante un Canvas oculto aplicando recorte simétrico centrado (equivalente exacto
 * a `object-fit: cover; object-position: center center`).
 *
 * Garantiza que "ANTES" y "DESPUÉS" tengan exactamente el mismo ancho, alto y
 * coordenadas de píxeles en el comparador BeforeAfterSlider.
 */
export async function normalizeImageToAspect(
  imageSrc: string,
  width: number = NORMALIZED_TRYON_WIDTH,
  height: number = NORMALIZED_TRYON_HEIGHT,
  options?: {
    mirrorHorizontal?: boolean;
    quality?: number;
  }
): Promise<NormalizedImageResult> {
  const img = await loadHtmlImage(imageSrc);

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error('La imagen proporcionada tiene dimensiones inválidas.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto 2D de Canvas para normalización.');
  }

  // Cálculo simétrico "cover" centrado (sin deformación ni estiramiento)
  const targetAspect = width / height;
  const sourceAspect = srcWidth / srcHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = srcWidth;
  let sHeight = srcHeight;

  if (sourceAspect > targetAspect) {
    // Imagen fuente más ancha que 3:4 -> recortar lados izquierdo y derecho por igual
    sWidth = srcHeight * targetAspect;
    sx = (srcWidth - sWidth) / 2;
  } else if (sourceAspect < targetAspect) {
    // Imagen fuente más alta que 3:4 -> recortar arriba y abajo por igual
    sHeight = srcWidth / targetAspect;
    sy = (srcHeight - sHeight) / 2;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.save();
  if (options?.mirrorHorizontal) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, width, height);
  ctx.restore();

  const quality = options?.quality ?? 0.88;
  const dataUrl = canvas.toDataURL('image/jpeg', quality);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (generatedBlob) => {
        if (generatedBlob) {
          resolve(generatedBlob);
        } else {
          reject(new Error('No se pudo generar el Blob de la imagen normalizada.'));
        }
      },
      'image/jpeg',
      quality
    );
  });

  return {
    dataUrl,
    blob,
    width,
    height,
  };
}

/**
 * Normaliza un frame activo de <video> (WebRTC) directamente a 768x1024 (3:4)
 * respetando el espejo horizontal de la cámara frontal.
 */
export async function normalizeVideoFrameToAspect(
  video: HTMLVideoElement,
  width: number = NORMALIZED_TRYON_WIDTH,
  height: number = NORMALIZED_TRYON_HEIGHT,
  mirrorHorizontal: boolean = true
): Promise<NormalizedImageResult> {
  const srcWidth = video.videoWidth || 960;
  const srcHeight = video.videoHeight || 1280;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el Canvas de captura facial.');
  }

  const targetAspect = width / height;
  const sourceAspect = srcWidth / srcHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = srcWidth;
  let sHeight = srcHeight;

  if (sourceAspect > targetAspect) {
    sWidth = srcHeight * targetAspect;
    sx = (srcWidth - sWidth) / 2;
  } else if (sourceAspect < targetAspect) {
    sHeight = srcWidth / targetAspect;
    sy = (srcHeight - sHeight) / 2;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.save();
  if (mirrorHorizontal) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, width, height);
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (generatedBlob) => {
        if (generatedBlob) resolve(generatedBlob);
        else reject(new Error('No se pudo exportar la captura facial normalizada.'));
      },
      'image/jpeg',
      0.88
    );
  });

  return {
    dataUrl,
    blob,
    width,
    height,
  };
}
