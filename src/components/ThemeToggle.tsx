export type AppTheme = 'light' | 'dark';

interface ThemeSvgProps {
  className?: string;
}

export function SunSvgIcon({ className = 'h-4 w-4' }: ThemeSvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="4.25" fill="currentColor" fillOpacity="0.18" />
      <path d="M12 2.25v2.25" />
      <path d="M12 19.5v2.25" />
      <path d="M4.93 4.93l1.59 1.59" />
      <path d="M17.48 17.48l1.59 1.59" />
      <path d="M2.25 12h2.25" />
      <path d="M19.5 12h2.25" />
      <path d="M4.93 19.07l1.59-1.59" />
      <path d="M17.48 6.52l1.59-1.59" />
    </svg>
  );
}

export function MoonSvgIcon({ className = 'h-4 w-4' }: ThemeSvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
        fill="currentColor"
        fillOpacity="0.2"
      />
      <path d="M17.5 4.5v2" strokeWidth={1.7} />
      <path d="M16.5 5.5h2" strokeWidth={1.7} />
    </svg>
  );
}

interface ThemeToggleButtonProps {
  theme: AppTheme;
  onToggle: () => void;
}

export function ThemeToggleButton({ theme, onToggle }: ThemeToggleButtonProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Aktifkan tema terang siang' : 'Aktifkan tema gelap malam'}
      title={isDark ? 'Ganti ke Tema Terang Siang' : 'Ganti ke Tema Gelap Malam'}
      className={`theme-toggle-btn inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
        isDark
          ? 'border-[#334155] bg-[#1E293B] text-[#FDE68A] hover:border-[#60A5FA]/60 hover:bg-[#263244]'
          : 'border-[#E4E7EC] bg-[#F8FAFC] text-[#344054] hover:border-[#F59E0B]/60 hover:bg-[#FFFBEB] hover:text-[#B45309]'
      }`}
    >
      <span className="relative inline-flex h-4 w-4 items-center justify-center overflow-hidden">
        <SunSvgIcon
          className={`absolute h-4 w-4 transition-all duration-300 ease-out ${
            isDark
              ? 'rotate-90 scale-0 opacity-0 text-[#FBBF24]'
              : 'rotate-0 scale-100 opacity-100 text-[#D97706]'
          }`}
        />
        <MoonSvgIcon
          className={`absolute h-4 w-4 transition-all duration-300 ease-out ${
            isDark
              ? 'rotate-0 scale-100 opacity-100 text-[#93C5FD]'
              : '-rotate-90 scale-0 opacity-0 text-[#6366F1]'
          }`}
        />
      </span>
      <span className="md:hidden lg:inline">{isDark ? 'Malam' : 'Siang'}</span>
    </button>
  );
}

interface ThemeToggleCardProps {
  theme: AppTheme;
  onToggle: () => void;
}

