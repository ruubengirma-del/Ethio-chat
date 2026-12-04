import React from 'react';
import { RefreshCw, AlertTriangle, X } from 'lucide-react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error) {
    console.error('AppErrorBoundary caught error:', error);
  }

  handleReloadApp = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] w-full bg-[#0d0b18] text-white flex items-center justify-center p-5">
          <div className="w-full max-w-sm rounded-3xl bg-[#16132b] border border-purple-900/50 p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold">Ethio Chat</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                A temporary screen error occurred. Tap below to refresh safely.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReloadApp}
              className="w-full py-2.5 px-4 rounded-2xl bg-[#7560DF] hover:bg-[#624ec7] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#7560DF]/25"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

interface ModalErrorBoundaryProps {
  isOpen: boolean;
  onClose?: () => void;
  children: React.ReactNode;
}

interface ModalErrorBoundaryState {
  hasError: boolean;
}

export class ModalErrorBoundary extends React.Component<
  ModalErrorBoundaryProps,
  ModalErrorBoundaryState
> {
  constructor(props: ModalErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ModalErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: ModalErrorBoundaryProps) {
    if (this.state.hasError && prevProps.isOpen !== this.props.isOpen && !this.props.isOpen) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error) {
    console.error('ModalErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError && this.props.isOpen) {
      return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#16132b] border border-slate-200 dark:border-purple-900/60 p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              {this.props.onClose && (
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false });
                    this.props.onClose?.();
                  }}
                  className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Could not open this window
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="flex-1 py-2.5 rounded-2xl bg-[#7560DF] hover:bg-[#624ec7] text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 rounded-2xl border border-slate-200 dark:border-purple-900/50 text-slate-700 dark:text-slate-200 font-bold text-xs"
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
