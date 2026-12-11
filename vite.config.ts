import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

const productionCspPlugin = (): Plugin => ({
  name: 'familycare-production-csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => {
      const csp = [
        "default-src 'none'",
        "script-src 'self' 'wasm-unsafe-eval'",
        "worker-src 'self' blob:",
        "style-src 'self'",
        'img-src \'self\' blob: data:',
        "font-src 'self'",
        "connect-src 'self' https://api.github.com",
        "manifest-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
      ].join('; ')

      return html.replace(
        '</head>',
        `    <meta http-equiv="Content-Security-Policy" content="${csp}">\n    <meta name="referrer" content="no-referrer">\n  </head>`,
      )
    },
  },
})

// https://vite.dev/config/
export default defineConfig({
  build: {
    manifest: true,
  },
  plugins: [
    react(),
    tailwindcss(),
    productionCspPlugin(),
    VitePWA({
      injectRegister: false,
      registerType: 'prompt',
      manifest: {
        name: 'FamilyCare',
        short_name: 'FamilyCare',
        start_url: './',
        display: 'standalone',
        background_color: '#f5f7f6',
        theme_color: '#174c4c',
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,wasm,mjs}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'test/**/*.test.ts'],
  },
})
