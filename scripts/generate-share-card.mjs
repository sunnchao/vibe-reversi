import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const WIDTH = 750;
const HEIGHT = 600;
const TRAY_X = 18;
const TRAY_Y = 18;
const TRAY_W = WIDTH - TRAY_X * 2; // 714
const TRAY_H = HEIGHT - TRAY_Y * 2; // 564
const BOARD_X = 39;
const BOARD_Y = 40;
const BOARD_W = WIDTH - BOARD_X * 2; // 672 = 8 * 84
const BOARD_H = HEIGHT - BOARD_Y * 2; // 520
const CELL = BOARD_W / 8; // 84

const STONE_DIAMETER = BOARD_W * 0.17; // 114.24
const STONE_R = STONE_DIAMETER / 2; // 57.12
const BLACK_CX = BOARD_X + BOARD_W * 0.30 + STONE_R;
const BLACK_CY = BOARD_Y + BOARD_H * 0.28 + STONE_R;
const WHITE_CX = BOARD_X + BOARD_W * 0.52 + STONE_R;
const WHITE_CY = BOARD_Y + BOARD_H * 0.50 + STONE_R;

function renderGridLines() {
  const lines = [];
  for (let x = BOARD_X; x < BOARD_X + BOARD_W; x += CELL) {
    lines.push(
      `<line x1="${x}" y1="${BOARD_Y}" x2="${x}" y2="${BOARD_Y + BOARD_H}" stroke="#182B49" stroke-opacity="0.18" stroke-width="1.5"/>`,
    );
  }
  for (let y = BOARD_Y; y < BOARD_Y + BOARD_H; y += CELL) {
    lines.push(
      `<line x1="${BOARD_X}" y1="${y}" x2="${BOARD_X + BOARD_W}" y2="${y}" stroke="#182B49" stroke-opacity="0.18" stroke-width="1.5"/>`,
    );
  }
  return lines.join('\n    ');
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="tray-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#EEF1F7"/>
    </linearGradient>
    <linearGradient id="white-stone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#F4F6FA"/>
    </linearGradient>
    <filter id="tray-shadow" x="-6%" y="-6%" width="112%" height="118%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#182B49" flood-opacity="0.14"/>
    </filter>
    <filter id="stone-shadow" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#131A26" flood-opacity="0.28"/>
    </filter>
    <clipPath id="board-clip">
      <rect x="${BOARD_X}" y="${BOARD_Y}" width="${BOARD_W}" height="${BOARD_H}" rx="28"/>
    </clipPath>
    <clipPath id="black-stone-clip">
      <circle cx="${BLACK_CX}" cy="${BLACK_CY}" r="${STONE_R}"/>
    </clipPath>
    <clipPath id="white-stone-clip">
      <circle cx="${WHITE_CX}" cy="${WHITE_CY}" r="${STONE_R - 1.5}"/>
    </clipPath>
  </defs>

  <!-- Snow Mist canvas background -->
  <rect x="0" y="0" width="${WIDTH}" height="${HEIGHT}" fill="#F3F4F7"/>

  <!-- Outer card tray (.table-photo) -->
  <rect x="${TRAY_X}" y="${TRAY_Y}" width="${TRAY_W}" height="${TRAY_H}" rx="40" fill="url(#tray-fill)" filter="url(#tray-shadow)"/>
  <rect x="${TRAY_X + 0.5}" y="${TRAY_Y + 0.5}" width="${TRAY_W - 1}" height="${TRAY_H - 1}" rx="39.5" fill="none" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="1"/>

  <!-- Mist-blue Reversi board (.table-scene) -->
  <rect x="${BOARD_X}" y="${BOARD_Y}" width="${BOARD_W}" height="${BOARD_H}" rx="28" fill="#CFD6E2"/>
  <g clip-path="url(#board-clip)">
    ${renderGridLines()}
  </g>

  <!-- Black stone (.table-scene::before) -->
  <g filter="url(#stone-shadow)">
    <circle cx="${BLACK_CX}" cy="${BLACK_CY}" r="${STONE_R}" fill="#131A26"/>
  </g>
  <g clip-path="url(#black-stone-clip)">
    <path d="M ${BLACK_CX - STONE_R} ${BLACK_CY - STONE_R} h ${STONE_DIAMETER} v ${STONE_DIAMETER} h -${STONE_DIAMETER} Z M ${BLACK_CX} ${BLACK_CY - 8 - STONE_R} a ${STONE_R} ${STONE_R} 0 1 0 0.01 0 Z" fill="#000000" fill-opacity="0.32" fill-rule="evenodd"/>
    <circle cx="${BLACK_CX}" cy="${BLACK_CY + 1.5}" r="${STONE_R - 0.75}" fill="none" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.5"/>
  </g>

  <!-- White stone (.table-scene::after) -->
  <g filter="url(#stone-shadow)">
    <circle cx="${WHITE_CX}" cy="${WHITE_CY}" r="${STONE_R - 1.5}" fill="url(#white-stone)"/>
  </g>
  <g clip-path="url(#white-stone-clip)">
    <path d="M ${WHITE_CX - STONE_R} ${WHITE_CY - STONE_R} h ${STONE_DIAMETER} v ${STONE_DIAMETER} h -${STONE_DIAMETER} Z M ${WHITE_CX} ${WHITE_CY - 8 - STONE_R} a ${STONE_R} ${STONE_R} 0 1 0 0.01 0 Z" fill="#000000" fill-opacity="0.22" fill-rule="evenodd"/>
  </g>
  <circle cx="${WHITE_CX}" cy="${WHITE_CY}" r="${STONE_R - 1.75}" fill="none" stroke="#4A5A76" stroke-opacity="0.85" stroke-width="3.5"/>
</svg>
`;

const png = new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
if (png.length >= 128 * 1024) {
  throw new Error(`Share image too large: ${png.length} bytes`);
}
const outputPath = resolve(import.meta.dirname, '../uniapp/static/reversi-share.png');
await writeFile(outputPath, png);
console.log(`Generated ${outputPath} (${WIDTH}x${HEIGHT}, ${png.length} bytes, interlace=${png[28]})`);
