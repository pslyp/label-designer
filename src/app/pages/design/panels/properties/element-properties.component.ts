import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { KIND_LABEL, LabelElement } from '../../../../domain/layout.model';
import { normalizeAngle } from '../../../../domain/rotation';
import { ColorFieldComponent } from '../../../../shared/color-field.component';
import { IconComponent } from '../../../../shared/icon.component';
import { ICONS, KIND_ICON } from '../../../../shared/icons';
import { NumberFieldComponent } from '../../../../shared/number-field.component';
import { DocumentStore } from '../../../../state/document.store';
import { ViewStore } from '../../../../state/view.store';
import { ShapeAlignmentSectionComponent } from './shape-alignment-section.component';
import { TextAlignmentSectionComponent } from './text-alignment-section.component';

type NumKey = 'x' | 'y' | 'w' | 'h' | 'rotation' | 'fontSize' | 'strokeWidth';
type StrKey = 'name' | 'text' | 'bind' | 'digits' | 'color' | 'fill' | 'stroke' | 'fontFamily';
type FlagKey = 'bold' | 'italic' | 'underline';

/** แก้คุณสมบัติของวัตถุที่เลือก — ส่วนที่แสดงขึ้นกับชนิดวัตถุ */
@Component({
  selector: 'app-element-properties',
  standalone: true,
  imports: [
    IconComponent,
    NumberFieldComponent,
    ColorFieldComponent,
    TextAlignmentSectionComponent,
    ShapeAlignmentSectionComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  templateUrl: './element-properties.component.html',
})
export class ElementPropertiesComponent {
  @Input({ required: true }) el!: LabelElement;

  protected readonly docs = inject(DocumentStore);
  private readonly view = inject(ViewStore);

  protected readonly I = ICONS;
  protected readonly KIND_ICON = KIND_ICON;
  protected readonly KIND_LABEL = KIND_LABEL;

  protected readonly bindHint = '{' + '{ชื่อคอลัมน์}' + '}';

  protected readonly formatBtns: { key: FlagKey; label: string; d: string }[] = [
    { key: 'bold', label: 'ตัวหนา', d: ICONS.bold },
    { key: 'italic', label: 'ตัวเอียง', d: ICONS.italic },
    { key: 'underline', label: 'ขีดเส้นใต้', d: ICONS.underline },
  ];
  protected setNumber(key: NumKey, value: number): void {
    this.docs.update(this.el.id, { [key]: key === 'rotation' ? normalizeAngle(value) : value } as Partial<LabelElement>);
  }

  /** หมุนเพิ่ม/ลดจากมุมปัจจุบัน (ตามเข็ม = บวก) */
  protected rotateBy(delta: number): void {
    this.setNumber('rotation', this.el.rotation + delta);
  }

  protected setString(key: StrKey, value: string): void {
    this.docs.update(this.el.id, { [key]: value } as Partial<LabelElement>);
  }

  /** ช่อง <input> ข้อความ: อ่านค่าจากอีเวนต์แล้วเก็บลงช่อง key */
  protected onText(key: StrKey, ev: Event): void {
    this.setString(key, (ev.target as HTMLInputElement).value);
  }

  protected toggleFlag(key: FlagKey): void {
    this.docs.update(this.el.id, { [key]: !this.el[key] } as Partial<LabelElement>);
  }

  protected toggleFill(): void {
    this.docs.update(this.el.id, { fill: this.el.fill === 'none' ? '#E3F1F0' : 'none' });
  }

  protected editOnCanvas(): void {
    this.view.requestTextEdit(this.el.id);
  }
}
