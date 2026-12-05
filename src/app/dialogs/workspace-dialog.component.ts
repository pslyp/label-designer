import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Output, ViewChild, inject, signal,
} from '@angular/core';
import { parseWorkspaceInput } from '../domain/workspace-code';
import { WorkspaceService } from '../services/draft/workspace.service';
import { NoticeService } from '../state/notice.service';

/**
 * หน้าต่าง "ทำงานต่อบนเครื่องอื่น": แสดงลิงก์ของพื้นที่ทำงานนี้ (คัดลอกไปเปิดบนเครื่องอื่น)
 * และช่องวางลิงก์/รหัสจากเครื่องอื่นเพื่อสลับมาทำงานนั้น
 * (รหัสคือกุญแจ — ใครมีลิงก์ก็เปิดงานเดียวกันได้ ไม่มีระบบล็อกอิน)
 */
@Component({
  selector: 'app-workspace-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="dlg" aria-labelledby="ws-title" (cancel)="onCancel($event)" (click)="onBackdrop($event)">
      <div class="dlg-body ws-body">
        <h2 id="ws-title">ทำงานต่อบนเครื่องอื่น</h2>

        <p>เปิดลิงก์นี้บนเครื่องอื่น จะได้งานล่าสุดเดียวกัน (ใครมีลิงก์นี้ก็เปิดงานของคุณได้ จึงอย่าแชร์ให้คนที่ไม่ไว้ใจ)</p>
        <div class="ws-row">
          <input readonly [value]="link" aria-label="ลิงก์พื้นที่ทำงาน" (focus)="$any($event.target).select()" />
          <button type="button" class="btn" (click)="copy()">คัดลอก</button>
        </div>

        <p>มีลิงก์หรือรหัสจากเครื่องอื่น? วางตรงนี้เพื่อสลับมาใช้งานนั้น (งานของพื้นที่นี้ยังอยู่ ไม่หาย)</p>
        <div class="ws-row">
          <input #joinInput placeholder="วางลิงก์หรือรหัส" aria-label="ลิงก์หรือรหัสจากเครื่องอื่น" (input)="error.set(null)" />
          <button type="button" class="btn primary" (click)="join(joinInput.value)">เปิด</button>
        </div>
        @if (error(); as e) {
          <p class="dlg-err" role="alert">{{ e }}</p>
        }

        <div class="dlg-actions"><button type="button" class="btn" (click)="closed.emit()">ปิด</button></div>
      </div>
    </dialog>
  `,
})
export class WorkspaceDialogComponent implements AfterViewInit {
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly joined = new EventEmitter<string>();

  @ViewChild('dlg', { static: true }) private dlg!: ElementRef<HTMLDialogElement>;

  private readonly workspace = inject(WorkspaceService);
  private readonly notices = inject(NoticeService);

  protected readonly error = signal<string | null>(null);
  protected readonly link = this.workspace.shareLink();

  ngAfterViewInit(): void {
    this.dlg.nativeElement.showModal();
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.link);
      this.notices.show('ok', 'คัดลอกลิงก์แล้ว');
    } catch {
      this.notices.show('error', 'คัดลอกอัตโนมัติไม่ได้ — คลิกที่ช่องลิงก์แล้วกด Ctrl+C');
    }
  }

  protected join(input: string): void {
    const code = parseWorkspaceInput(input);
    if (!code) {
      this.error.set('ลิงก์หรือรหัสไม่ถูกต้อง');
      return;
    }
    if (code === this.workspace.code()) {
      this.closed.emit();
      return;
    }
    if (!window.confirm('สลับไปพื้นที่ทำงานอื่น? งานปัจจุบันยังเก็บอยู่ภายใต้ลิงก์เดิม')) return;
    this.joined.emit(code);
  }

  protected onCancel(ev: Event): void {
    ev.preventDefault();
    this.closed.emit();
  }

  protected onBackdrop(ev: MouseEvent): void {
    if (ev.target === this.dlg.nativeElement) this.closed.emit();
  }
}
