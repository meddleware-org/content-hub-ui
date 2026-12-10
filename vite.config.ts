// Reads the Dockerfile to take its Content-Security-Policy.
import { readFileSync } from 'node:fs'
// Vite's typed configuration helper, and `loadEnv` to read the brand name at config time.
import { defineConfig, loadEnv } from 'vite'
// The Vue single-file-component plugin.
import vue from '@vitejs/plugin-vue'
// The fleet's shared application settings.
import { meddlewareApp } from '@meddleware/frontend-config/vite'
// The page title from the brand name, so the tab, the header and the manifest agree.
import { brandTitle } from './scripts/brand-title.js'

/**
 * The Content-Security-Policy the production image sends (Dockerfile `ARG CSP`). `vite preview` sends the same one,
 * so the browser tests run under the real policy and a violation fails them. `upgrade-insecure-requests` is left
 * out only because the preview server speaks plain http on localhost.
 */
function imageCsp(): string | undefined {
  try {
    const m = /^ARG CSP="([^"]+)"/m.exec(readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8'))
    return m?.[1]?.replace(/;\s*upgrade-insecure-requests/, '')
  } catch {
    return undefined
  }
}
// The policy, or undefined where the Dockerfile cannot be read.
const csp = imageCsp()

// The admin API is same-origin in production (the ingress routes /api/ on the admin host to the admin
// process); in development it is proxied to a local `content-hub admin`. Dark is the console's default mode.
// The brand name (VITE_BRAND_NAME, a build argument) is also the web manifest's name and the page title.
export default defineConfig((env) => {
  // The brand name, read once: the manifest's name, and the page title below.
  const name = loadEnv(env.mode, process.cwd(), 'VITE_').VITE_BRAND_NAME || 'Content hub'
  return meddlewareApp({
    name,
    plugins: [vue(), brandTitle(name)],
    wallet: false,
    config: {
      server: {
        proxy: {
          '/api': { target: 'http://localhost:8080', changeOrigin: true },
        },
      },
      preview: { headers: csp ? { 'Content-Security-Policy': csp } : {} },
    },
  })(env)
})
