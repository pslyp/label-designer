import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { IconComponent } from '../../../../shared/icon.component';
import { ICONS, KIND_ICON } from '../../../../shared/icons';
import { DocumentStore } from '../../../../state/document.store';

/** รายการวัตถุเรียงจากบนลงล่าง (ตัวบนสุดคือชั้นบนสุด) */
@Component({
  selector: 'app-layers-panel',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <ul class="layers">
      @for (e of layers(); track e.id) {
        <li>
          <button type="button" class="lrow" [class.dim]="e.hidden" [attr.aria-pressed]="e.id === docs.selectedId()"
            (click)="docs.select(e.id)">
            <app-icon [d]="KIND_ICON[e.type]" />
            <span>{{ e.name }}</span>
          </button>
          <button type="button" class="ibtn" [attr.aria-label]="(e.hidden ? 'แสดง ' : 'ซ่อน ') + e.name"
            (click)="docs.toggle(e.id, 'hidden')"><app-icon [d]="e.hidden ? I.eyeOff : I.eye" [size]="16" /></button>
          <button type="button" class="ibtn" [attr.aria-label]="'ล็อก ' + e.name" [attr.aria-pressed]="e.locked"
            (click)="docs.toggle(e.id, 'locked')"><app-icon [d]="I.lock" [size]="16" /></button>
        </li>
      } @empty {
        <li class="hint">ยังไม่มีวัตถุบนฉลาก</li>
      }
    </ul>
  `,
})
export class LayersPanelComponent {
  protected readonly docs = inject(DocumentStore);
  protected readonly I = ICONS;
  protected readonly KIND_ICON = KIND_ICON;

  protected readonly layers = computed(() => [...this.docs.doc().elements].reverse());
}
