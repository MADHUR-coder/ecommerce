import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
    root,
    plugins: [react()],
    publicDir: false,
    server: {
        proxy: {
            '/api': `http://localhost:${process.env.PORT || 5000}`
        }
    },
    build: {
        outDir: resolve(root, 'dist'),
        rollupOptions: {
            input: resolve(root, 'index.html')
        }
    }
});
