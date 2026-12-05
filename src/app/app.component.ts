import { Component, HostListener, OnInit, inject } from '@angular/core';
import { NewLayoutDialogComponent } from './dialogs/new-layout-dialog.component';
import { EmptyPageComponent } from './pages/empty/empty-page.component';
import { DesignPageComponent } from './pages/design/design-page.component';
import { PrintPreviewComponent } from './pages/print/print-preview.component';
import { DraftSyncService } from './services/draft/draft-sync.service';
import { FontService } from './services/font.service';
import { KeyboardShortcuts } from './services/keyboard-shortcuts';
import { LayoutFileCommands } from './services/layout-file.commands';
import { AppHeaderComponent } from './shell/app-header.component';
import { SyncConflictBarComponent } from './shell/sync-conflict-bar.component';
import { DocumentStore } from './state/document.store';
import { NoticeService } from './state/notice.service';
import { ViewStore } from './state/view.store';

/**
 * เปลือกของแอป — แค่ประกอบหน้าจอ (ดู app.component.html) และส่งต่อเหตุการณ์ระดับหน้าต่าง
 *   หัวเว็บ → shell/  ·  หน้า → pages/design (ออกแบบ), pages/print (ตัวอย่างก่อนพิมพ์)  ·  หน้าต่าง → dialogs/
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    AppHeaderComponent, SyncConflictBarComponent, EmptyPageComponent,
    DesignPageComponent, PrintPreviewComponent, NewLayoutDialogComponent,
  ],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit {
  protected readonly view = inject(ViewStore);
  protected readonly files = inject(LayoutFileCommands);
  protected readonly notices = inject(NoticeService);
  protected readonly docs = inject(DocumentStore);
  protected readonly sync = inject(DraftSyncService);
  private readonly shortcuts = inject(KeyboardShortcuts);
  private readonly fonts = inject(FontService);

  ngOnInit(): void {
    this.fonts.warmUp();
    void this.sync.start(); // กู้งานล่าสุด (ในเครื่อง/เซิร์ฟเวอร์) แล้วเริ่มบันทึกอัตโนมัติ
  }

  @HostListener('document:keydown', ['$event'])
  protected onKey(ev: KeyboardEvent): void {
    this.shortcuts.handle(ev);
  }

  /** เตือนก่อนปิดแท็บเฉพาะเมื่อมีงานที่ไม่ได้อยู่ทั้งในเครื่องและบนเซิร์ฟเวอร์ (ปกติงานถูกบันทึกอัตโนมัติ จึงปิดได้เลย) */
  @HostListener('window:beforeunload', ['$event'])
  protected onBeforeUnload(ev: BeforeUnloadEvent): void {
    if (this.sync.hasUnsafeChanges()) ev.preventDefault();
  }
}
