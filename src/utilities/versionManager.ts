import { packageDiagnosticsBridge } from '../diagnostics/originClassifier';

export interface VersionManagerConfig {
  appVersion: string;
  versionStorageKey: string;
  cachePrefix: string;
  onVersionUpgrade?: (previousVersion: string | null, currentVersion: string) => void;
}

export function createVersionManager(config: VersionManagerConfig) {
  const { appVersion, versionStorageKey, cachePrefix, onVersionUpgrade } = config;

  function syncLocalVersionCache() {
    if (typeof window === 'undefined') {
      return { updated: false, previousVersion: null, currentVersion: appVersion };
    }
    const savedVersion = window.localStorage.getItem(versionStorageKey);
    if (savedVersion === appVersion) {
      return { updated: false, previousVersion: savedVersion, currentVersion: appVersion };
    }

    onVersionUpgrade?.(savedVersion, appVersion);

    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(cachePrefix)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
    window.localStorage.setItem(versionStorageKey, appVersion);
    return { updated: true, previousVersion: savedVersion, currentVersion: appVersion };
  }

  function getVersionedCache<T = unknown>(key: string, fallback: T | null = null): T | null {
    if (typeof window === 'undefined') return fallback;
    try {
      const fullKey = `${cachePrefix}${appVersion}_${key}`;
      const raw = window.localStorage.getItem(fullKey);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  function setVersionedCache(key: string, value: unknown): void {
    if (typeof window === 'undefined') return;
    try {
      const fullKey = `${cachePrefix}${appVersion}_${key}`;
      window.localStorage.setItem(fullKey, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  async function clearAllAppCachesAndReload(): Promise<void> {
    if (typeof window === 'undefined') return;
    if ('caches' in window) {
      const names = await window.caches.keys();
      await Promise.all(names.map((name) => window.caches.delete(name)));
    }
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(cachePrefix)) {
        window.localStorage.removeItem(key);
      }
    }
    window.location.reload();
  }

  async function registerVersionedServiceWorker(isDev = false): Promise<void> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || isDev) return;
    try {
      await navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(appVersion)}`);
    } catch {
      // ignore SW registration failure
    }
  }

  async function checkRemoteVersionUpdate(manifestUrl = '/version.json') {
    try {
      const res = await fetch(`${manifestUrl}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return { hasUpdate: false, remoteVersion: appVersion, builtAt: null as string | null };
      const data = await res.json();
      const remoteVersion = data?.version || appVersion;
      return {
        hasUpdate: remoteVersion !== appVersion,
        remoteVersion,
        builtAt: (data?.builtAt as string | null) || null,
      };
    } catch (err) {
      packageDiagnosticsBridge.reportWarning(
        'versionManager.checkRemoteVersionUpdate',
        'VERSION_CHECK_WARNING',
        `بررسی نسخه ریموت از مسیر ${manifestUrl} ناموفق بود.`,
        err
      );
      return { hasUpdate: false, remoteVersion: appVersion, builtAt: null as string | null };
    }
  }

  return {
    syncLocalVersionCache,
    getVersionedCache,
    setVersionedCache,
    clearAllAppCachesAndReload,
    registerVersionedServiceWorker,
    checkRemoteVersionUpdate,
  };
}
