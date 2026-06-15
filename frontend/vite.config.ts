import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.resolve(rootDir, 'data');
const publicJsonFiles = ['concepts.json', 'causal-templates.json', 'example-questions.json', 'manifest.json'];

const isSafeDataRequest = (pathname: string) =>
  publicJsonFiles.includes(pathname) || pathname.startsWith('processed/');

const dataPublicPlugin = () => ({
  name: 'finance-agent-data-public',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      if (!request.url) {
        next();
        return;
      }

      const pathname = decodeURIComponent(request.url.split('?')[0]).replace(/^\/+/, '');
      if (!isSafeDataRequest(pathname)) {
        next();
        return;
      }

      const filePath = path.resolve(dataDir, pathname);
      if (!filePath.startsWith(dataDir) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        next();
        return;
      }

      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      fs.createReadStream(filePath).pipe(response);
    });
  },
  closeBundle() {
    const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'dist');
    fs.mkdirSync(outDir, { recursive: true });

    for (const fileName of publicJsonFiles) {
      const source = path.resolve(dataDir, fileName);
      if (fs.existsSync(source)) fs.copyFileSync(source, path.resolve(outDir, fileName));
    }

    const processedSource = path.resolve(dataDir, 'processed');
    if (fs.existsSync(processedSource)) {
      fs.cpSync(processedSource, path.resolve(outDir, 'processed'), { recursive: true });
    }
  },
});

export default defineConfig({
  plugins: [react(), dataPublicPlugin()],
  publicDir: false,
  cacheDir: '.vite-cache',
  server: {
    port: 5173,
  },
});
