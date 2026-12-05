import { NgZone } from '@angular/core';
import Konva from 'konva';
import { isTypingTarget } from '../../../shared/dom-utils';
import { ViewStore } from '../../../state/view.store';

/**
 * การเคลื่อนมุมมองของผืนผ้าใบ: ล้อเมาส์ (เลื่อน / Ctrl+ล้อ = ซูม), แพนด้วยปุ่มกลางหรือ Space+ลาก,
 * และปรับขนาด stage ตามกรอบที่ครอบอยู่
 * ผลทั้งหมดเขียนลง ViewStore — คลาสนี้ไม่วาดอะไรเอง
 */
export class ViewportController {
  /** กำลังกด Space อยู่ (โหมดแพน) */
  spaceDown = false;

  private panning: { sx: number; sy: number; ox: number; oy: number } | null = null;
  private resizeObserver?: ResizeObserver;
  private fittedOnce = false;
  private readonly cleanup: (() => void)[] = [];

  constructor(
    private readonly host: HTMLElement,
    private readonly stage: Konva.Stage,
    private readonly view: ViewStore,
    private readonly zone: NgZone,
    /** เรียกครั้งเดียวเมื่อรู้ขนาดจริงของจอครั้งแรก (ไว้จัดกระดาษให้พอดีจอ) */
    private readonly onFirstLayout: () => void,
  ) {
    this.listenWheel();
    this.listenPan();
    this.listenSpaceKey();
    this.observeSize();
  }

  dispose(): void {
    this.resizeObserver?.disconnect();
    this.cleanup.forEach((f) => f());
  }

  // ---- ล้อเมาส์: Ctrl/⌘ = ซูมที่ตำแหน่งเมาส์, Shift = เลื่อนแนวนอน, อื่นๆ = เลื่อน
  private listenWheel(): void {
    const onWheel = (ev: WheelEvent): void => {
      ev.preventDefault();
      const r = this.host.getBoundingClientRect();
      const px = ev.clientX - r.left;
      const py = ev.clientY - r.top;
      this.zone.run(() => {
        if (ev.ctrlKey || ev.metaKey) this.view.zoomAt(Math.exp(-ev.deltaY * 0.0015), px, py);
        else if (ev.shiftKey) this.view.panBy(-ev.deltaY, 0);
        else this.view.panBy(-ev.deltaX, -ev.deltaY);
      });
    };
    this.host.addEventListener('wheel', onWheel, { passive: false });
    this.cleanup.push(() => this.host.removeEventListener('wheel', onWheel));
  }

  // ---- แพน: ปุ่มกลาง หรือ Space + ลาก (ดักก่อน Konva ด้วย capture)
  private listenPan(): void {
    const onDown = (ev: MouseEvent): void => {
      if (ev.button !== 1 && !(ev.button === 0 && this.spaceDown)) return;
      ev.preventDefault();
      ev.stopPropagation();
      const o = this.view.origin();
      this.panning = { sx: ev.clientX, sy: ev.clientY, ox: o.x, oy: o.y };
      this.host.style.cursor = 'grabbing';
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    };
    const onMove = (ev: MouseEvent): void => {
      const p = this.panning;
      if (!p) return;
      this.zone.run(() => this.view.setOrigin(p.ox + ev.clientX - p.sx, p.oy + ev.clientY - p.sy));
    };
    const onUp = (): void => {
      this.panning = null;
      this.host.style.cursor = this.spaceDown ? 'grab' : '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    this.host.addEventListener('mousedown', onDown, true);
    this.cleanup.push(() => {
      this.host.removeEventListener('mousedown', onDown, true);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    });
  }

  private listenSpaceKey(): void {
    const onKeyDown = (ev: KeyboardEvent): void => {
      if (ev.code !== 'Space' || isTypingTarget(ev.target) || (ev.target as HTMLElement | null)?.tagName === 'BUTTON') return;
      ev.preventDefault();
      if (!this.spaceDown) {
        this.spaceDown = true;
        this.host.style.cursor = 'grab';
      }
    };
    const onKeyUp = (ev: KeyboardEvent): void => {
      if (ev.code !== 'Space') return;
      this.spaceDown = false;
      if (!this.panning) this.host.style.cursor = '';
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    this.cleanup.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });
  }

  // ---- ขนาดกรอบเปลี่ยน → ปรับ stage และบอก ViewStore
  private observeSize(): void {
    this.resizeObserver = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      const w = Math.max(50, Math.floor(r.width));
      const h = Math.max(50, Math.floor(r.height));
      this.zone.run(() => {
        this.stage.size({ width: w, height: h });
        this.view.setViewport(w, h);
        if (!this.fittedOnce) {
          this.fittedOnce = true;
          this.onFirstLayout();
        }
      });
    });
    this.resizeObserver.observe(this.host);
  }
}
