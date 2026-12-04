import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const root = process.cwd();
const assets = path.join(root, 'public', 'assets');
const build = path.join(root, 'build');
await mkdir(build, { recursive: true });

const svg = await readFile(path.join(assets, 'nyxa-mark.svg'));
const pngBuffers = [];
for (const size of [16, 32, 64, 256]) {
  const png = await sharp(svg).resize(size, size).png().toBuffer();
  pngBuffers.push(png);
  await writeFile(path.join(assets, `nyxa-mark-${size}.png`), png);
}
await writeFile(path.join(assets, 'nyxa-mark.png'), pngBuffers.at(-1));
await writeFile(path.join(assets, 'nyxa-mark-tray.png'), pngBuffers[1]);
await writeFile(path.join(build, 'icon.ico'), await pngToIco(pngBuffers));

const art = await readFile(path.join(assets, 'nyxa-banner-art.png'));
const mark = await readFile(path.join(assets, 'nyxa-mark.svg'));
const artUri = `data:image/png;base64,${art.toString('base64')}`;
const markUri = `data:image/svg+xml;base64,${mark.toString('base64')}`;
const bannerSvg = `<svg width="2560" height="1440" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0A0A0B" stop-opacity=".9"/>
      <stop offset=".52" stop-color="#0A0A0B" stop-opacity=".16"/>
      <stop offset="1" stop-color="#0A0A0B" stop-opacity=".34"/>
    </linearGradient>
  </defs>
  <rect width="2560" height="1440" fill="#0A0A0B"/>
  <image href="${artUri}" width="2560" height="1440" preserveAspectRatio="xMidYMid slice"/>
  <rect width="2560" height="1440" fill="url(#fade)"/>
  <g transform="translate(170 590)">
    <rect width="150" height="150" rx="34" fill="#0A0A0B" fill-opacity=".76" stroke="#F5F5F5" stroke-opacity=".22"/>
    <image href="${markUri}" width="150" height="150"/>
  </g>
  <text x="365" y="700" fill="#F5F5F5" font-family="Arial, sans-serif" font-size="138" font-weight="700" letter-spacing="-8">Nyxa</text>
  <text x="370" y="774" fill="#A1A1AA" font-family="Arial, sans-serif" font-size="38" letter-spacing="1">Launch cleaner. Run smoother.</text>
</svg>`;
await writeFile(path.join(assets, 'nyxa-github-banner.svg'), bannerSvg);
await sharp(Buffer.from(bannerSvg)).resize(2560, 1440).png().toFile(path.join(assets, 'nyxa-github-banner.png'));
console.log('Brand assets rendered.');
