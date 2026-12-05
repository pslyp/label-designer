import Konva from 'konva';
import { LabelElement } from '../../domain/layout.model';

/**
 * วาดวัตถุหนึ่งชนิดลงในกลุ่ม Konva (หน่วยพิกัดเป็น "มม." — กลุ่มแม่ถูก scale เป็น px/มม. แล้ว)
 * เพิ่มชนิดใหม่ = เขียนคลาสที่ implement อินเทอร์เฟซนี้ แล้วใส่ใน ElementNodeFactory
 */
export interface ElementRenderer {
  /** ชนิดวัตถุที่ตัววาดนี้รับผิดชอบ */
  readonly kinds: readonly LabelElement['type'][];

  render(el: LabelElement, group: Konva.Group): void;
}
