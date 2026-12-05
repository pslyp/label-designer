import Konva from 'konva';
import { GRID_STEP_MM, SAFE_MARGIN_MM } from '../../../domain/geometry';
import { ACCENT } from '../../../domain/layout.model';

/**
 * วาดกระดาษ + กริด + ขอบปลอดภัย — อยู่ในกลุ่มของตัวเองที่เป็นชั้นล่างสุดของ world
 * วาดใหม่เฉพาะเมื่อขนาดกระดาษหรือสวิตช์กริด/ขอบปลอดภัยเปลี่ยน
 */
export class PaperRenderer {
  /** ทุกอย่างของกระดาษอยู่ในกลุ่มนี้ (ลำดับที่ 0 ของ world) */
  static readonly LAYER_COUNT = 1;

  private readonly group = new Konva.Group({ listening: false });
  private sheet?: Konva.Rect;
  private drawnKey = '';
  private highlighted = false;

  constructor(private readonly world: Konva.Group) {
    this.world.add(this.group);
  }

  draw(page: { w: number; h: number }, showGrid: boolean, showSafeZone: boolean): void {
    const key = `${page.w}|${page.h}|${showGrid}|${showSafeZone}`;
    if (key === this.drawnKey) return;
    this.drawnKey = key;
    this.group.destroyChildren();

    this.sheet = new Konva.Rect({
      width: page.w,
      height: page.h,
      fill: '#ffffff',
      stroke: ACCENT,
      strokeWidth: 2,
      strokeScaleEnabled: false,
      strokeEnabled: false, // เปิดตอนไม่ได้เลือกวัตถุ = กำลังแก้ไขเลย์เอาต์ (ดู highlight)
      shadowColor: 'rgba(30,29,26,0.5)',
      shadowBlur: 14,
      shadowOffsetY: 4,
      shadowOpacity: 0.45,
      listening: false,
    });
    this.sheet.strokeEnabled(this.highlighted);
    this.group.add(this.sheet);

    if (showGrid) this.drawGrid(page);
    if (showSafeZone && page.w > SAFE_MARGIN_MM * 2 && page.h > SAFE_MARGIN_MM * 2) this.drawSafeZone(page);
  }

  /** ขอบสีเน้นรอบกระดาษ — บอกผู้ใช้ว่ากำลังแก้ไขเลย์เอาต์ (ไม่ได้เลือกวัตถุ) */
  highlight(on: boolean): void {
    this.highlighted = on;
    this.sheet?.strokeEnabled(on);
  }

  /** กริดทุก 5 มม. (ความกว้างเส้นคงที่ 1px ไม่ขึ้นกับซูม) */
  private drawGrid(page: { w: number; h: number }): void {
    const line = (points: number[]): Konva.Line =>
      new Konva.Line({
        points,
        stroke: 'rgba(14,124,123,0.2)',
        strokeWidth: 1,
        strokeScaleEnabled: false,
        listening: false,
      });
    for (let x = GRID_STEP_MM; x < page.w; x += GRID_STEP_MM) this.group.add(line([x, 0, x, page.h]));
    for (let y = GRID_STEP_MM; y < page.h; y += GRID_STEP_MM) this.group.add(line([0, y, page.w, y]));
  }

  /** เส้นประขอบปลอดภัย 2 มม. */
  private drawSafeZone(page: { w: number; h: number }): void {
    this.group.add(
      new Konva.Rect({
        x: SAFE_MARGIN_MM,
        y: SAFE_MARGIN_MM,
        width: page.w - SAFE_MARGIN_MM * 2,
        height: page.h - SAFE_MARGIN_MM * 2,
        stroke: ACCENT,
        strokeWidth: 1,
        strokeScaleEnabled: false,
        dash: [4, 3],
        opacity: 0.6,
        listening: false,
      }),
    );
  }
}
