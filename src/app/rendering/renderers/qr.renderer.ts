import Konva from 'konva';
import { INK, LabelElement } from '../../domain/layout.model';
import { QR_PATH } from './art';
import { ElementRenderer } from './element-renderer';

/** QR ตัวอย่าง (viewBox 21×21) — ไม่ใช่รหัสที่สแกนได้จริง */
export class QrRenderer implements ElementRenderer {
  readonly kinds = ['qr'] as const;

  render(el: LabelElement, group: Konva.Group): void {
    const inner = new Konva.Group({ scaleX: el.w / 21, scaleY: el.h / 21, listening: false });
    inner.add(new Konva.Path({ data: QR_PATH, fill: el.color ?? INK }));
    group.add(inner);
  }
}
