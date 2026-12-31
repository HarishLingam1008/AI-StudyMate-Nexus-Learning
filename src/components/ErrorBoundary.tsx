import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F6F0] p-6 dark:bg-[#0B1410]">
          <div className="modal-3d w-full max-w-md rounded-3xl p-7 text-center">
            <h1 className="font-display text-xl font-bold text-[#11241B] dark:text-[#F2EFE7]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#4A6156] dark:text-[#A9C2B5]">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="btn-3d-primary mt-5 rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              Reload AI StudyMate
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
