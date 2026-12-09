// Gera os ícones placeholder da PWA: quadrado berinjela com "g" em lavanda-night.
// O logotipo definitivo ainda não existe (PRODUCT.md › Evidence on Hand).
import sharp from 'sharp';

const svg = (size, padding) => {
  const fontSize = Math.round((size - padding * 2) * 0.78);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <rect width="${size}" height="${size}" fill="#4A1D5E"/>
  <text x="50%" y="50%" dy="0.1em" text-anchor="middle" dominant-baseline="middle"
    font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="${fontSize}" fill="#C4B0F0">g</text>
</svg>`);
};

const alvos = [
  ['public/icons/icon-192.png', 192, 8],
  ['public/icons/icon-512.png', 512, 20],
  ['public/icons/icon-maskable-512.png', 512, 100],
];
for (const [arquivo, size, padding] of alvos) {
  await sharp(svg(size, padding)).png().toFile(arquivo);
  console.log('ok', arquivo);
}
