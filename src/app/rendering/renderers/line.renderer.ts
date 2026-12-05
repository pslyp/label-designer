import Konva from 'konva';
import { INK, LabelElement } from '../../domain/layout.model';
import { ElementRenderer } from './element-renderer';

/** เส้นตรง = สี่เหลี่ยมบางๆ (h คือความหนา) */
export class LineRenderer implements ElementRenderer {
  readonly kinds = ['line'] as const;

  render(el: LabelElement, group: Konva.Group): void {
    group.add(new Konva.Rect({ width: el.w, height: el.h, fill: el.color ?? INK, listening: false }));
  }
}
