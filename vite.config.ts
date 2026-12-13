import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from "vite-tsconfig-paths";
import { writeFileSync, readFileSync } from 'fs';
import { resolve } from 'path';

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'));

function versionJsonPlugin(): Plugin {
  return {
    name: 'version-json',
    apply: 'build',
    closeBundle() {
      const versionInfo = {
        version: pkg.version,
        buildTime: new Date().toISOString(),
      };
      writeFileSync(
        resolve(__dirname, 'dist', 'version.json'),
        JSON.stringify(versionInfo, null, 2)
      );
    },
  };
}

export default defineConfig(({ command }) => ({
  // 以相对路径打包，构建产物可以直接丢进任意子目录（GitHub Pages /chem/ 或本地预览）
  base: './',
  define: {
    '__APP_VERSION__': JSON.stringify(pkg.version),
  },
  build: {
    sourcemap: false,
  },
  plugins: [
    react(
      command === 'serve'
        ? { babel: { plugins: ['react-dev-locator'] } }
        : undefined
    ),
    tsconfigPaths(),
    versionJsonPlugin(),
  ],
}))
