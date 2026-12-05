import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePositionComponent } from './page-position.component';

/** การจัดตำแหน่งของ shape (สี่เหลี่ยม วงรี เส้น รูป บาร์โค้ด QR): มีแบบเดียวคือจัดกล่องบนกระดาษ */
@Component({
  selector: 'app-shape-alignment',
  standalone: true,
  imports: [PagePositionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <section class="sec">
      <h3>การจัดตำแหน่งบนกระดาษ</h3>
      <app-page-position />
    </section>
  `,
})
export class ShapeAlignmentSectionComponent {}
