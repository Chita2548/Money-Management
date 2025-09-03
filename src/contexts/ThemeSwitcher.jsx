import React from 'react';
import { useTheme } from './ThemeContext';

const ThemeSwitcher = () => {
  const { theme, toggleTheme, currentTheme } = useTheme();
  return (
    <div className="theme-switcher">
      <button onClick={toggleTheme} className="theme-toggle-btn" title={`เปลี่ยนเป็น ${theme === 'pink' ? 'Minimal Theme' : 'Pink Theme'}`}>
        <div className="toggle-container"><div className={`toggle-slider ${theme}`}><span className="toggle-icon">{theme === 'pink' ? '🌸' : '✨'}</span></div></div>
        <span className="theme-label">{currentTheme.name}</span>
      </button>
    </div>
  );
};
export default ThemeSwitcher;