import Konva from 'konva';
import { ElementKind, LabelElement } from '../domain/layout.model';
import { cornerOf } from '../domain/rotation';
import { BarcodeRenderer } from './renderers/barcode.renderer';
import { ElementRenderer } from './renderers/element-renderer';
import { ImageRenderer } from './renderers/image.renderer';
import { LineRenderer } from './renderers/line.renderer';
import { QrRenderer } from './renderers/qr.renderer';
import { EllipseRenderer, RectRenderer } from './renderers/shape.renderer';
import { TextRenderer } from './renderers/text.renderer';

/** ชื่อโหนดของวัตถุ/พื้นที่คลิก — ใช้ค้นหาและตกแต่งภายหลัง */
export const ELEMENT_NODE_NAME = 'el';
const HIT_NODE_NAME = 'hit';

/** ขอให้เส้นบางๆ คลิกง่าย: ขยายพื้นที่คลิกแนวตั้งให้ถึง ~2 มม. */
const MIN_LINE_HIT_MM = 2;

/**
 * สร้างโหนด Konva ของวัตถุหนึ่งชิ้น โดยมอบหน้าที่วาดเฉพาะชนิดให้ ElementRenderer
 *   interactive=true  → ลากได้ + มี hit rect ใส (ใช้ในตัวแก้ไข)
 *   interactive=false → วาดล้วน ใช้ตอน export เป็นภาพสำหรับพิมพ์
 */
export class ElementNodeFactory {
  private readonly renderers = new Map<ElementKind, ElementRenderer>();

  constructor(
    renderers: ElementRenderer[] = [
      new TextRenderer(),
      new RectRenderer(),
      new EllipseRenderer(),
      new LineRenderer(),
      new ImageRenderer(),
      new BarcodeRenderer(),
      new QrRenderer(),
    ],
  ) {
    for (const r of renderers) for (const kind of r.kinds) this.renderers.set(kind, r);
  }

  /**
   * โหนดของวัตถุ: จุดกำเนิดของกลุ่มคือมุมซ้ายบนของกล่อง และหมุนรอบมุมนั้น
   * จึงวางที่ cornerOf(el) เพื่อให้ผลลัพธ์เป็น "หมุนรอบจุดกึ่งกลาง" ตามที่โมเดลกำหนด
   */
  create(el: LabelElement, interactive: boolean): Konva.Group {
    const corner = cornerOf(el);
    const group = new Konva.Group({
      id: el.id,
      name: ELEMENT_NODE_NAME,
      x: corner.x,
      y: corner.y,
      rotation: el.rotation,
      width: el.w,
      height: el.h,
      draggable: interactive && !el.locked,
      visible: !el.hidden,
    });
    this.fill(el, group, interactive);
    return group;
  }

  /**
   * วาดเนื้อในของกลุ่มใหม่ตามขนาดใหม่ (ไม่ยุ่งกับตำแหน่ง/มุม)
   * ใช้ตอนลากปรับขนาด: แทนการยืดโหนดด้วย scale ซึ่งทำให้ความหนาเส้นขอบและตัวอักษรเพี้ยนระหว่างลาก
   */
  resize(el: LabelElement, group: Konva.Group, interactive: boolean): void {
    group.size({ width: el.w, height: el.h });
    group.destroyChildren();
    this.fill(el, group, interactive);
  }

  private fill(el: LabelElement, group: Konva.Group, interactive: boolean): void {
    if (interactive) group.add(this.createHitArea(el));
    this.renderers.get(el.type)?.render(el, group);
  }

  private createHitArea(el: LabelElement): Konva.Rect {
    const pad = el.type === 'line' ? Math.max(0, (MIN_LINE_HIT_MM - el.h) / 2) : 0;
    return new Konva.Rect({
      name: HIT_NODE_NAME,
      x: 0,
      y: -pad,
      width: el.w,
      height: el.h + pad * 2,
      fill: 'rgba(0,0,0,0.001)',
    });
  }
}

/** ตัวสร้างโหนดที่ใช้ทั้งแอป (ไม่มีสถานะ ใช้ร่วมกันได้) */
export const elementNodeFactory = new ElementNodeFactory();
