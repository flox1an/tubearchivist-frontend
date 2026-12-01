import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react-swc';
import checker from 'vite-plugin-checker';

// Backend for the dev server; override with TA_BACKEND=http://host:port npm run dev
const backend = process.env.TA_BACKEND ?? 'http://localhost:8000';

// Django CSRF checks Origin/Referer against the backend host, so rewrite them.
const proxy: ProxyOptions = {
  target: backend,
  changeOrigin: true,
  configure: p =>
    p.on('proxyReq', req => {
      req.setHeader('origin', backend);
      req.setHeader('referer', `${backend}/`);
    }),
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), checker({ typescript: true })],
  base: '/',
  server: {
    host: true,
    port: 3000,
    watch: {
      usePolling: true,
    },
    proxy: { '/api': proxy, '/media': proxy, '/admin': proxy, '/static': proxy },
  },
  build: {
    sourcemap: true,
    outDir: 'dist',
    assetsDir: 'assets',
    manifest: true,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]',
      },
    },
  },
});
