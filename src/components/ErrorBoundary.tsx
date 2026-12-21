import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan saat memuat aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetLocal = () => {
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith('caktu_'));
      keys.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9] px-4 py-10 text-[#101828]">
        <div className="w-full max-w-md rounded-2xl border border-[#E4E7EC] bg-white p-6 text-center shadow-sm">
          <h1 className="font-display text-xl font-bold text-[#101828]">
            Aplikasi Mengalami Kendala
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#667085]">
            Halaman gagal dimuat karena kesalahan teknis atau data cache browser yang tidak sesuai.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 font-mono text-[11px] text-[#B91C1C] break-words">
              {this.state.message}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[42px] w-full rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
            <button
              type="button"
              onClick={this.handleResetLocal}
              className="min-h-[40px] w-full rounded-xl border border-[#D0D5DD] bg-white px-4 text-xs font-semibold text-[#344054] hover:bg-[#F6F7F9] cursor-pointer"
            >
              Reset Cache Data Lokal &amp; Muat Ulang
            </button>
          </div>
        </div>
      </div>
    );
  }
}
