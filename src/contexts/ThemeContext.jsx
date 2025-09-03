import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => localStorage.getItem('app-theme') || 'pink');

  useEffect(() => {
    localStorage.setItem('app-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => (prev === 'pink' ? 'minimal' : 'pink'));
  
  const themes = {
    pink: { name: 'Pink Theme', primary: '#ec4899', primaryHover: '#db2777', primaryLight: '#fce7f3', secondary: '#f97316', success: '#10b981', error: '#ef4444', warning: '#f59e0b', background: '#fef7ff', surface: '#ffffff', text: '#1f2937', textSecondary: '#6b7280', border: '#e5e7eb' },
    minimal: { name: 'Minimal Theme', primary: '#2563eb', primaryHover: '#1d4ed8', primaryLight: '#eff6ff', secondary: '#64748b', success: '#059669', error: '#dc2626', warning: '#d97706', background: '#f8fafc', surface: '#ffffff', text: '#0f172a', textSecondary: '#64748b', border: '#e2e8f0' }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, currentTheme: themes[theme] }}>
      {children}
    </ThemeContext.Provider>
  );
};