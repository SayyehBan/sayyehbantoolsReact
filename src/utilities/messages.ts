import { toast, ToastOptions, ToastPosition } from 'react-toastify';

function getDirectionPosition(): ToastPosition {
  if (typeof window === 'undefined') return 'top-right';
  const dir = window.localStorage.getItem('direction') || document.documentElement.dir;
  return dir === 'rtl' ? 'top-right' : 'top-left';
}

export function successMessage(message: string, options?: ToastOptions) {
  return toast.success(message, {
    position: getDirectionPosition(),
    closeOnClick: true,
    autoClose: 3000,
    ...options,
  });
}

export function warningMessage(message: string, options?: ToastOptions) {
  return toast.warning(message, {
    position: getDirectionPosition(),
    closeOnClick: true,
    autoClose: 4000,
    ...options,
  });
}

export function errorMessage(message: string, options?: ToastOptions) {
  return toast.error(message, {
    position: getDirectionPosition(),
    closeOnClick: true,
    autoClose: 5000,
    ...options,
  });
}

export function infoMessage(message: string, options?: ToastOptions) {
  return toast.info(message, {
    position: getDirectionPosition(),
    closeOnClick: true,
    autoClose: 3500,
    ...options,
  });
}
