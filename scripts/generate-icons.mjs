import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const ROOT = process.cwd();
const ICONS_DIR = path.join(ROOT, 'public', 'icons');
const BLACK_SVG_PATH = path.join(ICONS_DIR, 'a3-icon.svg');

const svgSource = fs.readFileSync(BLACK_SVG_PATH, 'utf8');

function renderPng(svg, size, outPath) {
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: size,
    },
  });
  const rendered = resvg.render();
  const pngBuffer = rendered.asPng();
  fs.writeFileSync(outPath, pngBuffer);
  console.log(`Generated ${path.relative(ROOT, outPath)} (${rendered.width}x${rendered.height})`);
}

// Standard icons at 512, 192, 180 (apple-touch-icon), and 32 px
renderPng(svgSource, 512, path.join(ICONS_DIR, 'icon-512.png'));
renderPng(svgSource, 192, path.join(ICONS_DIR, 'icon-192.png'));
renderPng(svgSource, 180, path.join(ICONS_DIR, 'apple-touch-icon.png'));
renderPng(svgSource, 32, path.join(ICONS_DIR, 'icon-32.png'));

// Maskable icon: full-bleed #000000 square background with the exact SVG artwork inside the central 80%
const innerContentMatch = svgSource.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
if (!innerContentMatch) {
  throw new Error('Could not parse inner content of a3-icon.svg');
}
// Strip C2PA metadata inside the nested wrapper to avoid XML namespace issues while keeping exact paths & defs
const innerSvg = innerContentMatch[1].replace(/<metadata>[\s\S]*?<\/metadata>/gi, '');
const maskableSvg = `<svg width="1024" height="1024" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="#000000"/><g transform="translate(10 10) scale(0.8)">${innerSvg}</g></svg>`;

renderPng(maskableSvg, 512, path.join(ICONS_DIR, 'icon-512-maskable.png'));
