export function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 196, g: 181, b: 253 };
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 196, g: 181, b: 253 };
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

// Perceptually weighted RGB distance normalized to [0, 1] similarity
export function colorSimilarity(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  const distance = Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
  );
  // Max possible distance for this metric is ~764.83
  return Math.max(0, Math.min(1, 1 - distance / 765));
}

export function paletteSimilarity(targetPalette = [], productPalette = []) {
  if (!targetPalette.length || !productPalette.length) return 0.5;
  let total = 0;
  for (const target of targetPalette) {
    let best = 0;
    for (const prodColor of productPalette) {
      const sim = colorSimilarity(target, prodColor);
      if (sim > best) best = sim;
    }
    total += best;
  }
  return total / targetPalette.length;
}

export function isPastelHex(hex) {
  const { r, g, b } = hexToRgb(hex);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max === 0 ? 0 : (max - min) / max;
  return brightness >= 175 && saturation <= 0.58;
}

export function blendHexColors(weightedHexes) {
  let totalW = 0;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const { hex, weight } of weightedHexes) {
    const rgb = hexToRgb(hex);
    r += rgb.r * weight;
    g += rgb.g * weight;
    b += rgb.b * weight;
    totalW += weight;
  }
  if (!totalW) return '#C4B5FD';
  return rgbToHex(r / totalW, g / totalW, b / totalW);
}
