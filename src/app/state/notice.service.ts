import { Injectable, signal } from '@angular/core';

export interface Notice {
  kind: 'ok' | 'error' | 'info';
  text: string;
}

/** ข้อความแจ้งผู้ใช้ที่แถบใต้หัวเว็บ (หายเองหลังไม่กี่วินาที) */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  readonly notice = signal<Notice | null>(null);

  private timer: ReturnType<typeof setTimeout> | undefined;

  show(kind: Notice['kind'], text: string): void {
    this.notice.set({ kind, text });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.notice.set(null), kind === 'error' ? 9000 : 4500);
  }
}
