import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/** ไอคอนเส้น 24×24 — ส่ง path ของไอคอนจาก ICONS เข้ามาที่ [d] */
@Component({
  selector: 'app-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 24 24" [attr.width]="size" [attr.height]="size" fill="none"
    stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true"><path [attr.d]="d" /></svg>`,
  styles: [':host{display:inline-flex;flex:none}'],
})
export class IconComponent {
  @Input({ required: true }) d = '';
  @Input() size = 18;
}
