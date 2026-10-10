import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Standalone site (scale-slayer.vercel.app). The npm package is built by vite.lib.config.ts.
export default defineConfig({
    plugins: [react()],
    base: '/',
    build: {
        outDir: 'dist-site',
        emptyOutDir: true,
    },
});
