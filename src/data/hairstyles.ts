/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { HairStyle, HairStyleFilterCategory } from '../types/hairstyle.ts';

/**
 * Retrato base fotorrealista de estudio ("Antes del corte")
 * utilizado cuando el cliente activa el Set de Demostración Fotorrealista.
 */
export const DEMO_CLIENT_PORTRAIT_URL = '/styles/rostro-base.jpg';

export const HAIRSTYLE_FILTER_CATEGORIES: HairStyleFilterCategory[] = [
  'Todos',
  'Fade',
  'Clásico',
  'Moderno',
];

export const PROGRESSIVE_AI_LOADING_STEPS: string[] = [
  '1. Detectando contorno facial...',
  '2. Alineando iluminación y textura...',
  '3. Renderizando degradado...',
];

export const HAIRSTYLES_CATALOG: HairStyle[] = [
  {
    id: 'low-fade',
    name: 'Low Fade',
    category: 'Fade',
    durationMinutes: 45,
    priceUsd: 30,
    commercialDescription:
      'Degradado bajo pegado a las orejas con volumen natural arriba y cerquillo frontal perfilado a navaja.',
    imageUrl: '/styles/low-fade.jpg',
    unsplashFallbackUrl:
      'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=900&q=85',
    demoResultUrl: '/styles/low-fade.jpg',
    technicalConfig: {
      hairFastGanRef: 'low-fade.jpg',
      inpaintingPrompt:
        'photorealistic studio portrait, clean Dominican low skin fade haircut, surgical straight razor front hairline cerquillo, short textured natural top, natural skin texture, 85mm lens',
      negativePrompt:
        'cartoon, illustration, drawing, vector, overlay, wig, blurry, deformed face, artifacts',
      alignMode: 'Face',
    },
  },
  {
    id: 'taper-fade',
    name: 'Taper Fade',
    category: 'Fade',
    durationMinutes: 45,
    priceUsd: 35,
    commercialDescription:
      'Desvanecido limpio en patillas y nuca que conserva el volumen, los rizos definidos y la textura superior.',
    imageUrl: '/styles/taper-fade.jpg',
    unsplashFallbackUrl:
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=85',
    demoResultUrl: '/styles/taper-fade.jpg',
    technicalConfig: {
      hairFastGanRef: 'taper-fade.jpg',
      inpaintingPrompt:
        'photorealistic studio portrait, modern temple taper fade haircut with defined curly sponge-textured crown, razor sharp temple lineup, matte finish, 8k raw photo',
      negativePrompt:
        'cartoon, illustration, vector overlay, flat hair, bald, low resolution, artifacts',
      alignMode: 'Face',
    },
  },
  {
    id: 'buzz-cut',
    name: 'Buzz Cut',
    category: 'Clásico',
    durationMinutes: 35,
    priceUsd: 28,
    commercialDescription:
      'Corte militar de precisión milimétrica con degradado alto en piel y contorno frontal geométrico a navaja.',
    imageUrl: '/styles/buzz-cut.jpg',
    unsplashFallbackUrl:
      'https://images.unsplash.com/photo-1517832606608-810c79067746?auto=format&fit=crop&w=900&q=85',
    demoResultUrl: '/styles/buzz-cut.jpg',
    technicalConfig: {
      hairFastGanRef: 'buzz-cut.jpg',
      inpaintingPrompt:
        'photorealistic studio portrait, ultra clean #1 guard buzz cut with high skin fade sides and surgical straight-razor forehead lineup, sharp masculine contour',
      negativePrompt:
        'cartoon, vector drawing, long hair, bangs, uneven fade, blurry, artifacts',
      alignMode: 'Shape',
    },
  },
  {
    id: 'mullet-moderno',
    name: 'Mullet Moderno',
    category: 'Moderno',
    durationMinutes: 50,
    priceUsd: 38,
    commercialDescription:
      'Degradado curvo tipo burst fade alrededor de la oreja con textura superior y caída controlada en la nuca.',
    imageUrl: '/styles/mullet-moderno.jpg',
    unsplashFallbackUrl:
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=85',
    demoResultUrl: '/styles/mullet-moderno.jpg',
    technicalConfig: {
      hairFastGanRef: 'mullet-moderno.jpg',
      inpaintingPrompt:
        'photorealistic studio portrait, modern urban burst fade mullet haircut, curved skin fade around ear, textured crown and subtle nape flow, sharp front lineup',
      negativePrompt:
        'cartoon, illustration, 80s costume wig, blurry, distorted face, fake overlay',
      alignMode: 'Shape',
    },
  },
  {
    id: 'pompadour',
    name: 'Pompadour',
    category: 'Clásico',
    durationMinutes: 45,
    priceUsd: 35,
    commercialDescription:
      'Estilo ejecutivo peinado hacia atrás con volumen estructurado a tijera, laterales pulidos y acabado mate.',
    imageUrl: '/styles/pompadour.jpg',
    unsplashFallbackUrl:
      'https://images.unsplash.com/photo-1605497788044-5a32c7078486?auto=format&fit=crop&w=900&q=85',
    demoResultUrl: '/styles/pompadour.jpg',
    technicalConfig: {
      hairFastGanRef: 'pompadour.jpg',
      inpaintingPrompt:
        'photorealistic studio portrait, classic executive pompadour haircut swept back with structured matte clay volume on top and clean tapered scissor sides',
      negativePrompt:
        'cartoon, vector overlay, frizzy hair, greasy shine, buzzed top, artifacts',
      alignMode: 'Face',
    },
  },
  {
    id: 'crop-texturizado',
    name: 'Crop Texturizado',
    category: 'Moderno',
    durationMinutes: 45,
    priceUsd: 32,
    commercialDescription:
      'Corte europeo moderno con flequillo corto recto, capas superiores texturizadas en mate y degradado medio.',
    imageUrl: '/styles/crop-texturizado.jpg',
    unsplashFallbackUrl:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
    demoResultUrl: '/styles/crop-texturizado.jpg',
    technicalConfig: {
      hairFastGanRef: 'crop-texturizado.jpg',
      inpaintingPrompt:
        'photorealistic studio portrait, textured French crop haircut with blunt micro-fringe, mid drop skin fade, choppy layered crown with matte clay texture',
      negativePrompt:
        'cartoon, illustration, long forehead hair, curly afro, plastic texture',
      alignMode: 'Face',
    },
  },
];
