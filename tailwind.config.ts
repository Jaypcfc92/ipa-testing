import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'youtube-red': 'rgb(var(--youtube-red))',
        'youtube-dark': 'rgb(var(--youtube-dark))',
        'youtube-darker': 'rgb(var(--youtube-darker))',
        'youtube-gray': 'rgb(var(--youtube-gray))',
        'youtube-light-gray': 'rgb(var(--youtube-light-gray))',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
    },
  },
  plugins: [],
};
export default config;
