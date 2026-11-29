/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ChairPushAlert {
  id: string;
  chairId: string;
  chairNumber: number;
  barberName: string;
  title: string;
  body: string;
  timestamp: string;
  deliveredVia: 'ServiceWorker Push API' | 'Notification API' | 'In-App Live Push Stream';
}

const PUSH_CHANNEL_NAME = 'rd_barber_chair_push_channel_v1';

/**
 * Plays a subtle two-tone chime using the Web Audio API when a chair becomes free.
 */
export function playChairFreeChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // First note (E5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, now);
    gain1.gain.setValueAtTime(0.14, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.28);

    // Second note (A5)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880.0, now + 0.14);
    gain2.gain.setValueAtTime(0.16, now + 0.14);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.14);
    osc2.stop(now + 0.55);
  } catch {
    // Ignore audio context restrictions if user hasn't interacted yet
  }
}

/**
 * Registers the Service Worker (/sw-push.js) for Web Push API notifications.
 */
export async function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const registration = await navigator.serviceWorker.register('/sw-push.js', {
      scope: '/',
    });
    return registration;
  } catch {
    return null;
  }
}

/**
 * Requests browser Web Notification permission and returns the current state.
 */
export async function requestWebPushPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

/**
 * Dispatches a real-time Web Push Notification via Service Worker Push API,
 * native Notification API fallback, and Cross-Tab BroadcastChannel.
 */
export async function triggerChairFreedPushNotification(params: {
  chairId: string;
  chairNumber: number;
  barberName: string;
  specialty: string;
}): Promise<ChairPushAlert> {
  const { chairId, chairNumber, barberName, specialty } = params;
  const nowStr = new Date().toLocaleTimeString('es-DO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const title = `¡Silla #0${chairNumber} Libre Ahora! — ${barberName}`;
  const body = `¡Activo! ${barberName} (${specialty}) acaba de cambiar de Ocupado a Libre. ¡Agarra tu turno en la silla ahora mismo!`;

  let deliveredVia: ChairPushAlert['deliveredVia'] = 'In-App Live Push Stream';

  playChairFreeChime();

  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          if (reg.active) {
            reg.active.postMessage({
              type: 'CHAIR_FREED_PUSH',
              payload: { title, body, chairId },
            });
          } else {
            await reg.showNotification(title, {
              body,
              tag: `chair-free-${chairId}-${Date.now()}`,
            });
          }
          deliveredVia = 'ServiceWorker Push API';
        } else {
          new Notification(title, { body, tag: `chair-free-${chairId}` });
          deliveredVia = 'Notification API';
        }
      } else {
        new Notification(title, { body, tag: `chair-free-${chairId}` });
        deliveredVia = 'Notification API';
      }
    } catch {
      deliveredVia = 'In-App Live Push Stream';
    }
  }

  const alertObj: ChairPushAlert = {
    id: `push-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    chairId,
    chairNumber,
    barberName,
    title,
    body,
    timestamp: nowStr,
    deliveredVia,
  };

  // Broadcast across browser tabs so a client tab receives the push alert if a barber tab frees the chair
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(PUSH_CHANNEL_NAME);
      channel.postMessage({ type: 'CHAIR_FREED_ALERT', alert: alertObj });
      channel.close();
    }
  } catch {
    // Ignore if BroadcastChannel is not supported
  }

  return alertObj;
}

export function subscribeToCrossTabChairPush(
  onAlertReceived: (alert: ChairPushAlert) => void
): () => void {
  if (typeof BroadcastChannel === 'undefined') {
    return () => {};
  }
  const channel = new BroadcastChannel(PUSH_CHANNEL_NAME);
  const handler = (event: MessageEvent) => {
    if (event.data?.type === 'CHAIR_FREED_ALERT' && event.data.alert) {
      playChairFreeChime();
      onAlertReceived(event.data.alert as ChairPushAlert);
    }
  };
  channel.addEventListener('message', handler);
  return () => {
    channel.removeEventListener('message', handler);
    channel.close();
  };
}
