import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; label?: string },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error) {
    console.error(`[ErrorBoundary${this.props.label ? `:${this.props.label}` : ''}]`, error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex h-full min-h-[200px] w-full items-center justify-center bg-[#FFF9F0] p-6">
        <div className="flex max-w-sm flex-col items-center gap-3 rounded-3xl border-4 border-white bg-white p-6 text-center shadow-xl">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Oops! Something hiccuped
          </h2>
          <p className="text-xs font-bold text-slate-500">
            {this.state.message || 'Your design is safely auto-saved on this device.'}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="toy-btn flex h-10 items-center gap-1.5 rounded-xl bg-[#2B7DE9] px-4 text-xs font-extrabold text-white shadow-toy hover:bg-sky-600"
          >
            <RotateCcw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      </div>
    );
  }
}
