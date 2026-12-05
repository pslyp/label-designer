import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DocumentStore } from '../../../../state/document.store';
import { ElementPropertiesComponent } from './element-properties.component';
import { LayersPanelComponent } from './layers-panel.component';
import { LayoutPropertiesComponent } from './layout-properties.component';

/**
 * แผงขวา มี 2 แท็บ
 *   คุณสมบัติ — เลือกวัตถุอยู่: แก้วัตถุ · ไม่ได้เลือก: แก้เลย์เอาต์ (ชื่อ/ชนิด/ขนาดกระดาษ)
 *   เลเยอร์   — รายการวัตถุ เลือก/ซ่อน/ล็อก
 */
@Component({
  selector: 'app-properties',
  standalone: true,
  imports: [ElementPropertiesComponent, LayoutPropertiesComponent, LayersPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tabs" role="tablist">
      <button type="button" role="tab" [attr.aria-selected]="tab() === 'props'" (click)="tab.set('props')">คุณสมบัติ</button>
      <button type="button" role="tab" [attr.aria-selected]="tab() === 'layers'" (click)="tab.set('layers')">เลเยอร์</button>
    </div>

    @if (tab() === 'props') {
      <div class="pbody">
        @if (docs.selected(); as el) {
          <app-element-properties [el]="el" />
        } @else {
          <app-layout-properties />
        }
      </div>
    } @else {
      <app-layers-panel />
    }
  `,
})
export class PropertiesPanelComponent {
  protected readonly docs = inject(DocumentStore);
  protected readonly tab = signal<'props' | 'layers'>('props');
}
