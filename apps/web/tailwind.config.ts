import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    '../../packages/core/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        surface: '#f7f4ec',
        ink: '#1f2937',
        accent: '#c26d38',
      },
    },
  },
  plugins: [],
};

export default config;
