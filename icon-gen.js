// Generates all app icons from SVG sources using sharp.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'assets');

// ─── SVG SOURCES ───────────────────────────────────────────────────────────

const DEFS = `
  <defs>
    <linearGradient id="dieRed" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E82C26"/>
      <stop offset="60%" stop-color="#B8140E"/>
      <stop offset="100%" stop-color="#7A0A06"/>
    </linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="rgba(255,255,255,0.4)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>
    <radialGradient id="bgGrad">
      <stop offset="0%" stop-color="#1a1a2e"/>
      <stop offset="100%" stop-color="#0a0a1a"/>
    </radialGradient>
  </defs>
`;

const DIE5 = `
  <g>
    <rect x="2" y="2" width="96" height="96" rx="20" fill="url(#dieRed)"/>
    <rect x="8" y="6" width="60" height="20" rx="10" fill="url(#shine)" opacity="0.6"/>
    <circle cx="28" cy="28" r="7" fill="#fff"/>
    <circle cx="72" cy="28" r="7" fill="#fff"/>
    <circle cx="50" cy="50" r="7" fill="#fff"/>
    <circle cx="28" cy="72" r="7" fill="#fff"/>
    <circle cx="72" cy="72" r="7" fill="#fff"/>
  </g>
`;

const DIE3 = `
  <g>
    <rect x="2" y="2" width="96" height="96" rx="20" fill="url(#dieRed)"/>
    <rect x="8" y="6" width="60" height="20" rx="10" fill="url(#shine)" opacity="0.6"/>
    <circle cx="28" cy="28" r="7" fill="#fff"/>
    <circle cx="50" cy="50" r="7" fill="#fff"/>
    <circle cx="72" cy="72" r="7" fill="#fff"/>
  </g>
`;

// Two dice composition, positioned on a 180x180 canvas
const twoDice = `
  <g transform="translate(14 26) rotate(-14 45 45)">
    <svg x="0" y="0" width="90" height="90" viewBox="0 0 100 100">${DIE5}</svg>
  </g>
  <g transform="translate(78 64) rotate(12 45 45)">
    <svg x="0" y="0" width="92" height="92" viewBox="0 0 100 100">${DIE3}</svg>
  </g>
`;

// Full icon (background + dice), for iOS/generic square icon
const iconSvg = (size) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 180 180">
  ${DEFS}
  <rect width="180" height="180" fill="url(#bgGrad)"/>
  ${twoDice}
</svg>
`;

// Android adaptive icon foreground — just the dice on transparent, with extra padding (safe zone)
// Android adaptive icons have a 108dp frame with only the inner 66dp guaranteed visible.
// So the visible content should stay inside ~60% of the canvas.
const androidForeground = (size) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 180 180">
  ${DEFS}
  <g transform="translate(27 27) scale(0.7)">
    ${twoDice}
  </g>
</svg>
`;

// Android adaptive icon background — solid dark gradient
const androidBackground = (size) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 180 180">
  ${DEFS}
  <rect width="180" height="180" fill="url(#bgGrad)"/>
</svg>
`;

// Monochrome (single color, for Android themed icons) — dice in solid white
const monochrome = (size) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 180 180">
  <g transform="translate(27 27) scale(0.7)">
    <g transform="translate(14 26) rotate(-14 45 45)">
      <svg x="0" y="0" width="90" height="90" viewBox="0 0 100 100">
        <rect x="2" y="2" width="96" height="96" rx="20" fill="#fff"/>
        <circle cx="28" cy="28" r="7" fill="#000"/>
        <circle cx="72" cy="28" r="7" fill="#000"/>
        <circle cx="50" cy="50" r="7" fill="#000"/>
        <circle cx="28" cy="72" r="7" fill="#000"/>
        <circle cx="72" cy="72" r="7" fill="#000"/>
      </svg>
    </g>
    <g transform="translate(78 64) rotate(12 45 45)">
      <svg x="0" y="0" width="92" height="92" viewBox="0 0 100 100">
        <rect x="2" y="2" width="96" height="96" rx="20" fill="#fff"/>
        <circle cx="28" cy="28" r="7" fill="#000"/>
        <circle cx="50" cy="50" r="7" fill="#000"/>
        <circle cx="72" cy="72" r="7" fill="#000"/>
      </svg>
    </g>
  </g>
</svg>
`;

// Splash screen icon — dice centered, big, on dark bg (Expo crops the image with resizeMode: contain)
const splash = (size) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 400 400">
  ${DEFS}
  <g transform="translate(110 110)">
    <svg x="0" y="0" width="180" height="180" viewBox="0 0 180 180">
      ${twoDice}
    </svg>
  </g>
</svg>
`;

// ─── RENDER ────────────────────────────────────────────────────────────────

async function render(svgString, outPath, size) {
  await sharp(Buffer.from(svgString)).resize(size, size).png().toFile(outPath);
  console.log(`  ✓ ${path.basename(outPath)} (${size}x${size})`);
}

async function main() {
  console.log('Generating icons...');
  await render(iconSvg(1024), path.join(OUT, 'icon.png'), 1024);
  await render(androidForeground(1024), path.join(OUT, 'android-icon-foreground.png'), 1024);
  await render(androidBackground(1024), path.join(OUT, 'android-icon-background.png'), 1024);
  await render(monochrome(1024), path.join(OUT, 'android-icon-monochrome.png'), 1024);
  await render(splash(1024), path.join(OUT, 'splash-icon.png'), 1024);
  await render(iconSvg(48), path.join(OUT, 'favicon.png'), 48);
  console.log('Done! ✓');
}

main().catch(err => { console.error(err); process.exit(1); });
