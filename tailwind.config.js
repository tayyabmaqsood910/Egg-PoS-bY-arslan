/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#D9822B',
          50: '#FDF8F2',
          100: '#F9EDE0',
          200: '#F3D6BC',
          300: '#EABF98',
          400: '#E2A162',
          500: '#D9822B',
          600: '#C26C1E',
          700: '#9E5417',
          800: '#7B4112',
          900: '#582E0D',
        },
        secondary: {
          DEFAULT: '#3E5C50',
          50: '#F2F6F4',
          100: '#DFEAE5',
          200: '#C0D5CB',
          300: '#97B9AA',
          400: '#6C9986',
          500: '#3E5C50',
          600: '#344E43',
          700: '#2A3F36',
          800: '#20302A',
          900: '#17221E',
        },
        background: '#FAF6F0',
        surface: '#FFFFFF',
        border: '#E8DFD3',
        eggtext: {
          DEFAULT: '#2B2420',
          muted: '#6E645D',
          light: '#9E948C',
        },
        danger: {
          DEFAULT: '#B3462C',
          50: '#FDF3F1',
          100: '#F9E2DD',
          500: '#B3462C',
          600: '#9B3923',
          700: '#7E2C1A',
        },
        success: {
          DEFAULT: '#5C8A5C',
          50: '#F2F7F2',
          100: '#DFECDF',
          500: '#5C8A5C',
          600: '#4D754D',
          700: '#3E5E3E',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        'xl': '0.875rem',
        '2xl': '1.25rem',
      },
      boxShadow: {
        'soft': '0 2px 10px rgba(43, 36, 32, 0.05)',
        'soft-md': '0 4px 16px rgba(43, 36, 32, 0.07)',
        'soft-lg': '0 10px 25px rgba(43, 36, 32, 0.1)',
      }
    },
  },
  plugins: [],
}
