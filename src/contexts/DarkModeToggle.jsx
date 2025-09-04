import React from 'react';
import { useTheme } from './ThemeContext';

export default function DarkModeToggle() {
  const { isDark, toggleMode } = useTheme();

  return (
    <div className="mode-toggle">
      <button
        className="mode-toggle-btn"
        onClick={toggleMode}
        aria-pressed={isDark}
        title={isDark ? 'Dark mode on' : 'Dark mode off'}
      >
        <span className="mode-icon" aria-hidden>🌓</span>
      </button>
      <div className="mode-tooltip">{isDark ? 'Dark mode on' : 'Dark mode off'}</div>
    </div>
  );
}