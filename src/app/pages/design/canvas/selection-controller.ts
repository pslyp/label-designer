import { NgZone } from '@angular/core';
import Konva from 'konva';
import { round, snapMm } from '../../../domain/geometry';
import { ACCENT, LabelElement } from '../../../domain/layout.model';
import { Point, cornerOf, lineBoxFrom, lineEndpoints, snapAngle } from '../../../domain/rotation';
import { elementNodeFactory } from '../../../rendering/element-node-factory';
import { DocumentStore } from '../../../state/document.store';
import { ViewStore } from '../../../state/view.store';

const ALL_ANCHORS = [
  'top-left', 'top-center', 'top-right', 'middle-left', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
];
const MIN_SIZE_MM = 0.5;
const ROTATION_SNAPS = [0, 45, 90, 135, 180, 225, 270, 315];
const LINE_SNAP_DEG = 15;
const HANDLE_RADIUS_PX = 6;

interface TransformBox {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

/**
 * ตัวจับของวัตถุที่เลือก
 *   วัตถุทั่วไป → กรอบ Konva.Transformer: ลากมุม/ขอบปรับขนาด + จุดหมุนเหนือกรอบ (ปัดที่ 0/45/90…° เมื่อใกล้)
 *   เส้น        → จุดจับ 2 จุดที่ปลายเส้น ลากปลายไหนก็ได้ทุกทิศทาง = เส้นเฉียง (กด Shift = ปัดมุมทีละ 15°)
 *                  (เส้นเฉียงคือ "กล่องบางๆ ที่หมุน" — ดู domain/rotation.ts)
 */
export class SelectionController {
  private readonly transformer: Konva.Transformer;
  private readonly handles: [Konva.Circle, Konva.Circle];

  constructor(
    private readonly uiLayer: Konva.Layer,
    private readonly docs: DocumentStore,
    private readonly view: ViewStore,
    private readonly zone: NgZone,
  ) {
    this.transformer = new Konva.Transformer({
      rotateEnabled: true,
      rotationSnaps: ROTATION_SNAPS,
      rotateAnchorOffset: 22,
      keepRatio: false,
      flipEnabled: false,
      anchorSize: 9,
      anchorCornerRadius: 1,
      anchorStroke: ACCENT,
      anchorStrokeWidth: 1.5,
      anchorFill: '#ffffff',
      borderStroke: ACCENT,
      borderStrokeWidth: 1.5,
      enabledAnchors: ALL_ANCHORS,
      boundBoxFunc: (oldBox: TransformBox, newBox: TransformBox) => this.limitSize(oldBox, newBox),
    });
    this.handles = [this.createHandle(0), this.createHandle(1)];
    this.uiLayer.add(this.transformer, ...this.handles);
  }

  /** ครอบวัตถุที่เลือก (null = ไม่ครอบอะไร) — ล็อก: ไม่มีจุดจับ/หมุน */
  show(el: LabelElement | null, node: Konva.Group | undefined): void {
    this.hideHandles();
    if (el && node && !el.hidden) {
      if (el.type === 'line') {
        this.transformer.nodes([]);
        this.showLineHandles(el, node);
      } else {
        this.transformer.enabledAnchors(el.locked ? [] : ALL_ANCHORS);
        this.transformer.rotateEnabled(!el.locked);
        this.transformer.borderDash(el.locked ? [4, 3] : []);
        this.transformer.nodes([node]);
      }
    } else {
      this.transformer.nodes([]);
    }
    this.uiLayer.batchDraw();
  }

  /** เลิกครอบ (ไม่วาดซ้ำ — ผู้เรียกวาดเอง) */
  clear(): void {
    this.transformer.nodes([]);
    this.hideHandles();
  }

  /** กันดึงจนเล็กกว่า 0.5 มม. */
  private limitSize(oldBox: TransformBox, newBox: TransformBox): TransformBox {
    const minPx = MIN_SIZE_MM * this.view.pxPerMm();
    return newBox.width < minPx || newBox.height < minPx ? oldBox : newBox;
  }

  // ====================================================== จุดจับปลายเส้น

