import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface BoundaryState {
  error: Error | null;
}

class RootErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h1 className="text-lg font-bold text-[#0F2044]">Terjadi kendala saat memuat tampilan</h1>
            <p className="text-sm text-slate-600">{this.state.error.message}</p>
            <div className="pt-2 flex gap-3">
              <a
                href="/output/reels-server-sekolah.mp4"
                download="reels-server-sekolah-edtekno.mp4"
                className="px-4 py-2 text-xs font-bold text-white bg-[#6D28D9] rounded-lg"
              >
                Unduh Video MP4
              </a>
              <a
                href="/output/reels-cover.png"
                download="reels-cover-edtekno.png"
                className="px-4 py-2 text-xs font-bold text-[#0F2044] border border-slate-300 rounded-lg"
              >
                Unduh Cover PNG
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>,
);
