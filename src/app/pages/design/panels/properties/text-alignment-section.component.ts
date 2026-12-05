import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { LabelElement, TextAlign } from '../../../../domain/layout.model';
import { IconComponent } from '../../../../shared/icon.component';
import { ICONS } from '../../../../shared/icons';
import { DocumentStore } from '../../../../state/document.store';
import { PagePositionComponent } from './page-position.component';

/** การจัดตำแหน่งของ "ข้อความ" มี 2 แบบที่ต่างกัน: จัดตัวอักษรในกล่อง และจัดกล่องบนกระดาษ */
@Component({
  selector: 'app-text-alignment',
  standalone: true,
  imports: [IconComponent, PagePositionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <section class="sec">
      <h3>การจัดตำแหน่งข้อความ</h3>
      <div class="fld">
        <span id="ta-inbox">จัดข้อความในกล่อง</span>
        <div class="alignrow" role="group" aria-labelledby="ta-inbox">
          @for (b of alignBtns; track b.key) {
            <button type="button" class="ibtn bd" [title]="b.label" [attr.aria-label]="b.label"
              [attr.aria-pressed]="el.align === b.key" (click)="setAlign(b.key)"><app-icon [d]="b.d" /></button>
          }
        </div>
      </div>
      <div class="fld">
        <span>จัดกล่องข้อความบนกระดาษ</span>
        <app-page-position />
      </div>
    </section>
  `,
})
export class TextAlignmentSectionComponent {
  @Input({ required: true }) el!: LabelElement;

  private readonly docs = inject(DocumentStore);

  protected readonly alignBtns: { key: TextAlign; label: string; d: string }[] = [
    { key: 'left', label: 'ข้อความชิดซ้าย', d: ICONS.textL },
    { key: 'center', label: 'ข้อความกึ่งกลาง', d: ICONS.textC },
    { key: 'right', label: 'ข้อความชิดขวา', d: ICONS.textR },
  ];

  protected setAlign(align: TextAlign): void {
    this.docs.update(this.el.id, { align });
  }
}
