/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Servidor Express + Vite middleware en puerto 3000.
 * Expone las rutas reales de backend:
 *  - POST /api/generate-hairstyle (HairFastGAN con preservación estricta de identidad 768x1024)
 *  - POST /api/whatsapp-notify (WhatsApp Cloud API + fallback wa.me)
 */

import 'dotenv/config';
import express from 'express';
import type {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { POST as generateHairstylePost } from './src/app/api/generate-hairstyle/route.ts';
import { POST as whatsappNotifyPost } from './src/app/api/whatsapp-notify/route.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

type WebRouteHandler = (request: globalThis.Request) => Promise<globalThis.Response>;

async function delegateWebRoute(
  handler: WebRouteHandler,
  req: ExpressRequest,
  res: ExpressResponse
): Promise<void> {
  try {
    // Usa origen local fijo para evitar suplantación de Host en descargas /styles/*
    const safeUrl = `http://127.0.0.1:${PORT}${req.originalUrl}`;
    const webRequest = new globalThis.Request(safeUrl, {
      method: req.method,
      headers: {
        'content-type': 'application/json',
      },
      body:
        req.method === 'GET' || req.method === 'HEAD'
          ? undefined
          : JSON.stringify(req.body ?? {}),
    });

    const webResponse = await handler(webRequest);
    const contentType =
      webResponse.headers.get('content-type') || 'application/json; charset=utf-8';
    const responseBody = await webResponse.text();

    res.status(webResponse.status).setHeader('Content-Type', contentType).send(responseBody);
  } catch (error) {
    console.error('[API Server Error]', error);
    res.status(500).json({
      success: false,
      message: 'Error interno al procesar la solicitud en el servidor.',
    });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  // Límite suficiente para retratos normalizados 768x1024 en Base64 sin permitir abusos
  app.use(express.json({ limit: '15mb' }));

  // Rutas reales de API
  app.post('/api/generate-hairstyle', (req, res) => {
    void delegateWebRoute(generateHairstylePost, req, res);
  });

  app.post('/api/whatsapp-notify', (req, res) => {
    void delegateWebRoute(whatsappNotifyPost, req, res);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', port: PORT });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Con HMR/WS deshabilitados en middlewareMode, Vite 8 sigue inyectando /@vite/client
    // intentando abrir un WebSocket al puerto 24678. Servimos un shim ligero compatible con
    // updateStyle/removeStyle/createHotContext sin conexiones WebSocket.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(`
const sheetsMap = new Map();

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}

export class ErrorOverlay {}
`);
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

void startServer();
