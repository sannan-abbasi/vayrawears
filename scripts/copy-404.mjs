
import { copyFileSync, existsSync } from 'node:fs';

if (!existsSync('dist/index.html')) {
  throw new Error('Build failed: dist/index.html not found');
}

copyFileSync('dist/index.html', 'dist/404.html');

console.log('GitHub Pages 404 fallback created successfully.');
