import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';

// npm package build: ESM, CommonJS, one bundled .d.ts and dist/style.css.
export default defineConfig({
    plugins: [
        react(),
        dts({
            tsconfigPath: './tsconfig.json',
            include: ['src'],
            exclude: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'src/main.tsx'],
            rollupTypes: true,
        }),
    ],
    publicDir: false,
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        cssCodeSplit: false,
        sourcemap: true,
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            formats: ['es', 'cjs'],
            fileName: (format) => (format === 'es' ? 'scale-slayer.js' : 'scale-slayer.cjs'),
        },
        rollupOptions: {
            external: ['react', 'react-dom', 'react/jsx-runtime', 'zustand', 'zustand/vanilla'],
            output: {
                exports: 'named',
                assetFileNames: (asset) => (asset.name?.endsWith('.css') ? 'style.css' : '[name][extname]'),
            },
        },
    },
});
