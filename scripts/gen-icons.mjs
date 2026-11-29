// 의존성 없이 PNG 아이콘 생성 (파랑 배경 + 간트 막대 + 마일스톤 ◆)
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function png(size) {
  const px = (x, y) => {
    const u = x / size, v = y / size;
    let c = [29, 78, 216]; // 배경 파랑
    const bar = (y0, x0, x1, col) => { if (v >= y0 && v < y0 + 0.1 && u >= x0 && u < x1) c = col; };
    bar(0.24, 0.16, 0.5, [255, 255, 255]);
    bar(0.40, 0.32, 0.72, [191, 219, 254]);
    bar(0.56, 0.46, 0.84, [134, 239, 172]);
    // 마일스톤 다이아몬드
    const dx = Math.abs(u - 0.7), dy = Math.abs(v - 0.8);
    if (dx + dy < 0.09) c = [251, 191, 36];
    return c;
  };
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = px(x, y);
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))
  ]);
}

mkdirSync('public/icons', { recursive: true });
for (const [name, s] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180], ['favicon', 64]]) {
  writeFileSync(`public/icons/${name}.png`, png(s));
}
console.log('icons generated');
