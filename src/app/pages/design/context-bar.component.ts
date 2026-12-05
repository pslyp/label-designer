import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconComponent } from '../../shared/icon.component';
import { ICONS } from '../../shared/icons';
import { DocumentStore } from '../../state/document.store';
import { ViewStore } from '../../state/view.store';

/** แถบเหนือผืนผ้าใบ: สวิตช์แสดงผล (กริด ขอบปลอดภัย ...) + คำสั่งกับวัตถุที่เลือก (นำขึ้นหน้า/ส่งไปหลัง สำเนา ลบ) — การจัดตำแหน่งอยู่ที่แผงคุณสมบัติ */
@Component({
  selector: 'app-context-bar',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <div class="ctx" role="toolbar" aria-label="ตัวเลือกพื้นที่ทำงาน">
      @for (c of chips; track c.label) {
        <button type="button" class="chip" [attr.aria-pressed]="c.on()" (click)="c.on.set(!c.on())">{{ c.label }}</button>
      }
      <div class="grow"></div>
      <button type="button" class="ibtn" title="นำขึ้นหน้า (Ctrl+])" aria-label="นำขึ้นหน้า" [disabled]="!docs.selected()" (click)="docs.reorder('forward')"><app-icon [d]="I.forward" /></button>
      <button type="button" class="ibtn" title="ส่งไปหลัง (Ctrl+[)" aria-label="ส่งไปหลัง" [disabled]="!docs.selected()" (click)="docs.reorder('backward')"><app-icon [d]="I.backward" /></button>
      <button type="button" class="ibtn" title="ทำสำเนา (Ctrl+D)" aria-label="ทำสำเนา" [disabled]="!docs.selected()" (click)="docs.duplicate()"><app-icon [d]="I.dup" /></button>
      <button type="button" class="ibtn" title="ลบ (Delete)" aria-label="ลบ" [disabled]="!docs.selected()" (click)="docs.remove()"><app-icon [d]="I.trash" /></button>
    </div>
  `,
})
export class ContextBarComponent {
  protected readonly docs = inject(DocumentStore);
  private readonly view = inject(ViewStore);
  protected readonly I = ICONS;

  protected readonly chips = [
    { on: this.view.gridOn, label: 'กริด 5 มม.' },
    { on: this.view.safeOn, label: 'ขอบปลอดภัย 2 มม.' },
    { on: this.view.snapOn, label: 'ยึดติด 0.5 มม.' },
    { on: this.view.crosshairOn, label: 'เส้นไกด์ตามเมาส์' },
  ];

}
