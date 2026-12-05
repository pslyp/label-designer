import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

/** ช่องเลือกสี (ป้าย + ตัวเลือกสี + ข้อความรหัสสี) — ส่ง #rrggbb ออกทาง valueChange */
@Component({
  selector: 'app-color-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <label class="fld"><span>{{ label }}</span>
      <span class="colorrow"><input type="color" [value]="value" (change)="onChange($event)" /><span>{{ text }}</span></span></label>
  `,
})
export class ColorFieldComponent {
  @Input({ required: true }) label = '';
  /** สีที่แสดงในตัวเลือก */
  @Input() value = '#000000';
  /** ข้อความข้างตัวเลือก (เช่น รหัสสีตัวพิมพ์ใหญ่ หรือ "ไม่มี") */
  @Input() text = '';
  @Output() readonly valueChange = new EventEmitter<string>();

  protected onChange(ev: Event): void {
    this.valueChange.emit((ev.target as HTMLInputElement).value);
  }
}
