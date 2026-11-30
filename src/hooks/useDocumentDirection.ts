import { useEffect } from 'react';
import { getLanguageDirection } from '../languages/supportedLanguages';

export function useDocumentDirection(languageCode: string, explicitDirection?: 'rtl' | 'ltr') {
  const direction = explicitDirection ?? getLanguageDirection(languageCode);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dir = direction;
    document.documentElement.lang = languageCode;
    if (document.body) document.body.dir = direction;
    try {
      window.localStorage.setItem('direction', direction);
    } catch {
      // ignore
    }
  }, [direction, languageCode]);

  return direction;
}
