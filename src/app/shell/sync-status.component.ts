import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { WorkspaceDialogComponent } from '../dialogs/workspace-dialog.component';
import { DraftSyncService } from '../services/draft/draft-sync.service';
import { UploadStatus } from '../services/draft/draft-uploader';

const LABEL: Record<UploadStatus, string> = {
  idle: 'บันทึกอัตโนมัติ',
  saving: 'กำลังบันทึก…',
  saved: 'บันทึกอัตโนมัติแล้ว',
  offline: 'ออฟไลน์ · เก็บในเครื่องแล้ว',
  error: 'ส่งขึ้นเซิร์ฟเวอร์ไม่สำเร็จ · เก็บในเครื่องแล้ว',
  conflict: 'ขัดแย้งกับอีกเครื่อง',
};

/** ป้ายสถานะบันทึกอัตโนมัติในหัวเว็บ — คลิกเพื่อเปิดหน้าต่างทำงานต่อบนเครื่องอื่น */
@Component({
  selector: 'app-sync-status',
  standalone: true,
  imports: [WorkspaceDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <button type="button" class="sync" [attr.data-state]="sync.status()" [title]="'ทำงานต่อบนเครื่องอื่น'" (click)="dialogOpen.set(true)">
      <span class="dot" aria-hidden="true"></span>{{ text() }}
    </button>
    @if (dialogOpen()) {
      <app-workspace-dialog (closed)="dialogOpen.set(false)" (joined)="join($event)" />
    }
  `,
})
export class SyncStatusComponent {
  protected readonly sync = inject(DraftSyncService);
  protected readonly dialogOpen = signal(false);

  protected readonly text = computed(() => {
    const status = this.sync.status();
    const at = this.sync.lastSavedAt();
    if (status === 'saved' && at) {
      return `${LABEL.saved} ${at.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`;
    }
    return LABEL[status];
  });

  protected join(code: string): void {
    this.dialogOpen.set(false);
    void this.sync.switchWorkspace(code);
  }
}
