import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

const root = process.cwd();
const common = { configFile: false, root, logLevel: 'info' };

// 1) Páginas (popup + options) e cópia de public/ (manifest + ícones).
await build({
  ...common,
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        popup: resolve(root, 'popup.html'),
        options: resolve(root, 'options.html'),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        // Chrome reserva nomes iniciados por "_": evita chunks como _commonjsHelpers.
        chunkFileNames: 'assets/chunk-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});

// 2) Background (service worker) e content script: bundles IIFE autocontidos.
for (const [name, entry] of [
  ['background', 'src/background/index.ts'],
  ['content', 'src/content/index.ts'],
]) {
  await build({
    ...common,
    publicDir: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      copyPublicDir: false,
      target: 'es2022',
      lib: {
        entry: resolve(root, entry),
        name: `Educly_${name}`,
        formats: ['iife'],
        fileName: () => `${name}.js`,
      },
    },
  });
}

const expected = ['manifest.json', 'background.js', 'content.js', 'popup.html', 'options.html'];
const missing = expected.filter((f) => !existsSync(resolve(root, 'dist', f)));
if (missing.length) {
  console.error('Arquivos ausentes em dist/:', missing.join(', '));
  process.exit(1);
}
console.log('\n✔ Extensão pronta em dist/ — carregue em chrome://extensions (Carregar sem compactação).');
