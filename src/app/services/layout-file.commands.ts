import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { NewLayoutOptions } from '../domain/layout.model';
import { DocumentStore } from '../state/document.store';
import { NoticeService } from '../state/notice.service';
import { ViewStore } from '../state/view.store';
import { FileIoService } from './file/file-io.service';
import { LayoutApiService } from './layout-api.service';

const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/**
 * งานระดับ "ไฟล์" ที่ผู้ใช้สั่งจากปุ่ม/คีย์ลัด: ใหม่ · เปิด · บันทึก
 * ประสานงาน API + ไฟล์บนเครื่อง + เอกสาร + ข้อความแจ้งเตือน
 */
@Injectable({ providedIn: 'root' })
export class LayoutFileCommands {
  private readonly docs = inject(DocumentStore);
  private readonly view = inject(ViewStore);
  private readonly notices = inject(NoticeService);
  private readonly api = inject(LayoutApiService);
  private readonly io = inject(FileIoService);

  /** กำลังเปิด/บันทึกอยู่ (กันกดซ้ำ) */
  readonly busy = signal(false);
  /** หน้าต่าง "สร้างเลย์เอาต์ใหม่" เปิดอยู่หรือไม่ */
  readonly newDialogOpen = signal(false);

  // ---- ใหม่ -------------------------------------------------------------

  requestNew(): void {
    if (this.docs.dirty() && !window.confirm('งานนี้ยังไม่ได้บันทึกเป็นไฟล์ XML และฉบับร่างปัจจุบันจะถูกแทนที่ ต้องการสร้างเลย์เอาต์ใหม่หรือไม่?')) return;
    this.newDialogOpen.set(true);
  }

  cancelNew(): void {
    this.newDialogOpen.set(false);
  }

  createNew(options: NewLayoutOptions): void {
    this.newDialogOpen.set(false);
    this.io.forget();
    // ชื่อไฟล์เริ่มต้นจากชื่อเลย์เอาต์ (ตัดอักขระที่ใช้ในชื่อไฟล์ไม่ได้)
    const base = options.name.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'layout';
    this.docs.createDocument(options, `${base}.xml`);
    this.view.mode.set('edit');
    this.notices.show('info', 'สร้างเลย์เอาต์ใหม่แล้ว · คลิกพื้นที่ว่างบนกระดาษเพื่อปรับชื่อ/ชนิด/ขนาดภายหลัง');
  }

  // ---- เปิด -------------------------------------------------------------

  async open(): Promise<void> {
    await this.runExclusive(async () => {
      try {
        const file = await this.io.open();
        if (!file) return;
        const doc = await firstValueFrom(this.api.parse(file.text));
        if (this.docs.dirty() && !window.confirm('งานปัจจุบันยังไม่ได้บันทึกเป็นไฟล์ XML และฉบับร่างจะถูกแทนที่ ต้องการเปิดไฟล์นี้หรือไม่?')) {
          this.io.forget();
          return;
        }
        this.docs.load(doc, file.name);
        this.view.mode.set('edit');
        this.notices.show('ok', `เปิด ${file.name} แล้ว · ${doc.elements.length} วัตถุ`);
      } catch (e) {
        this.io.forget();
        this.notices.show('error', `เปิดไฟล์ไม่สำเร็จ: ${errText(e)}`);
      }
    });
  }

  // ---- บันทึก -----------------------------------------------------------

  /** asNew=true = "บันทึกเป็น…" (เลือกที่เก็บใหม่) */
  async save(asNew: boolean): Promise<void> {
    if (!this.docs.hasDocument()) return;
    await this.runExclusive(async () => {
      try {
        const xml = await firstValueFrom(this.api.serialize(this.docs.doc()));
        const result = await this.io.save(xml, this.docs.fileName(), asNew);
        if (!result) return; // ผู้ใช้ยกเลิก
        this.docs.markSaved(result.name);
        this.notices.show(
          'ok',
          result.inPlace
            ? `บันทึกลง ${result.name} แล้ว`
            : `เบราว์เซอร์นี้เขียนทับไฟล์เดิมไม่ได้ จึงดาวน์โหลด ${result.name} ให้ใหม่ (ใช้ Chrome/Edge เพื่อบันทึกทับไฟล์เดิม)`,
        );
      } catch (e) {
        this.notices.show('error', `บันทึกไม่สำเร็จ: ${errText(e)}`);
      }
    });
  }

  /** ทำงานทีละอย่าง: ถ้ามีงานค้างอยู่ ไม่ทำซ้ำ */
  private async runExclusive(work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await work();
    } finally {
      this.busy.set(false);
    }
  }
}
