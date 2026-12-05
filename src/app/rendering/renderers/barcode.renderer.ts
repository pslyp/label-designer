import Konva from 'konva';
import { INK, LabelElement } from '../../domain/layout.model';
import { BARS_PATH } from './art';
import { ElementRenderer } from './element-renderer';
import { MONO_FONT } from './font';

/** บาร์โค้ดตัวอย่าง (ลายแท่ง viewBox 100×36 + ตัวเลขใต้แท่ง) — ไม่ใช่รหัสที่สแกนได้จริง */
export class BarcodeRenderer implements ElementRenderer {
  readonly kinds = ['barcode'] as const;

  render(el: LabelElement, group: Konva.Group): void {
    const color = el.color ?? INK;
    const inner = new Konva.Group({ scaleX: el.w / 100, scaleY: el.h / 36, listening: false });
    inner.add(new Konva.Path({ data: BARS_PATH, fill: color }));
    inner.add(
      new Konva.Text({
        x: 0,
        y: 28.6,
        width: 100,
        text: el.digits ?? '',
        align: 'center',
        fontFamily: MONO_FONT,
        fontSize: 7,
        fill: color,
      }),
    );
    group.add(inner);
  }
}
