import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const THEME_KEY = 'aura_theme';
const ThemeContext = createContext(null);

function getInitialTheme() {
  const activeTheme = document.documentElement.dataset.theme;
  return activeTheme === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const syncWithSystem = event => {
      if (!localStorage.getItem(THEME_KEY)) setTheme(event.matches ? 'dark' : 'light');
    };
    const syncStoredTheme = event => {
      if (event.key !== THEME_KEY && event.key !== null) return;
      if (event.newValue === 'dark' || event.newValue === 'light') {
        setTheme(event.newValue);
      } else {
        setTheme(mediaQuery.matches ? 'dark' : 'light');
      }
    };

    mediaQuery.addEventListener('change', syncWithSystem);
    window.addEventListener('storage', syncStoredTheme);
    return () => {
      mediaQuery.removeEventListener('change', syncWithSystem);
      window.removeEventListener('storage', syncStoredTheme);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, nextTheme);
    setTheme(nextTheme);
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider.');
  return context;
}
