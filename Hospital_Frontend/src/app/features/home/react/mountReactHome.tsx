import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { IsdbCareHomePage } from './IsdbCareHomePage';
import { HomeBridgeProps } from './types';

export interface ReactHomeInstance {
  render: (props: HomeBridgeProps) => void;
  unmount: () => void;
}

export function createReactHomeRoot(container: HTMLElement): ReactHomeInstance {
  const root: Root = createRoot(container);
  return {
    render(props: HomeBridgeProps) {
      root.render(
        <React.StrictMode>
          <IsdbCareHomePage {...props} />
        </React.StrictMode>,
      );
    },
    unmount() {
      root.unmount();
    },
  };
}
