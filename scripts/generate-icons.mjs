import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

// Regenerates the four tinted copies of every source icon from the single
// currentColor master. Keep these values in sync with theme-candy.css.
const TONES = {
  ink: { color: '#141D2B', weight: '1.6' },
  muted: { color: '#526075', weight: '1.6' },
  // The active tab keeps the old heavier stroke so "selected" still reads
  // without relying on colour alone.
  felt: { color: '#182B49', weight: '2' },
  ivory: { color: '#FFFFFF', weight: '1.6' },
};
const SCALE = 3;
const iconDirectory = resolve(import.meta.dirname, '../uniapp/static/icons');

const sources = (await readdir(iconDirectory))
  .filter(name => name.endsWith('.svg') && !/-(ink|muted|felt|ivory)\.svg$/.test(name))
  .sort();
if (!sources.length) throw new Error('No source icons found.');

let written = 0;
for (const source of sources) {
  const name = source.replace(/\.svg$/, '');
  const markup = await readFile(resolve(iconDirectory, source), 'utf8');
  const box = markup.match(/<svg\b[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/);
  if (!box) throw new Error(`Missing width/height on ${source}.`);
  const [width, height] = box.slice(1).map(Number);

  for (const [tone, { color, weight }] of Object.entries(TONES)) {
    // The masters draw solid dots with fill="currentColor"; rasterising that
    // literal keyword produced black dots in every tone, so replace both
    // stroke and fill before rendering.
    const tinted = markup
      .replaceAll('currentColor', color)
      .replace(/stroke-width="[\d.]+"/g, `stroke-width="${weight}"`)
      .replace(/\n?$/, '\n');
    const rendered = new Resvg(tinted, {
      fitTo: { mode: 'zoom', value: SCALE },
      font: { loadSystemFonts: false },
    }).render();
    if (rendered.width !== Math.round(width * SCALE) || rendered.height !== Math.round(height * SCALE)) {
      throw new Error(`Unexpected raster size for ${name}-${tone}.`);
    }
    await writeFile(resolve(iconDirectory, `${name}-${tone}.svg`), tinted);
    await writeFile(resolve(iconDirectory, `${name}-${tone}.png`), rendered.asPng());
    written += 2;
  }
}

console.log(`Regenerated ${sources.length} icon masters into ${written} tinted files.`);
