/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vista a Pantalla Completa de Sala de Espera ("TvDisplayScreen").
 * - Acceso estrictamente restringido por RBAC a los roles 'admin' y 'tv_display' (UserTV).
 * - Lee en tiempo real la configuración activa ('barber_tv_active_config') definida
 *   desde el Módulo de Calibración TV en Administración:
 *   • Escala por pulgadas (40", 50", 55", 65", 75") / Zoom UI manual
 *   • Margen de seguridad Overscan (0px–32px)
 *   • Orientación Horizontal 16:9 o Vertical 9:16 (Tótem)
 *   • Posiciones porcentuales exactas (x%, y%, width%, height%) y visibilidad de los 6 widgets.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Tv, QrCode, X, LogOut } from 'lucide-react';
import QRCode from 'qrcode';
import {
  STORAGE_KEYS_1099,
  WalkInQueueEntry,
} from '../types/operations1099';
import {
  FloorZoneLabel,
  FuturisticFloorPlan,
  INITIAL_FLOOR_ZONES,
  INITIAL_L_PRESET_COORDS,
} from './FuturisticFloorPlan';
import type { QueueChairItem } from './WalkInQueueModule';
import { TvMusicPlayer } from './TvMusicPlayer';
import {
  TvLayoutConfig,
  TvWidgetConfig,
  TV_ACTIVE_CONFIG_STORAGE_KEY,
  TV_CONFIG_SYNC_EVENT,
  loadActiveTvConfig,
} from '../types/tvConfig';
import {
  useLiveTvSponsorAd,
  type SponsorAd,
} from './SponsoredMonetizationModule';
import { NowPlayingTvWidget } from './NowPlayingTvWidget';
import { WatchPartyTvWidget } from './WatchPartyTvWidget';

export const WALKIN_QUEUE_SYNC_EVENT = 'rd-walkin-queue-updated';

export interface TvDisplayScreenProps {
  isOpen: boolean;
  brandName: string;
  chairs: QueueChairItem[];
  floorZones?: FloorZoneLabel[];
  userRole?: 'admin' | 'barber' | 'tv_display';
  onClose: () => void;
  onLogoutTv?: () => void;
}

const TvJoinQrCode: React.FC<{ value: string; size?: number }> = ({
  value,
  size = 112,
}) => {
  const qrData = useMemo(() => {
    try {
      const qr = QRCode.create(value || 'https://labarberiard.com/?walkin=join', {
        errorCorrectionLevel: 'M',
      });
      const count = qr.modules.size;
      const cells: Array<{ x: number; y: number }> = [];
      for (let y = 0; y < count; y++) {
        for (let x = 0; x < count; x++) {
          if (qr.modules.get(x, y)) {
            cells.push({ x, y });
          }
        }
      }
      return { count, cells };
    } catch {
      return { count: 21, cells: [] as Array<{ x: number; y: number }> };
    }
  }, [value]);

  const margin = 2;
  const viewSize = qrData.count + margin * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      shapeRendering="crispEdges"
      className="rounded-xl bg-white shadow-lg shrink-0"
      role="img"
      aria-label="Código QR escaneable para unirse a la fila virtual"
    >
      <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
      {qrData.cells.map((cell) => (
        <rect
          key={`${cell.y}-${cell.x}`}
          x={cell.x + margin}
          y={cell.y + margin}
          width={1}
          height={1}
          fill="#090A0F"
        />
      ))}
    </svg>
  );
};

