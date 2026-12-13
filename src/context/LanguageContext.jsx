import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { TRANSLATIONS, getTranslation, formatEggBreakdownI18n, formatUnitNameI18n } from '../constants/translations';

const LanguageContext = createContext(null);

const STORAGE_KEY = 'eggledger_language_preference';

export const LanguageProvider = ({ children }) => {
  // Default to Urdu since user specifically requested "add urdu to for easy", or saved preference
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ur') return saved;
      return 'ur'; // Default to Urdu for easy use
    } catch {
      return 'ur';
    }
  });

  const setLanguage = useCallback((lang) => {
    const valid = lang === 'en' ? 'en' : 'ur';
    setLanguageState(valid);
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch (e) {
      console.warn('Could not save language to localStorage', e);
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'ur' ? 'en' : 'ur');
  }, [language, setLanguage]);

  useEffect(() => {
    // Update html attributes and body class
    document.documentElement.lang = language;
    if (language === 'ur') {
      document.body.classList.add('lang-urdu');
      document.body.classList.remove('lang-en');
      document.documentElement.setAttribute('dir', 'rtl');
    } else {
      document.body.classList.add('lang-en');
      document.body.classList.remove('lang-urdu');
      document.documentElement.setAttribute('dir', 'ltr');
    }
  }, [language]);

  const t = useCallback(
    (key, fallback = '') => getTranslation(language, key, fallback),
    [language]
  );

  const isUrdu = language === 'ur';

  const formatBreakdown = useCallback(
    (totalEggs, eggsPerTray = 30, traysPerCrate = 12) => {
      return formatEggBreakdownI18n(totalEggs, eggsPerTray, traysPerCrate, language);
    },
    [language]
  );

  const formatUnit = useCallback(
    (unitType) => {
      return formatUnitNameI18n(unitType, language);
    },
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        isUrdu,
        setLanguage,
        toggleLanguage,
        t,
        formatBreakdown,
        formatUnit,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
