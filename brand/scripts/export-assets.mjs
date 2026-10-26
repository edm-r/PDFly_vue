import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

// The SVG masters are actual Figma vector exports, including outlined wordmarks.
// This script rasterizes or copies them without reconstructing the design.
const brand = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = resolve(brand, '../public');
const syncPublic = existsSync(publicDir);
await Promise.all([
  mkdir(resolve(brand, 'png'), { recursive: true }),
  mkdir(resolve(brand, 'web'), { recursive: true }),
  ...(syncPublic ? [mkdir(resolve(publicDir, 'brand'), { recursive: true })] : []),
]);

async function copySvg(source, destination) {
  const svg = await readFile(source, 'utf8');
  await writeFile(destination, `${svg.trimEnd()}\n`);
}

async function render(source, width) {
  const svg = await readFile(resolve(brand, 'svg', source));
  const renderer = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false },
  });
  return renderer.render().asPng();
}

const variants = ['pdfly-logo', 'pdfly-logo-reverse', 'pdfly-logo-black', 'pdfly-logo-white',
  'pdfly-mark', 'pdfly-mark-reverse', 'pdfly-mark-black', 'pdfly-mark-white',
  'pdfly-stacked', 'pdfly-stacked-reverse', 'pdfly-stacked-black', 'pdfly-stacked-white'];
for (const name of variants) {
  const width = name.startsWith('pdfly-logo') ? 2190
    : name.startsWith('pdfly-stacked') ? 702 : 1024;
  await writeFile(resolve(brand, 'png', `${name}.png`), await render(`${name}.svg`, width));
  if (syncPublic) await copySvg(resolve(brand, 'svg', `${name}.svg`), resolve(publicDir, 'brand', `${name}.svg`));
}

for (const [source, output, width] of [
  ['app-icon.svg', 'apple-touch-icon.png', 180],
  ['app-icon.svg', 'icon-192.png', 192],
  ['app-icon.svg', 'icon-512.png', 512],
  ['social-preview.svg', 'social-preview.png', 1200],
  ['favicon.svg', 'favicon-16.png', 16],
  ['favicon.svg', 'favicon-32.png', 32],
  ['favicon.svg', 'favicon-48.png', 48],
]) {
  await writeFile(resolve(brand, 'web', output), await render(source, width));
  if (syncPublic && !output.startsWith('favicon-')) {
    await copyFile(resolve(brand, 'web', output), resolve(publicDir, output));
  }
}

// ICO container with independently rendered PNG frames (16, 32 and 48 px).
// No resizing between favicon sizes, preserving each exact vector rasterization.
const sizes = [16, 32, 48];
const frames = await Promise.all(sizes.map(size => readFile(resolve(brand, 'web', `favicon-${size}.png`))));
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
for (let i = 0; i < sizes.length; i++) {
  const entry = 6 + i * 16;
  header[entry] = sizes[i];
  header[entry + 1] = sizes[i];
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(frames[i].length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += frames[i].length;
}
await writeFile(resolve(brand, 'web', 'favicon.ico'), Buffer.concat([header, ...frames]));
for (const output of ['favicon.ico']) {
  if (syncPublic) await copyFile(resolve(brand, 'web', output), resolve(publicDir, output));
}
await copySvg(resolve(brand, 'svg', 'favicon.svg'), resolve(brand, 'web', 'favicon.svg'));
if (syncPublic) await copySvg(resolve(brand, 'svg', 'favicon.svg'), resolve(publicDir, 'favicon.svg'));
console.log(`Exported ${variants.length} SVG/PNG logo variants, app icons, favicons and social preview.`);
