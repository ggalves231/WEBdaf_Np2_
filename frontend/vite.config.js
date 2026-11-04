import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA (funcionalidade opcional 2026.2): permite instalar a calculadora
    // e usar o formulário e o comparativo sem internet.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone-192.png', 'icone-512.png'],
      manifest: {
        name: 'Calculadora Tributária NAF',
        short_name: 'Calculadora NAF',
        description: 'Comparativo de tributação entre Pessoa Física e Pessoa Jurídica — NAF Unichristus.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#EFEFEF',
        theme_color: '#132436',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Guarda os arquivos da aplicação (inclusive a biblioteca de PDF) para uso offline.
        globPatterns: ['**/*.{js,css,html,png,svg}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
      },
    }),
  ],
})
