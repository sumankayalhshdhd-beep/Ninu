import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { NinuLogo } from './NinuLogo';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'Something went wrong while loading NINU.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        readable = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'access'} at ${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error string
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error): void {
    console.error('NINU ErrorBoundary caught:', error);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF9FB] dark:bg-[#140D11] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white dark:bg-[#1E141A] border border-[#F2DFE6] dark:border-[#3B2632] rounded-3xl p-8 text-center">
            <div className="flex justify-center mb-5">
              <NinuLogo size="md" />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#FDF0F5] dark:bg-[#3A1E2B] text-[#E83E79] flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#24161D] dark:text-[#FDF2F6] mb-2">
              Unable to complete that action
            </h1>
            <p className="text-sm text-[#6B515C] dark:text-[#CFAEB9] mb-6 break-words">
              {this.state.message}
            </p>
            <button
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-sm font-semibold transition-colors min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload NINU</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
