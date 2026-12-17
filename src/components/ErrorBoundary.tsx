import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9FAF8] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E1E6DF] p-8 space-y-4">
            <p className="text-xs font-mono tracking-wider text-[#525B54] uppercase">
              ReLap System Notice
            </p>
            <h1 className="font-editorial text-2xl text-[#141915]">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#525B54] leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 bg-[#141915] text-white text-sm font-medium hover:bg-[#2D5A3D] transition-colors"
            >
              Reload Marketplace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