export function ThemeToggleCard({ theme, onToggle }: ThemeToggleCardProps) {
  const isDark = theme === 'dark';

  return (
    <section
      aria-label="Pengaturan tema gelap dan terang"
      className={`theme-card mb-3.5 overflow-hidden rounded-2xl border p-3.5 transition-all duration-300 sm:p-4 ${
        isDark
          ? 'border-[#263244] bg-[#0F172A] shadow-lg shadow-black/25'
          : 'border-[#E4E7EC] bg-white shadow-xs'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Sun/Moon emblem + description */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all duration-300 ${
              isDark
                ? 'border-[#3B82F6]/35 bg-[#1E293B] text-[#93C5FD] shadow-inner shadow-blue-950/60'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#D97706] shadow-inner shadow-amber-100'
            }`}
          >
            <SunSvgIcon
              className={`absolute h-5 w-5 transition-all duration-300 ease-out ${
                isDark ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'
              }`}
            />
            <MoonSvgIcon
              className={`absolute h-5 w-5 transition-all duration-300 ease-out ${
                isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                className={`font-display text-sm font-bold tracking-tight transition-colors duration-300 sm:text-[15px] ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#101828]'
                }`}
              >
                {isDark ? 'Tema Gelap Malam' : 'Tema Terang Siang'}
              </h2>
              <span
                className={`font-mono text-[10px] font-semibold uppercase tracking-wide transition-colors duration-300 ${
                  isDark ? 'text-[#5EEAD4]' : 'text-[#0F766E]'
                }`}
              >
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </span>
            </div>
            <p
              className={`mt-0.5 text-xs transition-colors duration-300 ${
                isDark ? 'text-[#94A3B8]' : 'text-[#667085]'
              }`}
            >
              {isDark
                ? 'Latar redup nyaman di mata dengan kontras teks tinggi untuk operasional malam.'
                : 'Latar bersih cerah dengan kontras tajam untuk keterbacaan optimal di siang hari.'}
            </p>
          </div>
        </div>

        {/* Right: Sliding Sun/Moon Switch */}
        <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
          <div
            className="hidden items-center gap-1.5 xl:flex"
            aria-label="Ringkasan token kontras aktif"
          >
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] transition-colors duration-300 ${
                isDark
                  ? 'border-[#334155] bg-[#1E293B] text-[#CBD5E1]'
                  : 'border-[#E4E7EC] bg-[#F6F7F9] text-[#475467]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: isDark ? '#0B1220' : '#F6F7F9' }}
              />
              <span>Latar</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] transition-colors duration-300 ${
                isDark
                  ? 'border-[#334155] bg-[#1E293B] text-[#CBD5E1]'
                  : 'border-[#E4E7EC] bg-[#F6F7F9] text-[#475467]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: isDark ? '#F8FAFC' : '#101828' }}
              />
              <span>Teks</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] transition-colors duration-300 ${
                isDark
                  ? 'border-[#334155] bg-[#1E293B] text-[#CBD5E1]'
                  : 'border-[#E4E7EC] bg-[#F6F7F9] text-[#475467]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: isDark ? '#2DD4BF' : '#0F766E' }}
              />
              <span>Aksen</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onToggle}
            role="switch"
            aria-checked={isDark}
            aria-label={isDark ? 'Matikan mode gelap malam' : 'Aktifkan mode gelap malam'}
            className={`group relative inline-flex h-10 w-[84px] items-center rounded-full border p-1 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] focus-visible:ring-offset-2 cursor-pointer ${
              isDark
                ? 'border-[#334155] bg-[#1E293B] focus-visible:ring-offset-[#0F172A]'
                : 'border-[#D0D5DD] bg-[#EEF0F3] focus-visible:ring-offset-white'
            }`}
          >
            {/* Track background icons */}
            <span className="pointer-events-none flex w-full items-center justify-between px-1.5">
              <SunSvgIcon
                className={`h-3.5 w-3.5 transition-opacity duration-300 ${
                  isDark ? 'opacity-35 text-[#94A3B8]' : 'opacity-0'
                }`}
              />
              <MoonSvgIcon
                className={`h-3.5 w-3.5 transition-opacity duration-300 ${
                  isDark ? 'opacity-0' : 'opacity-45 text-[#475467]'
                }`}
              />
            </span>

            {/* Sliding thumb */}
            <span
              className={`absolute top-1 left-1 flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDark
                  ? 'translate-x-[44px] bg-[#0B1220] text-[#93C5FD] ring-1 ring-[#3B82F6]/40'
                  : 'translate-x-0 bg-white text-[#D97706] ring-1 ring-[#FDE68A]'
              }`}
            >
              {isDark ? (
                <MoonSvgIcon className="h-4 w-4 transition-transform duration-300" />
              ) : (
                <SunSvgIcon className="h-4 w-4 transition-transform duration-300" />
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Compact contrast preview row (shows live shift of summary card contrast) */}
      <div
        className={`mt-3 grid grid-cols-3 gap-2 border-t pt-2.5 text-[11px] transition-colors duration-300 ${
          isDark ? 'border-[#263244]' : 'border-[#EEF0F3]'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-300"
            style={{ backgroundColor: isDark ? '#111827' : '#FFFFFF', border: isDark ? '1px solid #334155' : '1px solid #D0D5DD' }}
          />
          <span className={`truncate transition-colors duration-300 ${isDark ? 'text-[#CBD5E1]' : 'text-[#475467]'}`}>
            Kartu: <strong className={isDark ? 'text-[#F8FAFC]' : 'text-[#101828]'}>{isDark ? '#111827' : '#FFFFFF'}</strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-300"
            style={{ backgroundColor: isDark ? '#263244' : '#E4E7EC' }}
          />
          <span className={`truncate transition-colors duration-300 ${isDark ? 'text-[#CBD5E1]' : 'text-[#475467]'}`}>
            Border: <strong className={isDark ? 'text-[#F8FAFC]' : 'text-[#101828]'}>{isDark ? '#263244' : '#E4E7EC'}</strong>
          </span>
        </div>
        <div className="flex items-center justify-end gap-1.5 min-w-0">
          <span
            className={`font-mono text-[10px] font-semibold transition-colors duration-300 ${
              isDark ? 'text-[#5EEAD4]' : 'text-[#0F766E]'
            }`}
          >
            Kontras {isDark ? 'Malam AA+' : 'Siang AA+'}
          </span>
        </div>
      </div>
    </section>
  );
}
