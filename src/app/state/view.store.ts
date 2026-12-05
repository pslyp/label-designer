import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import {
  FINE_STEP_MM, MAX_ZOOM, MIN_ZOOM, PX_PER_MM_100, SNAP_STEP_MM, clamp, round,
} from '../domain/geometry';
import { DocumentStore } from './document.store';

export type ViewMode = 'edit' | 'print';

const FIT_PADDING_PX = 56;

/**
 * ตัวเก็บ "มุมมอง" ของพื้นที่ทำงาน: ซูม/แพน/ขนาดจอ/ตำแหน่งเมาส์/ตัวเลือกแสดงผล
 * ไม่ยุ่งกับเนื้อเอกสาร (อยู่ที่ DocumentStore) — รู้แค่ขนาดกระดาษไว้ใช้จัดให้พอดีจอ
 */
@Injectable({ providedIn: 'root' })
export class ViewStore {
  private readonly docs = inject(DocumentStore);

  readonly mode = signal<ViewMode>('edit');

  // ---- ซูม/แพน (พิกัดหน้าจอของ stage)
  readonly zoomPct = signal(600);
  readonly origin = signal({ x: 40, y: 40 }); // ตำแหน่ง px ของ (0,0) มม.
  readonly viewport = signal({ w: 900, h: 600 });
  readonly cursorMm = signal<{ x: number; y: number } | null>(null);

  // ---- ตัวเลือกแสดงผล
  readonly gridOn = signal(false);
  readonly safeOn = signal(true);
  readonly snapOn = signal(true);
  readonly crosshairOn = signal(true);

  // ---- สัญญาณช่วยงาน
  /** ขอให้ canvas เปิดช่องแก้ข้อความของวัตถุ id (n ใช้แยกคำขอซ้ำ) */
  readonly textEditRequest = signal<{ id: string; n: number } | null>(null);
  /** เพิ่มทุกครั้งที่ฟอนต์โหลดเสร็จ → ให้วาดใหม่ */
  readonly fontTick = signal(0);

  readonly pxPerMm = computed(() => (this.zoomPct() / 100) * PX_PER_MM_100);
  /** ขั้นปัดค่า (มม.) ตามสวิตช์ "ยึดติด" */
  readonly snapStep = computed(() => (this.snapOn() ? SNAP_STEP_MM : FINE_STEP_MM));

  private editSeq = 0;

  constructor() {
    // กระดาษเปลี่ยนขนาด หรือโหลดเอกสารใหม่ → จัดให้พอดีจอ
    effect(
      () => {
        this.docs.pageSize();
        this.docs.loadVersion();
        untracked(() => this.fitToView());
      },
      { allowSignalWrites: true },
    );
  }

  // ============================================================ ซูม / แพน

  setViewport(w: number, h: number): void {
    this.viewport.set({ w, h });
  }

  setOrigin(x: number, y: number): void {
    this.origin.set({ x, y });
  }

  panBy(dx: number, dy: number): void {
    const o = this.origin();
    this.origin.set({ x: o.x + dx, y: o.y + dy });
  }

  fitToView(): void {
    const { w, h } = this.viewport();
    const page = this.docs.pageSize();
    const k = Math.max(
      0.1,
      Math.min((w - FIT_PADDING_PX * 2) / page.w, (h - FIT_PADDING_PX * 2) / page.h),
    );
    this.zoomPct.set(clamp(round((k / PX_PER_MM_100) * 100, 1), MIN_ZOOM, MAX_ZOOM));
    const kk = this.pxPerMm();
    this.origin.set({ x: (w - page.w * kk) / 2, y: (h - page.h * kk) / 2 });
  }

  /** ซูมโดยให้จุด (px,py) บนหน้าจออยู่ที่เดิม */
  zoomAt(factor: number, px: number, py: number): void {
    const k0 = this.pxPerMm();
    const o = this.origin();
    const mmX = (px - o.x) / k0;
    const mmY = (py - o.y) / k0;
    this.zoomPct.set(clamp(round(this.zoomPct() * factor, 1), MIN_ZOOM, MAX_ZOOM));
    const k1 = this.pxPerMm();
    this.origin.set({ x: px - mmX * k1, y: py - mmY * k1 });
  }

  zoomCenter(factor: number): void {
    const { w, h } = this.viewport();
    this.zoomAt(factor, w / 2, h / 2);
  }

  // ============================================================ สัญญาณ

  requestTextEdit(id: string): void {
    this.textEditRequest.set({ id, n: ++this.editSeq });
  }

  bumpFonts(): void {
    this.fontTick.update((n) => n + 1);
  }
}
