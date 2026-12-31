import React, { Suspense } from 'react';
import type { ImmersiveEnvironmentProps } from './ImmersiveEnvironment';

const ImmersiveEnvironmentLazy = React.lazy(() => import('./ImmersiveEnvironment'));

interface EnvErrorState {
  hasError: boolean;
}

class EnvErrorBoundary extends React.Component<
  { children: React.ReactNode },
  EnvErrorState
> {
  state: EnvErrorState = { hasError: false };

  static getDerivedStateFromError(): EnvErrorState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Gracefully fall back to layered atmospheric CSS backdrop
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          aria-hidden="true"
          className="immersive-env-fallback pointer-events-none fixed inset-0 z-0"
        />
      );
    }
    return this.props.children;
  }
}

export const LazyImmersiveEnvironment: React.FC<ImmersiveEnvironmentProps> = (props) => {
  return (
    <EnvErrorBoundary>
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="immersive-env-fallback pointer-events-none fixed inset-0 z-0"
          />
        }
      >
        <ImmersiveEnvironmentLazy {...props} />
      </Suspense>
    </EnvErrorBoundary>
  );
};

export default LazyImmersiveEnvironment;
