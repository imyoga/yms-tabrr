import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.join(__dirname, '..', 'icons');

const COLORS = {
  background: [232, 238, 244, 255],
  blue: [59, 130, 246, 255],
  green: [34, 197, 94, 255],
  orange: [249, 115, 22, 255],
  purple: [168, 85, 247, 255],
};

const BLOCK_COLORS = [COLORS.blue, COLORS.green, COLORS.orange, COLORS.purple];

function roundedRectMask(px, py, left, top, width, height, radius) {
  const right = left + width - 1;
  const bottom = top + height - 1;
  const r = Math.min(radius, width / 2, height / 2);

  if (px < left + r && py < top + r) {
    const dx = px - (left + r);
    const dy = py - (top + r);
    return dx * dx + dy * dy <= r * r;
  }

  if (px > right - r && py < top + r) {
    const dx = px - (right - r);
    const dy = py - (top + r);
    return dx * dx + dy * dy <= r * r;
  }

  if (px < left + r && py > bottom - r) {
    const dx = px - (left + r);
    const dy = py - (bottom - r);
    return dx * dx + dy * dy <= r * r;
  }

  if (px > right - r && py > bottom - r) {
    const dx = px - (right - r);
    const dy = py - (bottom - r);
    return dx * dx + dy * dy <= r * r;
  }

  return true;
}

function setPixel(data, size, x, y, color) {
  const index = (y * size + x) * 4;
  data[index] = color[0];
  data[index + 1] = color[1];
  data[index + 2] = color[2];
  data[index + 3] = color[3];
}

function drawRoundedRect(data, size, x, y, width, height, radius, color) {
  for (let py = y; py < y + height; py += 1) {
    for (let px = x; px < x + width; px += 1) {
      if (roundedRectMask(px, py, x, y, width, height, radius)) {
        setPixel(data, size, px, py, color);
      }
    }
  }
}

function createIconPixels(size) {
  const data = new Uint8Array(size * size * 4);
  const outerPadding = Math.round(size * 0.08);
  const outerRadius = Math.round(size * 0.18);
  const gap = Math.max(1, Math.round(size * 0.06));
  const blockRadius = Math.max(1, Math.round(size * 0.1));

  const innerX = outerPadding;
  const innerY = outerPadding;
  const innerSize = size - outerPadding * 2;

  drawRoundedRect(data, size, innerX, innerY, innerSize, innerSize, outerRadius, COLORS.background);

  const blockSize = Math.floor((innerSize - gap) / 2);
  const positions = [
    [innerX, innerY],
    [innerX + blockSize + gap, innerY],
    [innerX, innerY + blockSize + gap],
    [innerX + blockSize + gap, innerY + blockSize + gap],
  ];

  positions.forEach(([x, y], index) => {
    drawRoundedRect(data, size, x, y, blockSize, blockSize, blockRadius, BLOCK_COLORS[index]);
  });

  return data;
}

function encodePng(size, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowSize = 1 + size * 4;
  const raw = Buffer.alloc(rowSize * size);
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  function chunk(type, data) {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type);
    const crcInput = Buffer.concat([typeBuf, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(crcInput), 0);
    return Buffer.concat([length, typeBuf, data, crc]);
  }

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const sizes = [16, 48, 128, 1024];

fs.mkdirSync(iconsDir, { recursive: true });

for (const size of sizes) {
  const rgba = createIconPixels(size);
  const png = encodePng(size, Buffer.from(rgba));
  const filename = size === 1024 ? 'icon1024.png' : `icon${size}.png`;
  fs.writeFileSync(path.join(iconsDir, filename), png);
  console.log(`Wrote icons/${filename}`);
}
