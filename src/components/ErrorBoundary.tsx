import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1318] p-6 text-slate-100">
          <div className="w-full max-w-md bg-[#161f27] border-2 border-rose-500/60 p-6 space-y-4 text-center shadow-2xl">
            <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
            <h2 className="font-pixel text-lg text-[#fef3c7]">Something Went Wrong</h2>
            <p className="text-xs text-slate-300 break-words max-h-28 overflow-y-auto">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-sm font-semibold text-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
