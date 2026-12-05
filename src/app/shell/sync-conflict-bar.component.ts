import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DraftSyncService } from '../services/draft/draft-sync.service';

/** แถบแจ้งเมื่อมีเครื่องอื่นบันทึกชนกับเครื่องนี้ — ให้เลือกว่าจะเอาฉบับไหน */
@Component({
  selector: 'app-sync-conflict-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    @if (sync.conflict(); as server) {
      <div class="sync-bar" role="alert">
        <p>
          มีเครื่องอื่นแก้งานนี้ไปก่อน (ฉบับของเครื่องนั้นมี {{ server.layout?.elements?.length ?? 0 }} วัตถุ)
          ต้องเลือกฉบับที่จะใช้ต่อ — ระหว่างนี้งานของเครื่องนี้ยังเก็บอยู่ในเครื่อง
        </p>
        <button type="button" class="btn" (click)="sync.useTheirs()">ใช้ฉบับของเครื่องอื่น</button>
        <button type="button" class="btn primary" (click)="sync.keepMine()">คงฉบับเครื่องนี้ (ทับ)</button>
      </div>
    }
  `,
})
export class SyncConflictBarComponent {
  protected readonly sync = inject(DraftSyncService);
}
