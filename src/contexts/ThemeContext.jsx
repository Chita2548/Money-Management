import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

// utils
const splitTheme = (t) => {
  const base = t?.includes('minimal') ? 'minimal' : 'pink';
  const mode = t?.includes('dark') ? 'dark' : 'light';
  return { base, mode };
};
const joinTheme = (base, mode) => (mode === 'dark' ? `${base}-dark` : base);

export const ThemeProvider = ({ children }) => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('app-theme') : null;
  const initialTheme = stored || 'pink';
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    localStorage.setItem('app-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const { base, mode } = splitTheme(theme);
  const isDark = mode === 'dark';

  const toggleTheme = () => {
    const nextBase = base === 'pink' ? 'minimal' : 'pink';
    setTheme(joinTheme(nextBase, mode));
  };
  const toggleMode = () => {
    const nextMode = isDark ? 'light' : 'dark';
    setTheme(joinTheme(base, nextMode));
  };

  // Theme palettes
  const themes = {
    // Light themes
    pink: {
      name: 'Pink Theme',
      primary: '#ec4899',
      primaryHover: '#db2777',
      primaryLight: '#fce7f3',
      secondary: '#f97316',
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      background: '#fef7ff',
      surface: '#ffffff',
      text: '#1f2937',
      textSecondary: '#6b7280',
      border: '#e5e7eb',
    },
    minimal: {
      name: 'Minimal Theme',
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryLight: '#eff6ff',
      secondary: '#64748b',
      success: '#059669',
      error: '#dc2626',
      warning: '#d97706',
      background: '#f8fafc',
      surface: '#ffffff',
      text: '#0f172a',
      textSecondary: '#64748b',
      border: '#e2e8f0',
    },
    // Dark themes
    'pink-dark': {
      name: 'Pink Theme (Dark)',
      primary: '#ec4899',
      primaryHover: '#db2777',
      primaryLight: '#3b1a2a', // subtle pink tint for focus/bg
      secondary: '#f97316',
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      background: '#0b1220',
      surface: '#111827',
      text: '#e5e7eb',
      textSecondary: '#9ca3af',
      border: '#334155',
    },
    'minimal-dark': {
      name: 'Minimal Theme (Dark)',
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryLight: '#1e293b', // subtle blueish tint
      secondary: '#94a3b8',
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      background: '#0b1220',
      surface: '#111827',
      text: '#e5e7eb',
      textSecondary: '#9ca3af',
      border: '#334155',
    },
  };

  const currentTheme = themes[theme] || themes.pink;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        base,
        mode,
        isDark,
        toggleTheme,
        toggleMode,
        currentTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};