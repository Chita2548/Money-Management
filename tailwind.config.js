/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ตั้งชื่อสีตามธีมของเรา โดยให้ค่าเป็น CSS Variable
        'primary': 'var(--color-primary)',
        'primary-hover': 'var(--color-primary-hover)',
        'primary-light': 'var(--color-primary-light)',
        'secondary': 'var(--color-secondary)',
        'success': 'var(--color-success)',
        'error': 'var(--color-error)',
        'warning': 'var(--color-warning)',
        'background': 'var(--color-background)',
        'surface': 'var(--color-surface)',
        'text-primary': 'var(--color-text)',        // ใช้ text-primary แทน text เพื่อไม่ให้ซ้ำกับ tag <text> ของ SVG
        'text-secondary': 'var(--color-text-secondary)',
        'border-color': 'var(--color-border)',       // ใช้ border-color แทน border เพื่อไม่ให้ซ้ำกับ property `border`
      }
    },
  },
  plugins: [],
}