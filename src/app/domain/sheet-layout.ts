import { clamp, round } from './geometry';

export const SHEET_WIDTH_MM = 210; // A4
export const SHEET_HEIGHT_MM = 297;

export interface SheetParams {
  cols: number;
  rows: number;
  count: number; // จำนวนฉลากที่จะพิมพ์
  top: number; // ขอบบน (มม.)
  left: number;
  gapX: number; // ช่องไฟ (มม.)
  gapY: number;
}

export interface SheetCell {
  x: number;
  y: number;
  /** false = ช่องว่างที่ไม่มีฉลาก (แสดงเป็นเส้นประจาง) */
  filled: boolean;
}

/** การวางฉลากหลายดวงบนแผ่น A4 — คำนวณล้วนๆ ไม่แตะหน้าจอ */
export class SheetLayout {
  constructor(
    readonly labelWidth: number,
    readonly labelHeight: number,
    readonly params: SheetParams,
  ) {}

  /** ค่าเริ่มต้นที่เหมาะกับขนาดฉลาก: ฉลากเล็กใช้ 4×9, ฉลากใหญ่ (เช่น A5) คำนวณจำนวนที่วางพอดีบน A4 */
  static defaultsFor(labelWidth: number, labelHeight: number): SheetParams {
    const params: SheetParams = { cols: 4, rows: 9, count: 48, top: 13.5, left: 5, gapX: 0, gapY: 0 };
    if (labelWidth > 60 || labelHeight > 60) {
      const cols = Math.max(1, Math.floor(SHEET_WIDTH_MM / labelWidth));
      const rows = Math.max(1, Math.floor(SHEET_HEIGHT_MM / labelHeight));
      return { ...params, left: 0, top: 0, cols, rows, count: cols * rows };
    }
    return params;
  }

  get perSheet(): number {
    return Math.max(1, this.params.cols * this.params.rows);
  }

  get sheetCount(): number {
    return Math.max(1, Math.ceil(this.params.count / this.perSheet));
  }

  /** ฉลากทั้งตารางอยู่ในแผ่น A4 หรือไม่ */
  get fits(): boolean {
    const p = this.params;
    const w = p.left + p.cols * this.labelWidth + (p.cols - 1) * p.gapX;
    const h = p.top + p.rows * this.labelHeight + (p.rows - 1) * p.gapY;
    return w <= SHEET_WIDTH_MM + 0.01 && h <= SHEET_HEIGHT_MM + 0.01;
  }

  /** เลขแผ่น (เริ่มที่ 1) ที่อยู่ในช่วงที่มี */
  clampPage(page: number): number {
    return clamp(page, 1, this.sheetCount);
  }

  /** ฉลากดวงแรก–ดวงสุดท้ายที่อยู่บนแผ่นนั้น */
  range(page: number): { first: number; last: number } {
    const p = this.clampPage(page);
    return {
      first: (p - 1) * this.perSheet + 1,
      last: Math.min(this.params.count, p * this.perSheet),
    };
  }

  /** ช่องทั้งหมดของแผ่นที่ sheetIndex (เริ่มที่ 0) */
  cells(sheetIndex: number): SheetCell[] {
    const p = this.params;
    const out: SheetCell[] = [];
    for (let i = 0; i < this.perSheet; i++) {
      const col = i % p.cols;
      const row = Math.floor(i / p.cols);
      out.push({
        x: round(p.left + col * (this.labelWidth + p.gapX), 2),
        y: round(p.top + row * (this.labelHeight + p.gapY), 2),
        filled: sheetIndex * this.perSheet + i < p.count,
      });
    }
    return out;
  }
}
