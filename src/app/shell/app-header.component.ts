import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SyncStatusComponent } from './sync-status.component';
import { LayoutFileCommands } from '../services/layout-file.commands';
import { IconComponent } from '../shared/icon.component';
import { ICONS } from '../shared/icons';
import { DocumentStore } from '../state/document.store';
import { ViewStore } from '../state/view.store';

/** หัวเว็บ: ชื่อเอกสาร · สลับมุมมอง · undo/redo · ปุ่มไฟล์ (ใหม่/เปิด/บันทึก) */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [IconComponent, SyncStatusComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <header class="top">
      <div class="brand">
        <span class="mark"><app-icon [d]="I.tag" /></span>
        <b>PrintDesk</b>
      </div>
      <span class="vsep" aria-hidden="true"></span>
      <div class="doc">
        @if (docs.hasDocument()) {
          <span>{{ docs.doc().name || 'ไม่มีชื่อ' }} · {{ docs.doc().pageWidth }} × {{ docs.doc().pageHeight }} มม.</span>
          <small>{{ docs.fileName() }}@if (docs.dirty()) { · ยังไม่ได้บันทึกเป็นไฟล์ }</small>
        } @else {
          <span>ยังไม่มีเลย์เอาต์</span>
          <small>กด "ใหม่" หรือเปิดไฟล์ XML เพื่อเริ่ม</small>
        }
      </div>
      <nav class="seg" aria-label="มุมมอง">
        <button type="button" [disabled]="!docs.hasDocument()" [attr.aria-pressed]="view.mode() === 'edit'" (click)="view.mode.set('edit')">ออกแบบ</button>
        <button type="button" [disabled]="!docs.hasDocument()" [attr.aria-pressed]="view.mode() === 'print'" (click)="view.mode.set('print')">ตัวอย่างก่อนพิมพ์</button>
      </nav>
      <div class="grow"></div>

      <app-sync-status />

      <button type="button" class="btn" (click)="files.requestNew()"><app-icon [d]="I.fileNew" [size]="16" />ใหม่</button>
      <button type="button" class="btn" [disabled]="files.busy()" (click)="files.open()"><app-icon [d]="I.folder" [size]="16" />เปิดไฟล์ XML</button>
      <button type="button" class="btn primary" [disabled]="files.busy() || !docs.hasDocument()" title="บันทึกทับไฟล์เดิม (Ctrl+S)" (click)="files.save(false)"><app-icon [d]="I.save" [size]="16" />บันทึก</button>
      <button type="button" class="btn" [disabled]="files.busy() || !docs.hasDocument()" title="บันทึกเป็นไฟล์ใหม่ (Ctrl+Shift+S)" (click)="files.save(true)">บันทึกเป็น…</button>
    </header>
  `,
})
export class AppHeaderComponent {
  protected readonly docs = inject(DocumentStore);
  protected readonly view = inject(ViewStore);
  protected readonly files = inject(LayoutFileCommands);
  protected readonly I = ICONS;
}
