import { NgZone } from '@angular/core';
import Konva from 'konva';
import { ACCENT } from '../../../domain/layout.model';
import { ViewStore } from '../../../state/view.store';

/**
 * ติดตามเมาส์บนผืนผ้าใบ: วาดเส้นไกด์ตัดแนวเมาส์ และส่งตำแหน่ง (มม.) ให้ไม้บรรทัดผ่าน ViewStore.cursorMm
 * ส่งตำแหน่งอย่างมากหนึ่งครั้งต่อเฟรม
 */
export class PointerTracker {
  private readonly vGuide = this.createGuide();
  private readonly hGuide = this.createGuide();
  private pointer = { x: 0, y: 0 };
  private raf = 0;

  constructor(
    private readonly stage: Konva.Stage,
    private readonly uiLayer: Konva.Layer,
    private readonly view: ViewStore,
    private readonly zone: NgZone,
  ) {
    this.uiLayer.add(this.vGuide, this.hGuide);
    this.stage.on('mousemove', () => this.onMove());
    this.stage.on('mouseleave', () => this.onLeave());
  }

  hideGuides(): void {
    this.vGuide.visible(false);
    this.hGuide.visible(false);
    this.uiLayer.batchDraw();
  }

  dispose(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
  }

  private onMove(): void {
    const p = this.stage.getPointerPosition();
    if (!p) return;
    this.pointer = { x: p.x, y: p.y };

    if (this.view.crosshairOn()) {
      this.vGuide.points([p.x, 0, p.x, this.stage.height()]);
      this.hGuide.points([0, p.y, this.stage.width(), p.y]);
      this.vGuide.visible(true);
      this.hGuide.visible(true);
      this.uiLayer.batchDraw();
    }

    if (!this.raf) {
      this.raf = requestAnimationFrame(() => {
        this.raf = 0;
        const k = this.view.pxPerMm();
        const o = this.view.origin();
        this.zone.run(() =>
          this.view.cursorMm.set({ x: (this.pointer.x - o.x) / k, y: (this.pointer.y - o.y) / k }),
        );
      });
    }
  }

  private onLeave(): void {
    this.hideGuides();
    this.zone.run(() => this.view.cursorMm.set(null));
  }

  private createGuide(): Konva.Line {
    return new Konva.Line({
      points: [0, 0, 0, 0],
      stroke: ACCENT,
      strokeWidth: 1,
      dash: [4, 4],
      opacity: 0.55,
      listening: false,
      visible: false,
    });
  }
}
