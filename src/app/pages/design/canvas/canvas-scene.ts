import Konva from 'konva';

/**
 * โครง Konva ของพื้นที่ทำงาน — แค่สร้างและถือไว้ ไม่มีตรรกะ
 *   stage
 *   ├─ contentLayer → world (Group; scale = px/มม. วัตถุทุกชิ้นอยู่ในนี้)
 *   └─ uiLayer      → เส้นไกด์, กรอบจับปรับขนาด (อยู่เหนือเนื้อหาเสมอ ไม่ถูกลบตอนวาดใหม่)
 */
export class CanvasScene {
  readonly stage: Konva.Stage;
  readonly contentLayer = new Konva.Layer();
  readonly uiLayer = new Konva.Layer();
  readonly world = new Konva.Group();

  constructor(container: HTMLDivElement) {
    this.stage = new Konva.Stage({ container, width: 800, height: 500 });
    this.contentLayer.add(this.world);
    this.stage.add(this.contentLayer, this.uiLayer);
  }

  /** ตั้งตำแหน่ง/สเกลของ world ตามมุมมองปัจจุบัน (ไม่แตะวัตถุข้างใน) */
  placeWorld(origin: { x: number; y: number }, pxPerMm: number): void {
    this.world.position({ x: origin.x, y: origin.y });
    this.world.scale({ x: pxPerMm, y: pxPerMm });
  }

  drawContent(): void {
    this.contentLayer.batchDraw();
  }

  drawUi(): void {
    this.uiLayer.batchDraw();
  }

  destroy(): void {
    this.stage.destroy();
  }
}
