/**
 * ลายแท่งบาร์โค้ด (viewBox 100×36) และลาย QR จำลอง (viewBox 21×21)
 * เป็นตัวแทนสำหรับออกแบบเลย์เอาต์เท่านั้น ไม่ใช่รหัสที่สแกนได้จริง
 * ถ้าจะใช้งานจริงให้แทนด้วยไลบรารีสร้างบาร์โค้ด/QR (เช่น bwip-js, qrcode)
 */

const r2 = (v: number): number => Math.round(v * 100) / 100;

export function barsPath(): string {
  const w = [
    2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 1, 2, 1, 2, 3, 1, 1, 2, 1, 1, 3, 1, 2, 1, 1, 2,
    3, 1, 1, 2, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1, 1, 2, 1, 3, 1, 1,
  ];
  const sum = w.reduce((a, b) => a + b, 0);
  const unit = 96 / sum;
  let x = 2;
  let d = '';
  w.forEach((n, i) => {
    const ww = r2(n * unit);
    if (i % 2 === 0) d += `M${r2(x)} 0h${ww}v28h-${ww}z`;
    x += n * unit;
  });
  return d;
}

export function qrPath(): string {
  const finder = (r: number, c: number): boolean =>
    r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);

  let d = '';
  for (let r = 0; r < 21; r++) {
    for (let c = 0; c < 21; c++) {
      let on: boolean;
      if (r < 7 && c < 7) on = finder(r, c);
      else if (r < 7 && c > 13) on = finder(r, c - 14);
      else if (r > 13 && c < 7) on = finder(r - 14, c);
      else if ((r <= 7 && c <= 7) || (r <= 7 && c >= 13) || (r >= 13 && c <= 7)) on = false;
      else on = (r * 31 + c * 17 + ((r * c) % 7) * 5) % 3 === 0;
      if (on) d += `M${c} ${r}h1v1h-1z`;
    }
  }
  return d;
}

export const BARS_PATH = barsPath();
export const QR_PATH = qrPath();
