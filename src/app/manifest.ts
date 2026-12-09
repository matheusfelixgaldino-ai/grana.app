import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'grana.app',
    short_name: 'grana',
    description: 'Quanto você pode gastar hoje, e quantos dias de fôlego isso compra.',
    lang: 'pt-BR',
    start_url: '/',
    display: 'standalone',
    background_color: '#F7F3FA',
    theme_color: '#4A1D5E',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
