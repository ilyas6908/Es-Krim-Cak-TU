import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { AgendaCategory, AgendaItem } from '../types/pos';
import { formatReadableDateID, getTodayKey } from '../lib/format';

interface AgendaViewProps {
  agendas: AgendaItem[];
  onAddAgenda: (agenda: Omit<AgendaItem, 'id' | 'createdAt' | 'done'>) => void;
  onToggleDone: (agendaId: string) => void;
  onDeleteAgenda: (agendaId: string) => void;
  onSendAgendaToWhatsApp: (agenda: AgendaItem) => void;
}

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const AGENDA_CATEGORIES: AgendaCategory[] = [
  'Pesanan Acara',
  'Restok',
  'Pengiriman',
  'Promo',
  'Lainnya',
];

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function AgendaView({
  agendas,
  onAddAgenda,
  onToggleDone,
  onDeleteAgenda,
  onSendAgendaToWhatsApp,
}: AgendaViewProps) {
  const todayKey = getTodayKey();
  const initialDate = new Date();

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-indexed
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  // Add Agenda Form State
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('14:00');
  const [category, setCategory] = useState<AgendaCategory>('Pesanan Acara');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth],
  );

  // Map dateKey -> count of agendas
  const agendaCountByDate = useMemo(() => {
    const map: Record<string, { total: number; pending: number }> = {};
    agendas.forEach((a) => {
      if (!map[a.dateKey]) map[a.dateKey] = { total: 0, pending: 0 };
      map[a.dateKey].total += 1;
      if (!a.done) map[a.dateKey].pending += 1;
    });
    return map;
  }, [agendas]);

  // Build 7-column calendar cells
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0=Min .. 6=Sab
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { key: string; day: number | null; dateKey: string | null }[] = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ key: `empty-start-${i}`, day: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dk = toDateKey(viewYear, viewMonth, d);
      cells.push({ key: dk, day: d, dateKey: dk });
    }
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      for (let i = 0; i < 7 - remainder; i++) {
        cells.push({ key: `empty-end-${i}`, day: null, dateKey: null });
      }
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayAgendas = useMemo(() => {
    return agendas
      .filter((a) => a.dateKey === selectedDateKey)
      .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
  }, [agendas, selectedDateKey]);

  const upcomingCount = useMemo(
    () => agendas.filter((a) => !a.done && a.dateKey >= todayKey).length,
    [agendas, todayKey],
  );

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function goToday() {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDateKey(todayKey);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Judul agenda wajib diisi.');
      return;
    }
    setFormError('');
    onAddAgenda({
      dateKey: selectedDateKey,
      time: time.trim() || '10:00',
      title: title.trim(),
      category,
      contactName: contactName.trim(),
      phone: phone.trim(),
      note: note.trim(),
    });
    setTitle('');
    setContactName('');
    setPhone('');
    setNote('');
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#101828]">
            Kalender &amp; Agenda
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Klik tanggal untuk menambah jadwal pesanan acara, restok, atau promo — langsung terhubung
            dengan tombol WhatsApp melayang.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#667085] whitespace-nowrap">
          <span>
            Agenda mendatang: <strong className="font-mono text-[#101828] tabular-nums">{upcomingCount}</strong>
          </span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive 1-Month Calendar Grid */}
        <section className="rounded-xl border border-[#E4E7EC] bg-white p-4 sm:p-5 lg:col-span-7">
          {/* Calendar Header */}
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold capitalize text-[#101828] sm:text-xl">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goToday}
                className="min-h-[38px] rounded-lg border border-[#E4E7EC] bg-white px-3 text-xs font-semibold text-[#344054] transition-colors hover:bg-[#F6F7F9] whitespace-nowrap cursor-pointer"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Bulan sebelumnya"
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#344054] transition-colors hover:bg-[#F6F7F9] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Bulan berikutnya"
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#344054] transition-colors hover:bg-[#F6F7F9] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Header Row (Min - Sab) */}
          <div className="mt-5 grid grid-cols-7 gap-1 text-center">
            {DAY_HEADERS.map((day, idx) => (
              <div
                key={day}
                className={`py-2 text-xs font-semibold ${
                  idx === 0 ? 'text-[#DC2626]' : 'text-[#667085]'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* 7-Column Date Grid */}
          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => {
              if (!cell.day || !cell.dateKey) {
                return <div key={cell.key} className="min-h-[48px] sm:min-h-[58px]" aria-hidden="true" />;
              }
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayKey;
              const info = agendaCountByDate[cell.dateKey];
              const hasAgenda = Boolean(info && info.total > 0);
              const hasPending = Boolean(info && info.pending > 0);

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey!)}
                  aria-label={`${formatReadableDateID(cell.dateKey)}${hasAgenda ? `, ${info.total} agenda` : ''}`}
                  aria-pressed={isSelected}
                  className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl border text-sm transition-all sm:min-h-[58px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                    isSelected
                      ? 'border-[#0F766E] bg-[#0F766E] font-bold text-white shadow-sm'
                      : isToday
                      ? 'border-[#0F766E]/50 bg-[#F0FDFA] font-bold text-[#0F766E] hover:bg-[#CCFBF1]/60'
                      : 'border-transparent bg-[#FAFBFB] font-medium text-[#101828] hover:border-[#D0D5DD] hover:bg-white'
                  }`}
                >
                  <span className="font-mono tabular-nums">{cell.day}</span>
                  {hasAgenda && (
                    <span
                      className={`mt-1 flex items-center gap-0.5 font-mono text-[10px] leading-none tabular-nums ${
                        isSelected
                          ? 'text-white/90'
                          : hasPending
                          ? 'text-[#0F766E]'
                          : 'text-[#667085]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected
                            ? 'bg-[#FDE68A]'
                            : hasPending
                            ? 'bg-[#0F766E]'
                            : 'bg-[#98A2B3]'
                        }`}
                      />
                      <span>{info.total}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Selected Day Agenda List + Add Agenda Form */}
        <section className="space-y-5 lg:col-span-5">
          {/* Add Agenda Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[#E4E7EC] bg-white p-5 space-y-3.5"
          >
            <div className="border-b border-[#EEF0F3] pb-3">
              <p className="text-xs font-medium text-[#667085]">Tanggal dipilih</p>
              <h2 className="mt-0.5 font-display text-base font-bold text-[#101828]">
                {formatReadableDateID(selectedDateKey)}
              </h2>
            </div>

            {formError && (
              <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
                {formError}
              </p>
            )}

            <div>
              <label htmlFor="agenda-title" className="mb-1 block text-xs font-medium text-[#475467]">
                Judul Agenda
              </label>
              <input
                id="agenda-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mis. Pesanan 50 Cup Ultah Bu Sari"
                className="h-10 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="agenda-time" className="mb-1 block text-xs font-medium text-[#475467]">
                  Jam (WIB)
                </label>
                <input
                  id="agenda-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#D0D5DD] px-3 font-mono text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
              <div>
                <label htmlFor="agenda-cat" className="mb-1 block text-xs font-medium text-[#475467]">
                  Kategori
                </label>
                <select
                  id="agenda-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AgendaCategory)}
                  className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                >
                  {AGENDA_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="agenda-pic" className="mb-1 block text-xs font-medium text-[#475467]">
                  Nama Pelanggan / PIC
                </label>
                <input
                  id="agenda-pic"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Opsional"
                  className="h-10 w-full rounded-lg border border-[#E4E7EC] px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
              <div>
                <label htmlFor="agenda-wa" className="mb-1 block text-xs font-medium text-[#475467]">
                  No. WhatsApp Tujuan
                </label>
                <input
                  id="agenda-wa"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812..."
                  className="h-10 w-full rounded-lg border border-[#E4E7EC] px-3 font-mono text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="agenda-note" className="mb-1 block text-xs font-medium text-[#475467]">
                Catatan
              </label>
              <input
                id="agenda-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mis. DP lunas, kirim pakai cooler box"
                className="h-10 w-full rounded-lg border border-[#E4E7EC] px-3 text-sm text-[#101828] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D655E] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Agenda &amp; Hubungkan WA</span>
            </button>
          </form>

          {/* Agenda List for Selected Day */}
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Daftar Agenda ({selectedDayAgendas.length})
            </h3>
            {selectedDayAgendas.length === 0 ? (
              <p className="mt-2 text-xs text-[#667085]">
                Belum ada agenda pada tanggal ini. Tambahkan di form di atas.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#EEF0F3]">
                {selectedDayAgendas.map((item) => (
                  <li key={item.id} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            item.done ? 'line-through text-[#98A2B3]' : 'text-[#101828]'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#667085]">
                          <span className="font-mono">{item.time}</span> · {item.category}
                          {item.contactName ? ` · ${item.contactName}` : ''}
                        </p>
                        {item.note && (
                          <p className="mt-1 text-xs text-[#475467]">{item.note}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSendAgendaToWhatsApp(item)}
                          title="Kirim lewat tombol WA melayang"
                          aria-label={`Kirim agenda ${item.title} ke WhatsApp`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleDone(item.id)}
                          aria-label={item.done ? 'Tandai belum selesai' : 'Tandai selesai'}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                            item.done
                              ? 'border-[#0F766E] bg-[#0F766E] text-white'
                              : 'border-[#E4E7EC] bg-white text-[#667085] hover:text-[#0F766E]'
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAgenda(item.id)}
                          aria-label={`Hapus agenda ${item.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#667085] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Development Roadmap & Feature Suggestions */}
      <section className="mt-6 rounded-xl border border-[#E4E7EC] bg-white p-5">
        <h2 className="font-display text-base font-semibold text-[#101828]">
          Saran Pengembangan Selanjutnya untuk Es Krim Cak TU
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border-t border-[#EEF0F3] pt-3 sm:border-t-0 sm:pt-0">
            <h3 className="text-sm font-semibold text-[#101828]">1. Sinkronisasi Agenda ke Sheets</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#475467]">
              Tambahkan tab <span className="font-mono">Agenda</span> di <span className="font-mono">setup.gs</span> agar jadwal pesanan katering bisa dipantau bersama oleh pemilik dan tim produksi.
            </p>
          </div>
          <div className="border-t border-[#EEF0F3] pt-3 sm:border-t-0 sm:pt-0">
            <h3 className="text-sm font-semibold text-[#101828]">2. Hitung HPP &amp; Laba Bersih</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#475467]">
              Simpan harga modal tiap varian es krim agar laporan harian dan bulanan menampilkan margin keuntungan bersih selain omzet kotor.
            </p>
          </div>
          <div className="border-t border-[#EEF0F3] pt-3 sm:border-t-0 sm:pt-0">
            <h3 className="text-sm font-semibold text-[#101828]">3. Pengingat H-1 WhatsApp</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#475467]">
              Hubungkan Google Apps Script dengan trigger harian atau WhatsApp Business API untuk kirim pengingat otomatis pesanan acara H-1.
            </p>
          </div>
          <div className="border-t border-[#EEF0F3] pt-3 sm:border-t-0 sm:pt-0">
            <h3 className="text-sm font-semibold text-[#101828]">4. Multi-Kasir &amp; Tutup Shift</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#475467]">
              Tambahkan pilihan nama kasir serta modal awal laci untuk mencocokkan selisih uang tunai saat tutup toko setiap malam.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