function readQueueFromStorage(): WalkInQueueEntry[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS_1099.WALK_IN_QUEUE);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export const TvDisplayScreen: React.FC<TvDisplayScreenProps> = ({
  isOpen,
  brandName,
  chairs,
  floorZones = INITIAL_FLOOR_ZONES,
  userRole,
  onClose,
  onLogoutTv,
}) => {
  const [queue, setQueue] = useState<WalkInQueueEntry[]>(() =>
    readQueueFromStorage()
  );
  const [tvConfig, setTvConfig] = useState<TvLayoutConfig>(() =>
    loadActiveTvConfig()
  );
  const [clockLabel, setClockLabel] = useState('03:20 PM');

  // Publicidad patrocinada sincronizada en vivo con transición de desvanecimiento (fade) de 500ms
  const { activeAd, broadcastConfig } = useLiveTvSponsorAd();
  const [displayedSponsorAd, setDisplayedSponsorAd] =
    useState<SponsorAd | null>(activeAd);
  const [isSponsorAdFading, setIsSponsorAdFading] = useState(false);

  useEffect(() => {
    if (!activeAd) {
      setDisplayedSponsorAd(null);
      setIsSponsorAdFading(false);
      return;
    }

    if (!displayedSponsorAd) {
      setDisplayedSponsorAd(activeAd);
      setIsSponsorAdFading(false);
      return;
    }

    if (activeAd.id === displayedSponsorAd.id) {
      setDisplayedSponsorAd(activeAd);
      return;
    }

    setIsSponsorAdFading(true);
    const fadeTimer = window.setTimeout(() => {
      setDisplayedSponsorAd(activeAd);
      setIsSponsorAdFading(false);
    }, 250);

    return () => window.clearTimeout(fadeTimer);
  }, [activeAd, displayedSponsorAd]);

  // Guard RBAC estricto: solo 'admin' o 'tv_display' pueden renderizar esta vista
  const isAuthorized = userRole === 'admin' || userRole === 'tv_display';

  // Sincronización en vivo de la cola Walk-In y de la configuración activa de TV
  useEffect(() => {
    if (!isOpen || !isAuthorized) return;
    setQueue(readQueueFromStorage());
    setTvConfig(loadActiveTvConfig());

    const syncQueue = () => setQueue(readQueueFromStorage());
    const syncTvConfig = () => setTvConfig(loadActiveTvConfig());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS_1099.WALK_IN_QUEUE) syncQueue();
      if (e.key === TV_ACTIVE_CONFIG_STORAGE_KEY) syncTvConfig();
    };

    window.addEventListener(WALKIN_QUEUE_SYNC_EVENT, syncQueue);
    window.addEventListener(TV_CONFIG_SYNC_EVENT, syncTvConfig);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(WALKIN_QUEUE_SYNC_EVENT, syncQueue);
      window.removeEventListener(TV_CONFIG_SYNC_EVENT, syncTvConfig);
      window.removeEventListener('storage', handleStorage);
    };
  }, [isOpen, isAuthorized]);

  useEffect(() => {
    if (!isOpen || !isAuthorized) return;
    const updateClock = () => {
      try {
        setClockLabel(
          new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })
        );
      } catch {
        setClockLabel('03:20 PM');
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
  }, [isOpen, isAuthorized]);

  const waitingEntries = useMemo(
    () => queue.filter((q) => q.status === 'en_fila'),
    [queue]
  );

  const inChairEntries = useMemo(
    () => queue.filter((q) => q.status === 'en_silla'),
    [queue]
  );

  const barberQueueStats = useMemo(
    () =>
      chairs.map((chair) => {
        const waitingForBarber = waitingEntries.filter(
          (q) => q.assignedChairId === chair.id
        );
        const currentlyInChair = inChairEntries.find(
          (q) => q.assignedChairId === chair.id
        );
        return {
          chair,
          waitingCount: waitingForBarber.length,
          activeClientName:
            currentlyInChair?.clientName ||
            (chair.status === 'ocupado' ? 'Cliente en servicio' : null),
        };
      }),
    [chairs, waitingEntries, inChairEntries]
  );

  const getWaitDetailsForTicket = (entry: WalkInQueueEntry, idx: number) => {
    const waitingBeforeSameBarber = waitingEntries
      .slice(0, idx)
      .filter((w) => w.assignedChairId === entry.assignedChairId);
    const targetChair = chairs.find((c) => c.id === entry.assignedChairId);
    const currentCutRem = targetChair?.status === 'ocupado' ? 20 : 0;
    const aheadDuration = waitingBeforeSameBarber.reduce(
      (acc, w) => acc + (w.serviceDurationMinutes || 35),
      0
    );
    return {
      globalPosition: idx + 1,
      approxMinutes: Math.max(5, currentCutRem + aheadDuration),
    };
  };

  if (!isOpen || !isAuthorized) return null;

  const qrJoinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?walkin=join`
      : 'https://labarberiard-scranton.com/?walkin=join';

  const isPortrait = tvConfig.orientation === 'portrait_9_16';
  const visibleWidgets = [...tvConfig.widgets]
    .filter((w) => w.visible)
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const headerVisible = tvConfig.widgets.some(
    (w) => w.id === 'header_clock' && w.visible
  );
  const currentSponsorAd = displayedSponsorAd || activeAd;

  // Renderizado modular de cada uno de los 6 widgets configurables
  const renderWidgetContent = (widget: TvWidgetConfig) => {
    switch (widget.id) {
      case 'header_clock':
        return (
          <div className="h-full w-full rounded-3xl bg-[#14151D]/95 border border-[#26262E] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#D9A05B] text-[#090A0F] flex items-center justify-center font-bold shadow-lg shrink-0">
                <Tv className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-[0.68em] font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold truncate">
                  SALA DE ESPERA · {tvConfig.screenSize}&quot; · SCRANTON, PA
                </div>
                <h1 className="font-display text-[1.45em] sm:text-[1.85em] font-bold text-[#F4F4F6] tracking-wide leading-tight truncate">
                  {brandName}
                </h1>
              </div>
            </div>

            {currentSponsorAd && (
              <div
                className={`hidden xl:flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-[#090A0F] border border-indigo-500/40 max-w-md transition-opacity duration-500 ease-in-out ${
                  isSponsorAdFading ? 'opacity-0' : 'opacity-100'
                }`}
              >
                {currentSponsorAd.imageUrl && (
                  <img
                    src={currentSponsorAd.imageUrl}
                    alt={currentSponsorAd.sponsorName}
                    className="w-12 h-9 rounded-lg object-cover border border-indigo-500/30 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-[0.62em] font-mono-tabular uppercase tracking-wider font-bold text-amber-400 truncate">
                    PATROCINADOR · {currentSponsorAd.sponsorName}
                  </div>
                  <div className="text-[0.78em] font-bold text-white truncate">
                    {currentSponsorAd.shortDescription ||
                      currentSponsorAd.offerText}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="px-4 py-1.5 rounded-2xl bg-[#090A0F] border border-[#26262E] text-right">
                <div className="text-[0.62em] font-mono-tabular uppercase text-[#A1A1AA]">
                  HORA EST
                </div>
                <div className="font-mono-tabular text-[1.25em] font-bold text-[#22C55E] leading-tight">
                  {clockLabel}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#090A0F] border border-[#26262E] hover:border-[#D9A05B] text-[0.75em] font-bold text-[#F4F4F6] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4 text-[#D9A05B]" />
                <span>Salir TV</span>
              </button>

              {userRole === 'tv_display' && onLogoutTv && (
                <button
                  type="button"
                  onClick={onLogoutTv}
                  className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#ef4444]/15 border border-[#ef4444]/40 hover:border-[#ef4444] text-[0.75em] font-bold text-[#fca5a5] flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4 text-[#ef4444]" />
                  <span>Cerrar</span>
                </button>
              )}
            </div>
          </div>
        );

      case 'music_player':
        return (
          <div className="h-full w-full rounded-3xl bg-[#14151D]/90 border border-[#26262E] px-4 py-2.5 flex items-center justify-center">
            <TvMusicPlayer isActive={isOpen && isAuthorized} />
          </div>
        );

      case 'floor_map':
        return (
          <div className="h-full w-full rounded-3xl bg-[#14151D] border-2 border-[#26262E] p-4 sm:p-5 flex flex-col gap-3 overflow-hidden">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#26262E] shrink-0">
              <h2 className="font-display text-[1.25em] font-bold text-[#F4F4F6] uppercase tracking-wider truncate">
                PLANO 2D FUTURISTA EN VIVO
              </h2>
              <span className="px-2.5 py-1 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[0.68em] font-mono-tabular font-bold text-[#22C55E] shrink-0">
                {chairs.filter((c) => c.status !== 'fuera').length} ACTIVAS
              </span>
            </div>

            <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden">
              <div className="w-full">
                <FuturisticFloorPlan
                  mode="tv"
                  compact={true}
                  chairs={chairs.map((c) => {
                    const fallback = INITIAL_L_PRESET_COORDS[c.id] || {
                      x: 50,
                      y: 50,
                    };
                    return {
                      id: c.id,
                      number: c.number,
                      barberName: c.barberName,
                      nickname: c.nickname,
                      specialty: c.specialty,
                      status: c.status,
                      x: typeof c.x === 'number' ? c.x : fallback.x,
                      y: typeof c.y === 'number' ? c.y : fallback.y,
                    };
                  })}
                  zones={floorZones}
                />
              </div>
            </div>
          </div>
        );

      case 'in_chair':
        return (
          <div className="h-full w-full rounded-3xl bg-[#14151D] border-2 border-[#26262E] p-4 sm:p-5 flex flex-col gap-3 overflow-hidden">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#26262E] shrink-0">
              <h2 className="font-display text-[1.25em] font-bold text-[#F4F4F6] uppercase tracking-wider truncate">
                EN SILLA AHORA
              </h2>
              <span className="text-[0.68em] font-mono-tabular text-[#22C55E] font-bold shrink-0">
                {chairs.filter((c) => c.status === 'libre').length} LIBRES
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
              {barberQueueStats.map((stat) => {
                const isFree =
                  stat.chair.status === 'libre' && !stat.activeClientName;
                const isOff = stat.chair.status === 'fuera';
                return (
                  <div
                    key={stat.chair.id}
                    className={`p-3 rounded-2xl bg-[#090A0F] border-2 flex items-center justify-between gap-3 ${
                      isFree
                        ? 'border-[#22C55E]'
                        : isOff
                        ? 'border-[#26262E] opacity-55'
                        : 'border-[#D9A05B]/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#14151D] border border-[#D9A05B]/40 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[0.55em] font-mono-tabular text-[#A1A1AA]">
                          SILLA
                        </span>
                        <span className="font-mono-tabular text-[0.95em] font-bold text-[#D9A05B] leading-none">
                          #0{stat.chair.number}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[0.95em] font-bold text-[#F4F4F6] truncate">
                          {stat.chair.barberName}
                        </div>
                        <div className="text-[0.72em] text-[#A1A1AA] truncate">
                          {stat.chair.specialty}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {isOff ? (
                        <span className="px-2.5 py-1 rounded-lg bg-[#ef4444]/15 text-[#ef4444] font-mono-tabular text-[0.68em] font-bold">
                          FUERA
                        </span>
                      ) : isFree ? (
                        <span className="px-3 py-1.5 rounded-xl bg-[#22C55E] text-[#090A0F] font-mono-tabular text-[0.75em] font-bold">
                          ¡LIBRE!
                        </span>
                      ) : (
                        <div>
                          <div className="text-[0.62em] font-mono-tabular text-[#D9A05B] uppercase">
                            ATENDIENDO
                          </div>
                          <div className="text-[0.85em] font-bold text-[#F4F4F6]">
                            {stat.activeClientName}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'walkin_queue':
        return (
          <div className="h-full w-full rounded-3xl bg-[#14151D] border-2 border-[#26262E] p-4 sm:p-6 flex flex-col gap-3 overflow-hidden">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#26262E] shrink-0">
              <h2 className="font-display text-[1.3em] font-bold text-[#D9A05B] uppercase tracking-wider truncate">
                PRÓXIMOS EN FILA ({waitingEntries.length})
              </h2>
              <span className="text-[0.65em] font-mono-tabular text-[#A1A1AA] hidden sm:inline">
                AVISO AUTOMÁTICO WHATSAPP
              </span>
            </div>

            {waitingEntries.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-1.5">
                <div className="font-display text-[1.25em] font-bold text-[#22C55E]">
                  Sin clientes en espera
                </div>
                <p className="text-[0.8em] text-[#A1A1AA]">
                  Escanea el código QR para tomar turno inmediato.
                </p>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
                {waitingEntries.slice(0, 6).map((entry, idx) => {
                  const details = getWaitDetailsForTicket(entry, idx);
                  return (
                    <div
                      key={entry.id}
                      className={`p-3.5 rounded-2xl bg-[#090A0F] border-2 flex items-center justify-between gap-3 ${
                        idx === 0
                          ? 'border-[#22C55E] shadow-[0_0_20px_rgba(34,197,94,0.18)]'
                          : 'border-[#26262E]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl font-mono-tabular text-[0.95em] font-bold flex items-center justify-center shrink-0 ${
                            idx === 0
                              ? 'bg-[#22C55E] text-[#090A0F]'
                              : 'bg-[#D9A05B] text-[#090A0F]'
                          }`}
                        >
                          #{details.globalPosition}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[1em] font-bold text-[#F4F4F6] truncate">
                              {entry.clientName}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#14151D] border border-[#26262E] font-mono-tabular text-[0.68em] text-[#D9A05B]">
                              {entry.ticketCode}
                            </span>
                          </div>
                          <div className="text-[0.75em] text-[#A1A1AA] truncate">
                            Barbero:{' '}
                            <strong className="text-[#D9A05B]">
                              {entry.barberName}
                            </strong>{' '}
                            · {entry.serviceName}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono-tabular text-[1.05em] font-bold text-[#22C55E]">
                          ~{details.approxMinutes} min
                        </div>
                        <div className="text-[0.62em] font-mono-tabular text-[#A1A1AA]">
                          {idx === 0 ? 'PRÓXIMO' : 'ESTIMADO'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'qr_checkin':
        return (
          <div className="h-full w-full p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-[#14151D] via-[#1C1D27] to-[#D9A05B]/20 border-2 border-[#D9A05B] flex items-center justify-between gap-4 overflow-hidden">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#D9A05B] text-[#090A0F] font-mono-tabular text-[0.68em] font-bold">
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">ESCANEA Y ÚNETE A LA FILA</span>
              </div>
              <h3 className="font-display text-[1.15em] font-bold text-[#F4F4F6] truncate">
                ¿Acabas de llegar?
              </h3>
              <p className="text-[0.75em] text-[#A1A1AA] line-clamp-2">
                Escanea el QR con tu celular para tomar turno y recibir aviso por WhatsApp.
              </p>
            </div>

            <TvJoinQrCode
              value={qrJoinUrl}
              size={Math.round(92 * Math.min(1.15, Math.max(0.85, tvConfig.uiScale)))}
            />
          </div>
        );

      case 'sponsor_tv_widget': {
        const isWide = widget.width >= widget.height * 1.35;
        const cardStyle = broadcastConfig.cardStyle || 'glass';

        return (
          <div
            className={`relative h-full w-full rounded-3xl overflow-hidden transition-all ${
              cardStyle === 'vip_gold'
                ? 'bg-[#090A0F] border-2 border-[#D9A05B] shadow-[0_0_24px_rgba(217,160,91,0.3)]'
                : cardStyle === 'full_overlay'
                ? 'bg-[#090A0F] border-2 border-indigo-500/60 shadow-[0_0_24px_rgba(99,102,241,0.28)]'
                : 'bg-[#14151D]/90 backdrop-blur-md border-2 border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.2)]'
            }`}
          >
            {currentSponsorAd ? (
              <div
                className={`relative w-full h-full transition-opacity duration-500 ease-in-out ${
                  isSponsorAdFading ? 'opacity-0' : 'opacity-100'
                }`}
              >
                {cardStyle === 'full_overlay' ? (
                  <div className="relative w-full h-full">
                    {currentSponsorAd.imageUrl && (
                      <img
                        src={currentSponsorAd.imageUrl}
                        alt={currentSponsorAd.sponsorName}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent p-4 flex flex-col justify-end">
                      <span className="text-[0.68em] font-mono-tabular uppercase tracking-widest font-extrabold text-amber-400 truncate">
                        ★ PATROCINADOR VIP · {currentSponsorAd.sponsorName}
                      </span>
                      <h3 className="font-display text-[1.1em] font-bold text-white truncate">
                        {currentSponsorAd.headline}
                      </h3>
                      <p className="text-[0.76em] text-zinc-200 line-clamp-2 leading-snug">
                        {currentSponsorAd.shortDescription ||
                          currentSponsorAd.offerText}
                      </p>
                    </div>
                  </div>
                ) : isWide ? (
                  /* Formato Ancho (Banner Horizontal): Imagen a la izquierda y texto a la derecha */
                  <div className="w-full h-full flex items-center gap-4 p-3.5 sm:p-4">
                    {currentSponsorAd.imageUrl && (
                      <img
                        src={currentSponsorAd.imageUrl}
                        alt={currentSponsorAd.sponsorName}
                        className="h-full w-2/5 max-w-[210px] rounded-2xl object-cover border border-white/15 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/40 text-[0.62em] font-mono-tabular uppercase tracking-wider font-extrabold text-amber-400 truncate">
                        ★ {currentSponsorAd.sponsorName}
                      </div>
                      <h3 className="font-display text-[1.08em] font-bold text-white truncate">
                        {currentSponsorAd.headline}
                      </h3>
                      <p className="text-[0.76em] text-zinc-300 line-clamp-2 leading-snug">
                        {currentSponsorAd.shortDescription ||
                          currentSponsorAd.offerText}
                      </p>
                    </div>
                  </div>
                ) : (
                  /* Formato Alto o Cuadrado: Imagen arriba y descripción abajo */
                  <div className="w-full h-full flex flex-col p-3.5 sm:p-4 gap-2.5">
                    {currentSponsorAd.imageUrl && (
                      <img
                        src={currentSponsorAd.imageUrl}
                        alt={currentSponsorAd.sponsorName}
                        className="w-full h-3/5 rounded-2xl object-cover border border-white/15 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1 flex flex-col justify-center space-y-1">
                      <div className="text-[0.65em] font-mono-tabular uppercase tracking-wider font-extrabold text-amber-400 truncate">
                        ★ {currentSponsorAd.sponsorName}
                      </div>
                      <h3 className="font-display text-[1em] font-bold text-white truncate">
                        {currentSponsorAd.headline}
                      </h3>
                      <p className="text-[0.74em] text-zinc-300 line-clamp-2 leading-snug">
                        {currentSponsorAd.shortDescription ||
                          currentSponsorAd.offerText}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center p-4 text-center font-mono-tabular text-[0.8em] font-bold text-indigo-300">
                📺 LA BARBERÍA TV · EN VIVO
              </div>
            )}
          </div>
        );
      }

      case 'now_playing_tv':
        return (
          <NowPlayingTvWidget
            widthPercent={widget.width}
            heightPercent={widget.height}
          />
        );

      case 'watch_party_tv':
        return <WatchPartyTvWidget />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modo Pantalla TV de Sala de Espera"
      className="fixed inset-0 z-50 bg-[#050609] text-[#F4F4F6] overflow-y-auto lg:overflow-hidden flex items-center justify-center"
      style={{
        padding: `${tvConfig.overscanPx}px`,
        fontSize: `${Math.round(tvConfig.uiScale * 100)}%`,
      }}
    >
      {/* Controles de salida de emergencia siempre accesibles si el admin oculta el widget de encabezado */}
      {!headerVisible && (
        <div className="fixed top-4 right-4 z-[60] flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#14151D]/95 border border-[#D9A05B]/60 text-xs font-bold text-[#F4F4F6] flex items-center gap-2 cursor-pointer shadow-xl"
          >
            <X className="w-4 h-4 text-[#D9A05B]" />
            <span>Salir de Modo TV</span>
          </button>
          {userRole === 'tv_display' && onLogoutTv && (
            <button
              type="button"
              onClick={onLogoutTv}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#ef4444]/20 border border-[#ef4444]/50 text-xs font-bold text-[#fca5a5] flex items-center gap-2 cursor-pointer shadow-xl"
            >
              <LogOut className="w-4 h-4 text-[#ef4444]" />
              <span>Cerrar Sesión</span>
            </button>
          )}
        </div>
      )}

      {/* Contenedor Proporcional del Televisor (16:9 completo o 9:16 Tótem Vertical) */}
      <div
        className={`relative w-full h-full bg-[#090A0F] rounded-3xl border border-[#26262E]/70 shadow-2xl overflow-y-auto lg:overflow-hidden ${
          isPortrait ? 'max-w-[640px] mx-auto' : 'max-w-[2400px]'
        }`}
      >
        {/* En pantallas TV / Desktop (>= 1024px): Posicionamiento Dinámico Exacto del Editor Drag & Drop */}
        <div className="hidden lg:block relative w-full h-full min-h-[700px]">
          {visibleWidgets.map((widget) => (
            <div
              key={widget.id}
              style={{
                left: `${widget.x}%`,
                top: `${widget.y}%`,
                width: `${widget.width}%`,
                height: `${widget.height}%`,
                zIndex: widget.zIndex,
              }}
              className="absolute p-1.5"
            >
              {renderWidgetContent(widget)}
            </div>
          ))}
        </div>

        {/* En pantallas móviles / tablets (< 1024px): Apilado limpio respetando el orden vertical y visibilidad */}
        <div className="lg:hidden flex flex-col gap-4 p-3 sm:p-5">
          {visibleWidgets.map((widget) => (
            <div key={widget.id} className="w-full">
              {renderWidgetContent(widget)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
