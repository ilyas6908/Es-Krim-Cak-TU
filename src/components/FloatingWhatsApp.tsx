import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, GripHorizontal, MessageCircle, Send, X } from 'lucide-react';
import { AgendaItem, StoreSettings } from '../types/pos';
import {
  buildWhatsappHref,
  formatReadableDateID,
  formatRupiah,
  getTodayKey,
} from '../lib/format';

interface FloatingWhatsAppProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  settings: StoreSettings;
  activeAgenda: AgendaItem | null;
  upcomingAgendas: AgendaItem[];
  todayRevenue: number;
  todayTrxCount: number;
  onClearActiveAgenda: () => void;
  onGoToAgenda: () => void;
}

interface Position {
  x: number;
  y: number;
}

const STORAGE_KEY = 'caktu_wa_position_v1';
const BTN_SIZE = 56;
const EDGE_MARGIN = 12;

function getDefaultPosition(): Position {
  if (typeof window === 'undefined') return { x: 24, y: 24 };
  const isMobile = window.innerWidth < 768;
  return {
    x: window.innerWidth - BTN_SIZE - (isMobile ? 16 : 24),
    y: window.innerHeight - BTN_SIZE - (isMobile ? 128 : 24),
  };
}

function clampPosition(pos: Position): Position {
  if (typeof window === 'undefined') return pos;
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - BTN_SIZE - EDGE_MARGIN);
  const minY = Math.max(EDGE_MARGIN, 62); // Keep below sticky top header
  const maxY = Math.max(minY, window.innerHeight - BTN_SIZE - EDGE_MARGIN);
  return {
    x: Math.min(maxX, Math.max(EDGE_MARGIN, pos.x)),
    y: Math.min(maxY, Math.max(minY, pos.y)),
  };
}

function loadSavedPosition(): Position {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultPosition();
    const parsed = JSON.parse(raw) as Partial<Position>;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      return clampPosition({ x: parsed.x, y: parsed.y });
    }
  } catch {
    // Fallback to default corner
  }
  return getDefaultPosition();
}

