import { NgZone } from '@angular/core';
import Konva from 'konva';
import { round, snapMm } from '../../../domain/geometry';
import { LabelElement } from '../../../domain/layout.model';
import { normalizeAngle, originFromCorner } from '../../../domain/rotation';
import { elementNodeFactory } from '../../../rendering/element-node-factory';
import { DocumentStore } from '../../../state/document.store';
import { ViewStore } from '../../../state/view.store';

/** สิ่งที่ ElementInteractions ขอให้เจ้าของ (CanvasComponent) ทำให้ */
export interface InteractionHost {
  /** สร้างโหนดของวัตถุ id ใหม่ให้ตรงกับเอกสาร (ไม่แตะวัตถุอื่น — ไม่กระพริบ) */
  refreshElement(id: string): void;
  startTextEdit(id: string): void;
  /** กำลังอยู่โหมดแพน (กด Space) — ไม่ควรเปลี่ยนเคอร์เซอร์เป็น "ย้าย" */
  isPanMode(): boolean;
  setCursor(cursor: string): void;
}

const MIN_RESIZED_MM = 0.5;

/**
 * ผูกพฤติกรรมของวัตถุหนึ่งชิ้นบนผืนผ้าใบ: คลิกเลือก · ลากย้าย · ดึงปรับขนาด/หมุน · ดับเบิลคลิกแก้ข้อความ
 * โหนดของวัตถุที่เปลี่ยนจะถูกสร้างใหม่ จึงต้อง attach ใหม่กับโหนดนั้น (closure ถือ el ล่าสุดเสมอ)
 *
 * พิกัดของโหนด Konva คือ "มุมซ้ายบนของกล่องที่หมุนแล้ว" — แปลงกลับเป็น x,y ของโมเดลด้วย originFromCorner
 */
export class ElementInteractions {
  constructor(
    private readonly docs: DocumentStore,
    private readonly view: ViewStore,
    private readonly zone: NgZone,
    private readonly host: InteractionHost,
  ) {}

  attach(node: Konva.Group, el: LabelElement): void {
    node.on('mousedown touchstart', () => this.zone.run(() => this.docs.select(el.id)));

    node.on('dragmove', () => {
      // ปัดตำแหน่งเฉพาะวัตถุที่ไม่ได้หมุน (วัตถุที่หมุนแล้ว มุมซ้ายบนของโหนดไม่ใช่ขอบของกล่อง)
      if (node.rotation() !== 0) return;
      const step = this.view.snapStep();
      node.position({ x: snapMm(node.x(), step), y: snapMm(node.y(), step) });
    });

    node.on('dragend', () => {
      const o = originFromCorner(node.position(), el.w, el.h, el.rotation);
      this.commitAfterEvent(el.id, { x: round(o.x, 2), y: round(o.y, 2) });
    });

    // ระหว่างดึงปรับขนาด: แปลง scale ที่ Transformer ใส่ให้เป็น "ขนาดจริง" แล้ววาดเนื้อในใหม่ทันที
    // ผลคือเส้นขอบ/ตัวอักษรคงขนาดเดิมตลอดการลาก (ไม่หนาขึ้นแล้วค่อยกลับตอนปล่อย)
    node.on('transform', () => this.bakeScale(node, el));

    node.on('transformend', () => {
      this.bakeScale(node, el);
      const step = this.view.snapStep();
      const rotation = normalizeAngle(node.rotation());
      const rawW = node.width();
      const rawH = node.height();
      const o = originFromCorner(node.position(), rawW, rawH, rotation);

      const w = Math.max(MIN_RESIZED_MM, snapMm(rawW, step));
      const h = Math.max(MIN_RESIZED_MM, snapMm(rawH, step));
      // ไม่หมุน: ปัดมุมซ้ายบนเข้ากริด · หมุนอยู่: คงจุดกึ่งกลางไว้ (ปัดขนาดแล้วไม่ให้วัตถุเลื่อน)
      const x = rotation === 0 ? snapMm(o.x, step) : o.x + rawW / 2 - w / 2;
      const y = rotation === 0 ? snapMm(o.y, step) : o.y + rawH / 2 - h / 2;
      this.commitAfterEvent(el.id, { x: round(x, 2), y: round(y, 2), w: round(w, 2), h: round(h, 2), rotation });
    });

    if (el.type === 'text') {
      node.on('dblclick dbltap', () => this.zone.run(() => this.host.startTextEdit(el.id)));
    }

    node.on('mouseenter', () => {
      if (!this.host.isPanMode()) this.host.setCursor(el.locked ? 'not-allowed' : 'move');
    });
    node.on('mouseleave', () => this.host.setCursor(''));
  }

  /** เอา scale ของโหนดมาเป็นขนาดจริง (width/height) แล้ววาดเนื้อในใหม่ที่ scale = 1 */
  private bakeScale(node: Konva.Group, el: LabelElement): void {
    const sx = node.scaleX();
    const sy = node.scaleY();
    if (sx === 1 && sy === 1) return;
    const w = node.width() * sx;
    const h = node.height() * sy;
    node.scale({ x: 1, y: 1 });
    elementNodeFactory.resize({ ...el, w, h }, node, true);
  }

  /**
   * เขียนค่ากลับ + สร้างโหนดของวัตถุนี้ใหม่ "หลัง" event ของ Konva จบ เพราะการสร้างใหม่ทำลายโหนดที่กำลังยิง event อยู่
   * (ถ้าค่าเท่าเดิมก็ยังต้องสร้างคืน เพื่อล้างตำแหน่ง/ขนาดที่ผู้ใช้ลากค้างไว้)
   */
  private commitAfterEvent(id: string, patch: Partial<LabelElement>): void {
    setTimeout(() => {
      this.zone.run(() => {
        this.docs.update(id, patch);
        this.host.refreshElement(id);
      });
    }, 0);
  }
}
