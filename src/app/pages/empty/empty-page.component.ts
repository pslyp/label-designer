import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { LayoutFileCommands } from '../../services/layout-file.commands';
import { IconComponent } from '../../shared/icon.component';
import { ICONS } from '../../shared/icons';

/** หน้าเริ่มต้นตอนยังไม่มีเลย์เอาต์: ให้เลือก "สร้างใหม่" หรือ "เปิดไฟล์ XML" (สไตล์อยู่ styles/empty-page.css) */
@Component({
  selector: 'app-empty-page',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './styles/empty-page.css',
  encapsulation: ViewEncapsulation.None,
  template: `
    <section class="empty">
      <div class="empty-card">
        <span class="empty-mark"><app-icon [d]="I.tag" [size]="24" /></span>
        <h1>ยังไม่มีเลย์เอาต์</h1>
        <p>เริ่มจากสร้างเลย์เอาต์ใหม่ หรือเปิดไฟล์ XML ที่มีอยู่ — งานที่ทำจะถูกบันทึกอัตโนมัติ ปิดหน้าจอแล้วกลับมาทำต่อได้</p>
        <div class="empty-actions">
          <button type="button" class="btn primary" (click)="files.requestNew()"><app-icon [d]="I.fileNew" [size]="16" />สร้างเลย์เอาต์ใหม่</button>
          <button type="button" class="btn" [disabled]="files.busy()" (click)="files.open()"><app-icon [d]="I.folder" [size]="16" />เปิดไฟล์ XML</button>
        </div>
      </div>
    </section>
  `,
})
export class EmptyPageComponent {
  protected readonly files = inject(LayoutFileCommands);
  protected readonly I = ICONS;
}
