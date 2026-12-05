import Konva from 'konva';
import { PT_TO_MM } from '../../domain/geometry';
import { INK, LabelElement } from '../../domain/layout.model';
import { ElementRenderer } from './element-renderer';
import { fontStack, konvaFontStyle } from './font';

/** ชื่อโหนดข้อความ — ตัวแก้ไขข้อความค้นหาโหนดนี้ด้วยชื่อ */
export const TEXT_NODE_NAME = 'content';

export class TextRenderer implements ElementRenderer {
  readonly kinds = ['text'] as const;

  render(el: LabelElement, group: Konva.Group): void {
    group.clip({ x: 0, y: 0, width: el.w, height: el.h });
    group.add(
      new Konva.Text({
        name: TEXT_NODE_NAME,
        x: 0,
        y: 0,
        width: el.w,
        height: el.h,
        text: el.text ?? '',
        fontFamily: fontStack(el),
        fontSize: (el.fontSize ?? 10) * PT_TO_MM,
        fontStyle: konvaFontStyle(el),
        textDecoration: el.underline ? 'underline' : '',
        align: el.align ?? 'left',
        verticalAlign: 'middle',
        fill: el.color ?? INK,
        wrap: 'none',
        lineHeight: 1.15,
        listening: false,
      }),
    );
  }
}
