const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const OUT_DIR = path.join(__dirname, "..", "artifacts", "legal-guardian", "assets", "images");

function crcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = crcTable();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function writePng(file, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
}

function parseHex(hex, alpha = 255) {
  const normalized = hex.replace("#", "");
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
    alpha,
  ];
}

function makeCanvas(width, height, bg = "#000000") {
  const data = Buffer.alloc(width * height * 4);
  const [r, g, b, a] = parseHex(bg);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  }
  return { width, height, data };
}

function blend(canvas, x, y, color) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
  const idx = (y * canvas.width + x) * 4;
  const alpha = color[3] / 255;
  const inv = 1 - alpha;
  canvas.data[idx] = Math.round(color[0] * alpha + canvas.data[idx] * inv);
  canvas.data[idx + 1] = Math.round(color[1] * alpha + canvas.data[idx + 1] * inv);
  canvas.data[idx + 2] = Math.round(color[2] * alpha + canvas.data[idx + 2] * inv);
  canvas.data[idx + 3] = 255;
}

function fillCircle(canvas, cx, cy, radius, color) {
  const c = Array.isArray(color) ? color : parseHex(color);
  const r2 = radius * radius;
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) blend(canvas, x, y, c);
    }
  }
}

function fillPolygon(canvas, points, color) {
  const c = Array.isArray(color) ? color : parseHex(color);
  const ys = points.map((p) => p[1]);
  const minY = Math.floor(Math.min(...ys));
  const maxY = Math.ceil(Math.max(...ys));
  for (let y = minY; y <= maxY; y++) {
    const xs = [];
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];
      if ((p1[1] <= y && p2[1] > y) || (p2[1] <= y && p1[1] > y)) {
        xs.push(p1[0] + ((y - p1[1]) * (p2[0] - p1[0])) / (p2[1] - p1[1]));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length; i += 2) {
      for (let x = Math.ceil(xs[i]); x <= Math.floor(xs[i + 1]); x++) blend(canvas, x, y, c);
    }
  }
}

function fillRoundRect(canvas, x, y, w, h, r, color) {
  const c = Array.isArray(color) ? color : parseHex(color);
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const qx = xx < x + r ? x + r : xx > x + w - r ? x + w - r : xx;
      const qy = yy < y + r ? y + r : yy > y + h - r ? y + h - r : yy;
      const dx = xx - qx;
      const dy = yy - qy;
      if (dx * dx + dy * dy <= r * r) blend(canvas, xx, yy, c);
    }
  }
}

function drawThickLine(canvas, x1, y1, x2, y2, width, color) {
  const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    fillCircle(canvas, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, width / 2, color);
  }
}

function downsample(canvas, factor) {
  if (factor === 1) return canvas;
  const width = Math.floor(canvas.width / factor);
  const height = Math.floor(canvas.height / factor);
  const out = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let yy = 0; yy < factor; yy++) {
        for (let xx = 0; xx < factor; xx++) {
          const idx = (((y * factor + yy) * canvas.width + x * factor + xx) * 4);
          r += canvas.data[idx];
          g += canvas.data[idx + 1];
          b += canvas.data[idx + 2];
          a += canvas.data[idx + 3];
        }
      }
      const div = factor * factor;
      const o = (y * width + x) * 4;
      out[o] = Math.round(r / div);
      out[o + 1] = Math.round(g / div);
      out[o + 2] = Math.round(b / div);
      out[o + 3] = Math.round(a / div);
    }
  }
  return { width, height, data: out };
}

function scalePoints(points, scale, dx = 0, dy = 0) {
  return points.map(([x, y]) => [x * scale + dx, y * scale + dy]);
}

function renderLogo(size, factor = 3) {
  const s = (v) => v * factor;
  const canvas = makeCanvas(size * factor, size * factor, "#EF4444");
  const red = "#EF4444";
  const softRed = "#F87171";
  const darkRed = "#991B1B";
  const white = "#FFFFFF";

  fillRoundRect(canvas, s(0), s(0), s(size), s(size), s(228), red);
  fillRoundRect(canvas, s(82), s(82), s(size - 164), s(size - 164), s(190), softRed);

  const shield = [
    [512, 246],
    [704, 326],
    [674, 594],
    [512, 754],
    [350, 594],
    [320, 326],
  ];
  const shadow = scalePoints(shield, factor, s(0), s(20));
  fillPolygon(canvas, shadow, parseHex(darkRed, 120));

  const outline = [...shield, shield[0]];
  for (let i = 0; i < outline.length - 1; i++) {
    drawThickLine(
      canvas,
      s(outline[i][0]),
      s(outline[i][1]),
      s(outline[i + 1][0]),
      s(outline[i + 1][1]),
      s(52),
      parseHex(white, 255),
    );
  }

  const inner = [
    [512, 350],
    [622, 398],
    [604, 552],
    [512, 646],
    [420, 552],
    [402, 398],
  ];
  fillPolygon(canvas, scalePoints(inner, factor), softRed);

  return downsample(canvas, factor);
}

function renderSplash(width, height, factor = 2) {
  const canvas = makeCanvas(width * factor, height * factor, "#000000");
  const logo = renderLogo(1024, 2);
  const target = Math.round(width * 0.48);
  const x0 = Math.round((width - target) / 2) * factor;
  const y0 = Math.round(height * 0.27) * factor;
  const ratio = target / logo.width;

  for (let y = 0; y < target; y++) {
    for (let x = 0; x < target; x++) {
      const sx = Math.min(logo.width - 1, Math.floor(x / ratio));
      const sy = Math.min(logo.height - 1, Math.floor(y / ratio));
      const src = (sy * logo.width + sx) * 4;
      const color = [logo.data[src], logo.data[src + 1], logo.data[src + 2], logo.data[src + 3]];
      for (let yy = 0; yy < factor; yy++) {
        for (let xx = 0; xx < factor; xx++) blend(canvas, x0 + x * factor + xx, y0 + y * factor + yy, color);
      }
    }
  }

  const red = parseHex("#EF4444", 230);
  const white = parseHex("#FFFFFF", 220);
  const baseY = Math.round(height * 0.62) * factor;
  fillRoundRect(canvas, Math.round(width * 0.31) * factor, baseY, Math.round(width * 0.38) * factor, 8 * factor, 4 * factor, red);
  fillRoundRect(canvas, Math.round(width * 0.38) * factor, baseY + 38 * factor, Math.round(width * 0.24) * factor, 5 * factor, 3 * factor, white);

  return downsample(canvas, factor);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const icon = renderLogo(1024, 3);
writePng(path.join(OUT_DIR, "icon.png"), icon.width, icon.height, icon.data);
writePng(path.join(OUT_DIR, "adaptive-icon.png"), icon.width, icon.height, icon.data);
const splash = renderSplash(1242, 2688, 2);
writePng(path.join(OUT_DIR, "splash.png"), splash.width, splash.height, splash.data);

console.log("Generated Citizen Shield black/red app assets");
