import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ElementKind } from '../../../domain/layout.model';
import { DRAG_KIND_MIME } from '../../../shared/dnd';
import { IconComponent } from '../../../shared/icon.component';
import { ICONS } from '../../../shared/icons';
import { DocumentStore } from '../../../state/document.store';

interface Tool {
  kind: ElementKind;
  label: string;
  title: string;
  d: string;
  /** แสดงเส้นคั่นก่อนปุ่มนี้ */
  sep?: boolean;
}

/**
 * แถบเครื่องมือซ้าย — เพิ่มวัตถุได้ 2 วิธี
 *   คลิก 1 ครั้ง           เพิ่มกลางกระดาษทันที
 *   ลากไปวางบนกระดาษ     เพิ่มตรงจุดที่วาง (ดู CanvasComponent.onDrop)
 */
@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (t of tools; track t.kind) {
      @if (t.sep) {
        <span class="tsep" aria-hidden="true"></span>
      }
      <button type="button" class="tool" draggable="true" [title]="t.title + ' (คลิกเพื่อเพิ่ม หรือลากไปวางบนกระดาษ)'"
        (dragstart)="onDragStart($event, t.kind)" (click)="docs.add(t.kind)">
        <app-icon [d]="t.d" [size]="20" />
        <span>{{ t.label }}</span>
      </button>
    }
  `,
})
export class ToolbarComponent {
  protected readonly docs = inject(DocumentStore);

  protected readonly tools: Tool[] = [
    { kind: 'text', label: 'ข้อความ', title: 'เพิ่มกล่องข้อความ', d: ICONS.text },
    { kind: 'rect', label: 'สี่เหลี่ยม', title: 'เพิ่มสี่เหลี่ยม', d: ICONS.rect, sep: true },
    { kind: 'ellipse', label: 'วงรี', title: 'เพิ่มวงรี', d: ICONS.ellipse },
    { kind: 'line', label: 'เส้น', title: 'เพิ่มเส้นตรง', d: ICONS.line },
    { kind: 'image', label: 'รูปภาพ', title: 'เพิ่มกรอบรูปภาพ/โลโก้', d: ICONS.image, sep: true },
    { kind: 'barcode', label: 'บาร์โค้ด', title: 'เพิ่มบาร์โค้ด', d: ICONS.barcode },
    { kind: 'qr', label: 'คิวอาร์', title: 'เพิ่มคิวอาร์โค้ด', d: ICONS.qr },
  ];

  protected onDragStart(ev: DragEvent, kind: ElementKind): void {
    if (!ev.dataTransfer) return;
    ev.dataTransfer.setData(DRAG_KIND_MIME, kind);
    ev.dataTransfer.effectAllowed = 'copy';
  }
}
