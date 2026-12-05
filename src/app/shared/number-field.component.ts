import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { round } from '../domain/geometry';

/**
 * ช่องกรอกตัวเลขพร้อมป้ายและหน่วย — ใช้ซ้ำทุกที่ที่กรอกตัวเลข
 * ตอนกรอกเสร็จ (change): ปัดเป็นจำนวนเต็มถ้า integer, บีบให้อยู่ใน min–max (ถ้า clampToRange),
 * แล้วส่งค่าออกทาง valueChange · ถ้าไม่ใช่ตัวเลข คืนค่าที่แสดงเดิม
 */
@Component({
  selector: 'app-number-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <label class="fld"><span>{{ label }}</span>
      <span class="inp"><input type="number" [attr.step]="step" [attr.min]="min" [attr.max]="max"
        [value]="shown" (change)="onChange($event)" /><i>{{ unit }}</i></span></label>
  `,
})
export class NumberFieldComponent {
  @Input({ required: true }) label = '';
  @Input() unit = '';
  @Input() value: number | undefined;
  @Input() step = 0.1;
  @Input() min: number | undefined;
  @Input() max: number | undefined;
  /** จำนวนทศนิยมที่แสดง */
  @Input() digits = 1;
  @Input() integer = false;
  /** false = ไม่บีบค่า ส่งตามที่กรอก (ผู้ใช้ตรวจเองและแสดงข้อผิดพลาด) */
  @Input() clampToRange = true;
  @Output() readonly valueChange = new EventEmitter<number>();

  protected get shown(): string {
    return this.format(this.value);
  }

  protected onChange(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    let v = parseFloat(input.value);
    if (!Number.isFinite(v)) {
      input.value = this.shown;
      return;
    }
    if (this.integer) v = Math.round(v);
    if (this.clampToRange) {
      if (this.min !== undefined && v < this.min) v = this.min;
      if (this.max !== undefined && v > this.max) v = this.max;
    }
    this.valueChange.emit(v);
    input.value = this.format(v);
  }

  private format(v: number | undefined): string {
    return v === undefined ? '' : String(round(v, this.digits));
  }
}
