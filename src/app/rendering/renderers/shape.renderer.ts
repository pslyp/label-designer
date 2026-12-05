import Konva from 'konva';
import { INK, LabelElement } from '../../domain/layout.model';
import { ElementRenderer } from './element-renderer';

/** สีพื้น/เส้นขอบที่ใช้ร่วมกันของสี่เหลี่ยมและวงรี */
function shapeStyle(el: LabelElement) {
  const sw = el.strokeWidth ?? 0.3;
  return {
    sw,
    fill: el.fill && el.fill !== 'none' ? el.fill : undefined,
    stroke: sw > 0 ? el.stroke ?? INK : undefined,
  };
}

export class RectRenderer implements ElementRenderer {
  readonly kinds = ['rect'] as const;

  render(el: LabelElement, group: Konva.Group): void {
    const { sw, fill, stroke } = shapeStyle(el);
    group.add(
      new Konva.Rect({
        x: sw / 2,
        y: sw / 2,
        width: Math.max(0, el.w - sw),
        height: Math.max(0, el.h - sw),
        fill,
        stroke,
        strokeWidth: sw,
        listening: false,
      }),
    );
  }
}

export class EllipseRenderer implements ElementRenderer {
  readonly kinds = ['ellipse'] as const;

  render(el: LabelElement, group: Konva.Group): void {
    const { sw, fill, stroke } = shapeStyle(el);
    group.add(
      new Konva.Ellipse({
        x: el.w / 2,
        y: el.h / 2,
        radiusX: Math.max(0, (el.w - sw) / 2),
        radiusY: Math.max(0, (el.h - sw) / 2),
        fill,
        stroke,
        strokeWidth: sw,
        listening: false,
      }),
    );
  }
}