export function FloatingWhatsApp({
  isOpen,
  onToggle,
  onClose,
  settings,
  activeAgenda,
  upcomingAgendas,
  todayRevenue,
  todayTrxCount,
  onClearActiveAgenda,
  onGoToAgenda,
}: FloatingWhatsAppProps) {
  const [position, setPosition] = useState<Position>(() => loadSavedPosition());
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
    source: 'button' | 'header';
  } | null>(null);

  const suppressClickRef = useRef(false);

  // Keep within bounds when viewport resizes or phone rotates
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => clampPosition(prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Persist position after drag finishes
  useEffect(() => {
    if (isDragging) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
    } catch {
      // Ignore storage quota errors
    }
  }, [position, isDragging]);

  const handlePointerDown = useCallback(
    (source: 'button' | 'header') => (e: React.PointerEvent<HTMLElement>) => {
      // Ignore clicks on close X button inside header
      if ((e.target as HTMLElement).closest('[data-no-drag="true"]')) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originX: position.x,
        originY: position.y,
        moved: false,
        source,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [position.x, position.y],
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const state = dragRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    if (!state.moved && Math.hypot(dx, dy) > 6) {
      state.moved = true;
      setIsDragging(true);
    }

    if (state.moved) {
      setPosition(
        clampPosition({
          x: state.originX + dx,
          y: state.originY + dy,
        }),
      );
    }
  }, []);

  const handlePointerEnd = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const state = dragRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (state.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }

    dragRef.current = null;
    setIsDragging(false);
  }, []);

  const handleButtonClick = useCallback(() => {
    if (suppressClickRef.current) return;
    onToggle();
  }, [onToggle]);

  // Auto-dock bubble based on which quadrant the button sits in
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;
  const openLeft = position.x + BTN_SIZE / 2 > viewportW / 2;
  const openUp = position.y + BTN_SIZE / 2 > viewportH / 2;

  const focusAgenda = activeAgenda || upcomingAgendas[0] || null;
  const targetPhone = focusAgenda?.phone || settings.whatsappNumber || settings.phone;

  const waMessage = useMemo(() => {
    if (focusAgenda) {
      const lines = [
        `Halo ${focusAgenda.contactName || 'kak'},`,
        `Pengingat agenda *${settings.storeName}*:`,
        `• Judul: ${focusAgenda.title}`,
        `• Tanggal: ${formatReadableDateID(focusAgenda.dateKey)}`,
        focusAgenda.time ? `• Jam: ${focusAgenda.time} WIB` : '',
        `• Kategori: ${focusAgenda.category}`,
        focusAgenda.note ? `• Catatan: ${focusAgenda.note}` : '',
        '',
        'Terima kasih!',
      ].filter(Boolean);
      return lines.join('\n');
    }

    return [
      `Halo ${settings.storeName}!`,
      `Saya ingin menanyakan menu es krim / jadwal pesanan.`,
      `(Rekap kasir hari ini: ${todayTrxCount} trx · ${formatRupiah(todayRevenue)})`,
    ].join('\n');
  }, [focusAgenda, settings.storeName, todayRevenue, todayTrxCount]);

  const reportMessage = useMemo(() => {
    return [
      `*Laporan Singkat ${settings.storeName}*`,
      `Tanggal: ${formatReadableDateID(getTodayKey())}`,
      `Transaksi selesai: ${todayTrxCount}`,
      `Total pendapatan: ${formatRupiah(todayRevenue)}`,
    ].join('\n');
  }, [settings.storeName, todayRevenue, todayTrxCount]);

  const waHref = buildWhatsappHref(targetPhone, waMessage);
  const reportHref = buildWhatsappHref(settings.whatsappNumber || settings.phone, reportMessage);

  return (
    <div
      className="no-print fixed z-40"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: `${BTN_SIZE}px`,
        height: `${BTN_SIZE}px`,
      }}
    >
      {/* Interactive Greeting Bubble — auto-flips quadrant so it never clips */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Sapaan WhatsApp Es Krim Cak TU"
          className={`absolute w-[300px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-xl ${
            openLeft ? 'right-0' : 'left-0'
          } ${openUp ? 'bottom-[68px]' : 'top-[68px]'}`}
        >
          {/* Draggable Green Bubble Header */}
          <div
            onPointerDown={handlePointerDown('header')}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            title="Geser untuk memindahkan posisi"
            className={`flex touch-none select-none items-center justify-between gap-2 bg-[#1DA851] px-4 py-3 text-white ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <GripHorizontal className="h-4 w-4 shrink-0 text-white/75" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold leading-tight">
                  {settings.storeName}
                </p>
                <p className="mt-0.5 text-[11px] text-white/90">
                  WhatsApp · Geser bebas
                </p>
              </div>
            </div>
            <button
              type="button"
              data-no-drag="true"
              onClick={onClose}
              aria-label="Tutup gelembung WhatsApp"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3 p-4 text-xs">
            {/* Greeting Message Bubble */}
            <div className="rounded-xl rounded-tl-sm border border-[#E4E7EC] bg-[#F8FAFC] p-3 leading-relaxed text-[#334155]">
              {focusAgenda ? (
                <>
                  <p className="font-semibold text-[#0F172A]">
                    {activeAgenda ? 'Agenda terpilih siap dikirim:' : 'Agenda terdekat Anda:'}
                  </p>
                  <p className="mt-1 font-semibold text-[#0F766E]">{focusAgenda.title}</p>
                  <p className="mt-0.5 text-[#475467]">
                    {formatReadableDateID(focusAgenda.dateKey)}
                    {focusAgenda.time ? ` · ${focusAgenda.time} WIB` : ''}
                  </p>
                  {focusAgenda.contactName && (
                    <p className="mt-0.5 text-[#64748B]">PIC: {focusAgenda.contactName}</p>
                  )}
                  {focusAgenda.note && (
                    <p className="mt-1 text-[#475467]">{focusAgenda.note}</p>
                  )}
                  {activeAgenda && (
                    <button
                      type="button"
                      onClick={onClearActiveAgenda}
                      className="mt-2 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] hover:underline cursor-pointer"
                    >
                      Ganti ke pesan umum
                    </button>
                  )}
                </>
              ) : (
                <p>
                  Halo! Ada pesanan acara, restok, atau pertanyaan menu{' '}
                  <strong>{settings.storeName}</strong>? Kirim pesan langsung lewat WhatsApp.
                </p>
              )}
            </div>

            {/* Primary WA Action */}
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#1DA851] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#169144]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{focusAgenda ? 'Kirim Agenda via WhatsApp' : 'Mulai Chat WhatsApp'}</span>
            </a>

            {/* Quick Secondary Links */}
            <div className="grid grid-cols-2 gap-2">
              <a
                href={reportHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-[#E4E7EC] bg-white px-2 text-[11px] font-semibold text-[#344054] hover:bg-[#F6F7F9]"
              >
                Kirim Rekap Hari Ini
              </a>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToAgenda();
                }}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-[#E4E7EC] bg-white px-2 text-[11px] font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
              >
                <CalendarDays className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
                <span>Lihat Agenda</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Draggable Floating Green Circle Button */}
      <button
        type="button"
        onPointerDown={handlePointerDown('button')}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClick={handleButtonClick}
        title="Ketuk untuk buka · Geser untuk pindah posisi"
        aria-label={isOpen ? 'Tutup chat WhatsApp' : 'Buka sapaan WhatsApp'}
        aria-expanded={isOpen}
        className={`relative flex h-14 w-14 touch-none select-none items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-[#1DA851]/35 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1DA851] focus-visible:ring-offset-2 ${
          isDragging
            ? 'scale-110 cursor-grabbing ring-4 ring-[#25D366]/25'
            : 'cursor-grab hover:scale-105 hover:bg-[#1FA855] active:scale-95'
        }`}
      >
        {isOpen ? (
          <X className="h-6 w-6 pointer-events-none" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-7 w-7 fill-white/15 pointer-events-none" aria-hidden="true" />
        )}
        {!isOpen && upcomingAgendas.length > 0 && (
          <span
            aria-label={`${upcomingAgendas.length} agenda mendatang`}
            className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-[#0F172A] px-1 font-mono text-[10px] font-bold text-white tabular-nums"
          >
            {upcomingAgendas.length}
          </span>
        )}
      </button>
    </div>
  );
}
