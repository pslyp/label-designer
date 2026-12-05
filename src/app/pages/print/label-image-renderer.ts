import Konva from 'konva';
import { elementNodeFactory } from '../../rendering/element-node-factory';
import { LayoutDoc } from '../../domain/layout.model';

const PX_PER_MM_EXPORT = 12; // ≈ 305 dpi

/**
 * เรนเดอร์ฉลากหนึ่งดวงเป็นภาพ PNG ด้วย Konva บน stage ที่ไม่ได้ติดกับหน้าจอ
 * เรียกซ้อนกันได้: ผลของคำขอเก่าที่ถูกคำขอใหม่แซงจะได้ null
 */
export class LabelImageRenderer {
  private latest = 0;

  async render(doc: LayoutDoc): Promise<string | null> {
    const mine = ++this.latest;
    try {
      await document.fonts?.ready;
    } catch {
      /* ใช้ฟอนต์สำรอง */
    }
    if (mine !== this.latest) return null;

    const url = this.draw(doc);
    return mine === this.latest ? url : null;
  }

  private draw(doc: LayoutDoc): string {
    const k = PX_PER_MM_EXPORT;
    const stage = new Konva.Stage({
      container: document.createElement('div'),
      width: Math.ceil(doc.pageWidth * k),
      height: Math.ceil(doc.pageHeight * k),
    });
    try {
      const layer = new Konva.Layer();
      stage.add(layer);
      layer.add(new Konva.Rect({ width: stage.width(), height: stage.height(), fill: '#ffffff' }));
      const world = new Konva.Group({ scaleX: k, scaleY: k });
      layer.add(world);
      for (const el of doc.elements) {
        if (!el.hidden) world.add(elementNodeFactory.create(el, false));
      }
      layer.draw();
      return stage.toDataURL({ pixelRatio: 1 });
    } finally {
      stage.destroy();
    }
  }
}
