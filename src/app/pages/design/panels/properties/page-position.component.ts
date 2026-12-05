import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconComponent } from '../../../../shared/icon.component';
import { ICONS } from '../../../../shared/icons';
import { DocumentStore, PageAlignment } from '../../../../state/document.store';

interface PositionButton {
  where: PageAlignment;
  label: string;
  d: string;
}

/** ปุ่มจัด "กล่องของวัตถุ" บนกระดาษ: แนวนอน (ซ้าย/กลาง/ขวา) และแนวตั้ง (บน/กลาง/ล่าง) */
@Component({
  selector: 'app-page-position',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <div class="alignrow" role="group" aria-label="จัดตำแหน่งกล่องบนกระดาษ">
      @for (b of buttons; track b.label) {
        <button type="button" class="ibtn bd" [title]="b.label" [attr.aria-label]="b.label"
          (click)="docs.alignToPage(b.where)"><app-icon [d]="b.d" /></button>
      }
    </div>
  `,
})
export class PagePositionComponent {
  protected readonly docs = inject(DocumentStore);

  protected readonly buttons: PositionButton[] = [
    { where: 'l', label: 'ชิดซ้ายของกระดาษ', d: ICONS.alignL },
    { where: 'c', label: 'กึ่งกลางกระดาษ (แนวนอน)', d: ICONS.alignC },
    { where: 'r', label: 'ชิดขวาของกระดาษ', d: ICONS.alignR },
    { where: 't', label: 'ชิดบนของกระดาษ', d: ICONS.alignT },
    { where: 'm', label: 'กึ่งกลางกระดาษ (แนวตั้ง)', d: ICONS.alignM },
    { where: 'b', label: 'ชิดล่างของกระดาษ', d: ICONS.alignB },
  ];
}
