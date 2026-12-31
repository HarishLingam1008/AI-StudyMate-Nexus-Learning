import React, { Suspense } from 'react';
import type { CinematicStageProps } from './CinematicStage';

const CinematicStageLazy = React.lazy(() => import('./CinematicStage'));

interface ErrorBoundaryState {
  hasError: boolean;
}

class StageErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Gracefully degrade to static fallback if WebGL or chunk loading fails
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export const LazyCinematicStage: React.FC<CinematicStageProps> = (props) => {
  const { fallback = null } = props;
  return (
    <StageErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <CinematicStageLazy {...props} />
      </Suspense>
    </StageErrorBoundary>
  );
};

export type { CinematicSceneType, CinematicStageProps } from './CinematicStage';
export type { Companion3DMood } from './companionModel';
export type { StudioAccentTone } from './webglUtils';
export default LazyCinematicStage;
