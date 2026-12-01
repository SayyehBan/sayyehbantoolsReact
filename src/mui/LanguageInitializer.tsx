import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { packageDiagnosticsBridge } from '../diagnostics/originClassifier';

export interface LanguageInitializerProps {
  languageCodes: string[];
  isLoading?: boolean;
  isError?: boolean;
  onUpdateSupportedLanguages?: (codes: string[]) => void;
  fallbackLanguage?: string;
}

export const LanguageInitializer: React.FC<LanguageInitializerProps> = ({
  languageCodes,
  isLoading = false,
  isError = false,
  onUpdateSupportedLanguages,
  fallbackLanguage = 'fa',
}) => {
  const hasUpdatedRef = useRef(false);
  const { i18n } = useTranslation();

  useEffect(() => {
    if (isLoading || isError || hasUpdatedRef.current) return;
    if (languageCodes.length > 0) {
      onUpdateSupportedLanguages?.(languageCodes);
      hasUpdatedRef.current = true;

      if (typeof window !== 'undefined') {
        const savedLang = window.localStorage.getItem('i18nextLng');
        if (savedLang && languageCodes.includes(savedLang) && i18n.language !== savedLang) {
          i18n.changeLanguage(savedLang).catch((err) => {
            packageDiagnosticsBridge.reportWarning(
              'LanguageInitializer',
              'LANGUAGE_SWITCH_WARNING',
              `تغییر زبان به ${savedLang} ناموفق بود و به زبان پیش‌فرض بازگشت.`,
              err
            );
            i18n.changeLanguage(fallbackLanguage);
          });
        }
      }
    }
  }, [isLoading, isError, languageCodes, i18n, onUpdateSupportedLanguages, fallbackLanguage]);

  return null;
};

export default LanguageInitializer;
