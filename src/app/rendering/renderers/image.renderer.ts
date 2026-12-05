import Konva from 'konva';
import { ACCENT, LabelElement } from '../../domain/layout.model';
import { ElementRenderer } from './element-renderer';

const LEAF_PATH = 'M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l8-8';

/** กรอบรูป/โลโก้ — ตอนนี้เป็นกรอบสีพร้อมไอคอนใบไม้ (placeholder) */
export class ImageRenderer implements ElementRenderer {
  readonly kinds = ['image'] as const;

  render(el: LabelElement, group: Konva.Group): void {
    group.add(
      new Konva.Rect({
        width: el.w,
        height: el.h,
        cornerRadius: Math.min(el.w, el.h) * 0.12,
        fill: el.color ?? ACCENT,
        listening: false,
      }),
    );
    const icon = new Konva.Group({
      x: el.w * 0.19,
      y: el.h * 0.19,
      scaleX: (el.w * 0.62) / 24,
      scaleY: (el.h * 0.62) / 24,
      listening: false,
    });
    icon.add(
      new Konva.Path({
        data: LEAF_PATH,
        stroke: '#FFFFFF',
        strokeWidth: 1.8,
        lineCap: 'round',
        lineJoin: 'round',
        fillEnabled: false,
      }),
    );
    group.add(icon);
  }
}
