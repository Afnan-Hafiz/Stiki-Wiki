import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { TitleBar } from './TitleBar';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    try {
      localStorage.removeItem('sticki-auth-neon');
    } catch {}
    this.setState({ hasError: false, error: null });
    window.location.hash = '#/desktop';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col h-screen w-full bg-[#0A0A0A] text-white select-none overflow-hidden">
          <TitleBar title="Stiki-Wiki" subtitle="System Recovery" />
          <div className="flex-1 flex items-center justify-center p-6 overflow-auto">
          <div className="max-w-md w-full bg-[#121212] border border-[#27272A] rounded-2xl p-8 shadow-card text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-red-950/40 border border-red-800/60 text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Something went wrong</h2>
              <p className="text-xs text-zinc-400 mt-1">
                The application encountered an unexpected display error.
              </p>
            </div>
            {this.state.error && (
              <pre className="p-3 bg-black border border-zinc-800 rounded-lg text-left text-[11px] text-red-300 overflow-x-auto max-h-32 font-mono">
                {this.state.error.message || String(this.state.error)}
              </pre>
            )}
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={this.handleReload}
                className="btn-ghost gap-1.5 text-xs py-2 px-3"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reload
              </button>
              <button
                onClick={this.handleReset}
                className="btn-primary gap-1.5 text-xs py-2 px-4"
              >
                <Home className="w-3.5 h-3.5" />
                Return to Desktop
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

    return this.props.children;
  }
}
