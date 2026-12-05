import { boundsOf } from '../../../domain/rotation';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DocumentStore } from '../../../state/document.store';
import { ViewStore } from '../../../state/view.store';
import { RulerPainter, RulerState } from './ruler-painter';

/**
 * ไม้บรรทัด (มม.) หนึ่งแกน วาดด้วย <canvas> ตามซูม/แพนของพื้นที่ทำงาน
 * คอมโพเนนต์นี้แค่รวบรวมข้อมูลจาก store แล้วให้ RulerPainter วาด
 */
@Component({
  selector: 'app-ruler',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<canvas #cv></canvas>',
  styles: [
    ':host{display:block;position:relative;overflow:hidden;min-width:0;min-height:0}',
    'canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}',
  ],
})
export class RulerComponent implements AfterViewInit, OnDestroy {
  @Input() orientation: 'h' | 'v' = 'h';
  @ViewChild('cv', { static: true }) private canvasRef!: ElementRef<HTMLCanvasElement>;

  private readonly docs = inject(DocumentStore);
  private readonly view = inject(ViewStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private readonly size = signal({ w: 0, h: 0 });
  private resizeObserver?: ResizeObserver;

  constructor() {
    effect(() => this.draw());
  }

  ngAfterViewInit(): void {
    const measure = (): void => {
      const r = this.host.nativeElement.getBoundingClientRect();
      this.zone.run(() => this.size.set({ w: Math.round(r.width), h: Math.round(r.height) }));
    };
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(measure);
      this.resizeObserver.observe(this.host.nativeElement);
    });
    measure();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  private draw(): void {
    const { w, h } = this.size();
    const state = this.collectState(w, h);
    if (!w || !h) return;

    const canvas = this.canvasRef.nativeElement;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    new RulerPainter(ctx).paint(state);
  }

  /** อ่านค่าจาก store (ที่นี่เป็นที่เดียวที่ effect ผูกกับ signal) */
  private collectState(width: number, height: number): RulerState {
    const horizontal = this.orientation === 'h';
    const origin = this.view.origin();
    const cursor = this.view.cursorMm();
    const sel = this.docs.selected();
    const page = this.docs.pageSize();

    return {
      horizontal,
      width,
      height,
      pxPerMm: this.view.pxPerMm(),
      origin: horizontal ? origin.x : origin.y,
      pageMm: horizontal ? page.w : page.h,
      selection:
        sel && !sel.hidden
          ? ((b) => ({ start: horizontal ? b.x : b.y, size: horizontal ? b.w : b.h }))(boundsOf(sel))
          : null,
      cursorMm: cursor ? (horizontal ? cursor.x : cursor.y) : null,
    };
  }
}
