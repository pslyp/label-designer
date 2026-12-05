import { Injectable, signal } from '@angular/core';
import { codeFromHash, hashFor, isWorkspaceCode, newWorkspaceCode } from '../../domain/workspace-code';

const STORAGE_KEY = 'printdesk.workspace';

/**
 * พื้นที่ทำงานปัจจุบันของผู้ใช้ = รหัสลับสั้นๆ (ดู domain/workspace-code.ts)
 * ลำดับที่หารหัส: ส่วน #ws= ของ URL (เปิดจากลิงก์ที่แชร์) → ที่เคยจำไว้ในเบราว์เซอร์ → สุ่มใหม่
 * แล้วเขียนกลับลง URL ด้วย เพื่อให้คัดลอกลิงก์ไปเปิดบนเครื่องอื่นได้ทันที
 */
@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  readonly code = signal(this.resolveInitial());

  /** ลิงก์สำหรับเปิดงานเดียวกันบนเครื่องอื่น */
  shareLink(): string {
    return `${location.origin}${location.pathname}${hashFor(this.code())}`;
  }

  /** เปลี่ยนไปใช้รหัสอื่น (เช่น วางรหัสจากเครื่องอื่น) */
  use(code: string): void {
    if (!isWorkspaceCode(code)) return;
    this.remember(code);
    this.code.set(code);
  }

  private resolveInitial(): string {
    const fromUrl = codeFromHash(location.hash);
    const stored = this.readStored();
    const code = fromUrl ?? stored ?? newWorkspaceCode((b) => void crypto.getRandomValues(b as never));
    this.remember(code);
    return code;
  }

  private remember(code: string): void {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* ใช้ไม่ได้ (โหมดส่วนตัว/ปิดการเก็บข้อมูล) — ยังใช้ URL ได้ */
    }
    history.replaceState(null, '', location.pathname + location.search + hashFor(code));
  }

  private readStored(): string | null {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      return isWorkspaceCode(v) ? v : null;
    } catch {
      return null;
    }
  }
}
