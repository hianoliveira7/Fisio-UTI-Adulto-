import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || ''),
    },
    optimizeDeps: {
      include: ['pdfjs-dist'],
    },
    server: {
      port: 3000
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      target: 'esnext'
    }
  };
});
