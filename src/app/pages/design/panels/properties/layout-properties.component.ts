import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MAX_PAGE_MM } from '../../../../domain/geometry';
import { PAGE_PRESETS, isPageType } from '../../../../domain/page-presets';
import { PageSetup } from '../../../../domain/page-setup';
import { IconComponent } from '../../../../shared/icon.component';
import { ICONS } from '../../../../shared/icons';
import { NumberFieldComponent } from '../../../../shared/number-field.component';
import { DocumentStore } from '../../../../state/document.store';

/** ตั้งค่าเลย์เอาต์ (แสดงเมื่อไม่ได้เลือกวัตถุ): ชื่อ · ชนิดกระดาษ · ทิศทาง · ขนาด */
@Component({
  selector: 'app-layout-properties',
  standalone: true,
  imports: [IconComponent, NumberFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <div class="phead">
      <span class="ic"><app-icon [d]="I.fileNew" /></span>
      <div class="nm">
        <input [value]="docs.doc().name" (change)="rename($event)" aria-label="ชื่อเลย์เอาต์" />
        <small>เลย์เอาต์ · {{ docs.doc().pageWidth }} × {{ docs.doc().pageHeight }} มม.</small>
      </div>
    </div>
    <section class="sec">
      <h3>ชนิดและขนาดกระดาษ</h3>
      <label class="fld"><span>ชนิดเลย์เอาต์ (Layout type)</span>
        <select (change)="setType($event)">
          @for (p of presets; track p.id) {
            <option [value]="p.id" [selected]="p.id === docs.doc().pageType">{{ p.label }}</option>
          }
          <option value="Custom" [selected]="docs.doc().pageType === 'Custom'">กำหนดเอง</option>
        </select></label>
      <div class="fld">
        <span id="pg-orient">ทิศทาง</span>
        <div class="seg" role="group" aria-labelledby="pg-orient">
          <button type="button" [attr.aria-pressed]="!setup().landscape" (click)="setOrientation(false)">แนวตั้ง</button>
          <button type="button" [attr.aria-pressed]="setup().landscape" (click)="setOrientation(true)">แนวนอน</button>
        </div>
      </div>
      <div class="g2">
        <app-number-field label="กว้าง" unit="มม." [value]="setup().width" [digits]="3" [min]="1" [max]="maxMm"
          (valueChange)="docs.setPage(setup().withWidth($event))" />
        <app-number-field label="สูง" unit="มม." [value]="setup().height" [digits]="3" [min]="1" [max]="maxMm"
          (valueChange)="docs.setPage(setup().withHeight($event))" />
      </div>
    </section>
    <div class="hint">คลิกวัตถุบนกระดาษเพื่อแก้ไขตำแหน่ง ขนาด และการแสดงผล · คลิกพื้นที่ว่างเพื่อกลับมาตั้งค่าเลย์เอาต์</div>
  `,
})
export class LayoutPropertiesComponent {
  protected readonly docs = inject(DocumentStore);
  protected readonly I = ICONS;
  protected readonly presets = PAGE_PRESETS;
  protected readonly maxMm = MAX_PAGE_MM;

  protected readonly setup = computed(() => {
    const d = this.docs.doc();
    return new PageSetup(d.pageType, d.pageWidth, d.pageHeight);
  });

  protected rename(ev: Event): void {
    this.docs.rename((ev.target as HTMLInputElement).value);
  }

  protected setType(ev: Event): void {
    const v = (ev.target as HTMLSelectElement).value;
    if (isPageType(v)) this.docs.setPage(this.setup().withType(v));
  }

  protected setOrientation(landscape: boolean): void {
    this.docs.setPage(this.setup().withOrientation(landscape));
  }
}
