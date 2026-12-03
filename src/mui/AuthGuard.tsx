import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

export interface AuthGuardProps {
  children: React.ReactNode;
  authEnabled: boolean;
  isAuthenticated: boolean;
  loginPath?: string;
  /** Optional list of allowed roles (e.g. ['Admin', 'SuperAdmin']). */
  requiredRoles?: readonly string[];
  /** Current user's role when checking `requiredRoles`. */
  userRole?: string | null;
  /** Optional fallback element rendered when authenticated but missing required role. */
  forbiddenFallback?: React.ReactNode;
}

export const AuthGuard: React.FC<AuthGuardProps> = ({
  children,
  authEnabled,
  isAuthenticated,
  loginPath = '/login',
  requiredRoles,
  userRole,
  forbiddenFallback = null,
}) => {
  const location = useLocation();

  if (authEnabled && !isAuthenticated) {
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (
    authEnabled &&
    requiredRoles &&
    requiredRoles.length > 0 &&
    (!userRole ||
      !requiredRoles.some(
        (r) => r.toLowerCase() === String(userRole).toLowerCase()
      ))
  ) {
    return <>{forbiddenFallback}</>;
  }

  return <>{children}</>;
};

export default AuthGuard;
