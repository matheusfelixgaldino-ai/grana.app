import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'grana.app',
    short_name: 'grana',
    description: 'Quanto você pode gastar hoje, e quantos dias de fôlego isso compra.',
    lang: 'pt-BR',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F3FB',
    theme_color: '#5B2BE0',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
