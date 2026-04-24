'use client'

import { ReactNode } from 'react';

interface SafeAreaProps {
  children: ReactNode;
  className?: string;
}

/**
 * SafeArea — Phase 4 Migration
 *
 * Previously read safe-area insets from the mini-app runtime.
 * Now that we're a standard web app, there are no runtime-provided insets.
 *
 * This component is now a simple passthrough wrapper.
 * If safe area insets are needed in a PWA context in the future, use:
 * CSS env(safe-area-inset-top) / env(safe-area-inset-bottom) instead.
 */
export function SafeArea({ children, className }: SafeAreaProps) {
  return (
    <div
      className={className}
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {children}
    </div>
  );
}
