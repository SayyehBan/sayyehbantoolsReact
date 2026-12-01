import React, { createContext, useContext, useEffect, useMemo } from 'react';
import {
  getSayehBanDiagnostics,
  initSayehBanDiagnostics,
  SayehBanDiagnosticsClient,
  shutdownSayehBanDiagnostics,
} from './diagnosticsClient';
import { DiagnosticsClientOptions } from './types';

const DiagnosticsContext = createContext<SayehBanDiagnosticsClient | null>(null);

export interface DiagnosticsProviderProps {
  options: DiagnosticsClientOptions;
  children: React.ReactNode;
}

export const DiagnosticsProvider: React.FC<DiagnosticsProviderProps> = ({
  options,
  children,
}) => {
  const client = useMemo(() => {
    return initSayehBanDiagnostics(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    options.enabled,
    options.serviceName,
    options.applicationName,
    options.errorCodePrefix,
    options.appVersion,
    options.useSignalR,
  ]);

  useEffect(() => {
    return () => {
      shutdownSayehBanDiagnostics();
    };
  }, [client]);

  return (
    <DiagnosticsContext.Provider value={client}>
      {children}
    </DiagnosticsContext.Provider>
  );
};

export function useDiagnostics(): SayehBanDiagnosticsClient | null {
  const ctx = useContext(DiagnosticsContext);
  return ctx ?? getSayehBanDiagnostics();
}

export interface DiagnosticsErrorBoundaryProps {
  children: React.ReactNode;
  moduleName?: string;
  fallback?: React.ReactNode | ((error: Error, reset: () => void) => React.ReactNode);
  onError?: (error: Error, info: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class DiagnosticsErrorBoundary extends React.Component<
  DiagnosticsErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: DiagnosticsErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const client = getSayehBanDiagnostics();
    client?.captureException(error, {
      moduleName: this.props.moduleName || 'React.ErrorBoundary',
      isFatal: true,
      extra: {
        componentStack: info?.componentStack,
      },
    });
    this.props.onError?.(error, info);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): React.ReactNode {
    if (this.state.hasError && this.state.error) {
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback(this.state.error, this.handleReset);
      }
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div
          style={{
            padding: '24px',
            margin: '16px',
            borderRadius: '12px',
            border: '1px solid #ef4444',
            backgroundColor: '#fef2f2',
            color: '#991b1b',
            fontFamily: 'sans-serif',
          }}
        >
          <h3 style={{ marginTop: 0 }}>خطای غیرمنتظره در رابط کاربری</h3>
          <p>{this.state.error.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#dc2626',
              color: '#fff',
              cursor: 'pointer',
            }}
          >
            تلاش مجدد
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
