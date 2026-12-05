import { Injectable } from '@angular/core';
import { LocalDraft } from '../../domain/draft';
import { normalizeLayout } from '../../domain/element-factory';

const KEY_PREFIX = 'printdesk.draft.v1:';

/**
 * สำเนาฉบับร่างในเบราว์เซอร์ (localStorage) — เขียนทุกครั้งที่แก้ จึงรอดทั้งเน็ตหลุด รีเฟรช และปิดแท็บ
 * แยกตามรหัสพื้นที่ทำงาน การเข้าถึง storage ทุกครั้งครอบ try/catch (โหมดส่วนตัว/โควตาเต็มอาจ throw)
 */
@Injectable({ providedIn: 'root' })
export class LocalDraftStore {
  /** การเขียนครั้งล่าสุดสำเร็จหรือไม่ — false = งานล่าสุดไม่ได้อยู่ในเครื่อง */
  private ok = true;

  get isWorking(): boolean {
    return this.ok;
  }

  read(code: string): LocalDraft | null {
    try {
      const text = localStorage.getItem(KEY_PREFIX + code);
      if (!text) return null;
      const r = JSON.parse(text) as Partial<LocalDraft> | null;
      if (!r || typeof r !== 'object' || typeof r.baseRevision !== 'number') return null;
      return {
        layout: r.layout && typeof r.layout === 'object' ? normalizeLayout(r.layout) : null,
        fileName: typeof r.fileName === 'string' ? r.fileName : '',
        dirty: r.dirty === true,
        baseRevision: r.baseRevision,
        unsynced: r.unsynced !== false,
      };
    } catch {
      return null; // ข้อมูลเสีย — เหมือนไม่มี
    }
  }

  write(code: string, draft: LocalDraft): void {
    try {
      localStorage.setItem(KEY_PREFIX + code, JSON.stringify(draft));
      this.ok = true;
    } catch {
      this.ok = false;
    }
  }
}
