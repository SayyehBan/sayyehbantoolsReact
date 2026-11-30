import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

export interface AuthGuardProps {
  children: React.ReactNode;
  authEnabled: boolean;
  isAuthenticated: boolean;
  loginPath?: string;
}

export const AuthGuard: React.FC<AuthGuardProps> = ({
  children,
  authEnabled,
  isAuthenticated,
  loginPath = '/login',
}) => {
  const location = useLocation();

  if (authEnabled && !isAuthenticated) {
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default AuthGuard;
