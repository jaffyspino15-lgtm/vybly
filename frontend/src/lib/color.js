// Client-side palette extraction from an uploaded or selected image via HTML canvas
export async function extractPaletteFromImageFile(file, colorCount = 4) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 48;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = new Map();
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = Math.round(data[i] / 32) * 32;
          const g = Math.round(data[i + 1] / 32) * 32;
          const b = Math.round(data[i + 2] / 32) * 32;
          const key = `${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)}`;
          buckets.set(key, (buckets.get(key) || 0) + 1);
        }

        const toHex = (r, g, b) =>
          '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase();

        const sorted = [...buckets.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([k]) => {
            const [r, g, b] = k.split(',').map(Number);
            return { r, g, b, hex: toHex(r, g, b) };
          });

        const picked = [];
        for (const c of sorted) {
          if (picked.length >= colorCount) break;
          const tooClose = picked.some(
            (p) => Math.hypot(p.r - c.r, p.g - c.g, p.b - c.b) < 55
          );
          if (!tooClose) picked.push(c);
        }

        URL.revokeObjectURL(url);
        resolve(picked.length ? picked.map((p) => p.hex) : ['#C4B5FD', '#FBCFE8', '#BAE6FD']);
      } catch {
        URL.revokeObjectURL(url);
        resolve(['#C4B5FD', '#FBCFE8', '#BAE6FD']);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(['#C4B5FD', '#FBCFE8', '#BAE6FD']);
    };
    img.src = url;
  });
}

export function normalizeBlendClient(blend = []) {
  if (!Array.isArray(blend) || !blend.length) return [];
  const total = blend.reduce((sum, item) => sum + Number(item.percentage || 0), 0);
  if (total <= 0) {
    const even = Math.floor(100 / blend.length);
    return blend.map((b, i) => ({
      slug: b.slug,
      percentage: i === 0 ? 100 - even * (blend.length - 1) : even,
    }));
  }
  const scaled = blend.map((b) => ({
    slug: b.slug,
    percentage: Math.round((Number(b.percentage || 0) / total) * 100),
  }));
  const diff = 100 - scaled.reduce((s, b) => s + b.percentage, 0);
  if (diff !== 0 && scaled.length) scaled[0].percentage += diff;
  return scaled.filter((b) => b.percentage > 0);
}

export function blendGradient(blend = [], aesthetics = []) {
  if (!blend.length) {
    return 'linear-gradient(135deg, #F5EDF4 0%, #EBE4F1 100%)';
  }
  const map = new Map(aesthetics.map((a) => [a.slug, a]));
  const colors = blend.map((b) => map.get(b.slug)?.accent_hex).filter(Boolean);
  if (colors.length === 1) {
    return `linear-gradient(135deg, ${colors[0]} 0%, ${map.get(blend[0].slug)?.secondary_hex || '#FAF6FA'} 100%)`;
  }
  return `linear-gradient(135deg, ${colors[0]} 0%, ${colors[1] || colors[0]} 100%)`;
}

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatPrice(amount) {
  return INR_FORMATTER.format(Math.round(Number(amount || 0)));
}