  private hideHandles(): void {
    this.handles.forEach((h) => h.visible(false));
  }

  private showLineHandles(el: LabelElement, node: Konva.Group): void {
    const ends = lineEndpoints(el);
    this.handles.forEach((h, i) => {
      h.position(this.toPx(ends[i]));
      h.draggable(!el.locked);
      h.opacity(el.locked ? 0.5 : 1);
      h.visible(true);
    });
    // ลากทั้งเส้น (ย้าย) → ซ่อนจุดจับระหว่างลาก แล้วโผล่ใหม่ตอนวาดใหม่หลังปล่อย
    node.off('dragstart.handles');
    node.on('dragstart.handles', () => {
      this.hideHandles();
      this.uiLayer.batchDraw();
    });
  }

  /**
   * จุดจับปลายเส้น index (0/1): ระหว่างลาก ปลายอีกด้านอยู่กับที่ และโหนดเส้นอัปเดตสดๆ
   * ปล่อยแล้วบันทึก x/y/w/rotation ลงเอกสารครั้งเดียว (undo ได้ในครั้งเดียว)
   */
  private createHandle(index: 0 | 1): Konva.Circle {
    const handle = new Konva.Circle({
      radius: HANDLE_RADIUS_PX,
      fill: '#ffffff',
      stroke: ACCENT,
      strokeWidth: 1.5,
      hitStrokeWidth: 10,
      draggable: true,
      visible: false,
      name: 'line-handle',
    });

    let line: LabelElement | null = null;
    let fixed: Point = { x: 0, y: 0 };
    let result: ReturnType<typeof lineBoxFrom> | null = null;

    handle.on('dragstart', () => {
      line = this.docs.selected();
      if (!line) return;
      fixed = lineEndpoints(line)[index === 0 ? 1 : 0];
      result = null;
    });

    handle.on('dragmove', (e) => {
      if (!line) return;
      const step = this.view.snapStep();
      let p = this.toMm(handle.position());
      p = { x: snapMm(p.x, step), y: snapMm(p.y, step) };
      if ((e.evt as MouseEvent | undefined)?.shiftKey) p = snapAngle(fixed, p, LINE_SNAP_DEG);
      if (Math.hypot(p.x - fixed.x, p.y - fixed.y) < MIN_SIZE_MM) return;
      handle.position(this.toPx(p));

      result = lineBoxFrom(index === 0 ? p : fixed, index === 0 ? fixed : p, line.h);
      this.previewLine(line, result);
    });

    handle.on('dragend', () => {
      const el = line;
      const box = result;
      line = null;
      result = null;
      if (!el || !box) return;
      this.zone.run(() => {
        this.docs.update(el.id, { x: round(box.x, 2), y: round(box.y, 2), w: round(box.w, 2), rotation: box.rotation });
      });
    });

    handle.on('mouseenter', () => (this.uiLayer.getStage()!.container().style.cursor = 'crosshair'));
    handle.on('mouseleave', () => (this.uiLayer.getStage()!.container().style.cursor = ''));
    return handle;
  }

  /** แสดงเส้นตามกล่องใหม่ทันที (ยังไม่บันทึกลงเอกสาร) */
  private previewLine(el: LabelElement, box: ReturnType<typeof lineBoxFrom>): void {
    const node = this.uiLayer.getStage()?.findOne<Konva.Group>(`#${el.id}`);
    if (!node) return;
    const live = { ...el, ...box, w: box.w };
    elementNodeFactory.resize(live, node, true);
    node.position(cornerOf(live));
    node.rotation(box.rotation);
    node.getLayer()?.batchDraw();
    this.uiLayer.batchDraw();
  }

  private toPx(mm: Point): Point {
    const k = this.view.pxPerMm();
    const o = this.view.origin();
    return { x: o.x + mm.x * k, y: o.y + mm.y * k };
  }

  private toMm(px: Point): Point {
    const k = this.view.pxPerMm();
    const o = this.view.origin();
    return { x: (px.x - o.x) / k, y: (px.y - o.y) / k };
  }
}
