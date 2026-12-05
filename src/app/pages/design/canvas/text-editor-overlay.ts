import { PT_TO_MM } from '../../../domain/geometry';
import { INK, LabelElement } from '../../../domain/layout.model';
import { fontStack } from '../../../rendering/renderers/font';

export interface TextEditorHooks {
  /** ผู้ใช้ตกลง — ส่งข้อความใหม่ให้ไปบันทึก */
  commit(id: string, text: string): void;
  /** ช่องแก้ไขปิดแล้ว (ตกลงหรือยกเลิก) — ให้วาดผืนผ้าใบใหม่ */
  closed(): void;
}

const LINE_HEIGHT = 1.15;

/**
 * ช่อง <textarea> ที่วางทับ Konva.Text ตอนแก้ไขข้อความ
 * Enter = ตกลง · Shift+Enter = ขึ้นบรรทัดใหม่ · Esc = ยกเลิก · คลิกที่อื่น = ตกลง
 */
export class TextEditorOverlay {
  private editingId: string | null = null;

  constructor(
    private readonly area: HTMLTextAreaElement,
    private readonly hooks: TextEditorHooks,
  ) {
    area.addEventListener('keydown', this.onKey);
    area.addEventListener('input', this.centerVertically);
    area.addEventListener('blur', this.onBlur);
  }

  get isOpen(): boolean {
    return this.editingId !== null;
  }

  /** เปิดช่องแก้ไขทับตำแหน่งของวัตถุข้อความ el (พิกัดหน้าจอคำนวณจาก pxPerMm และ origin) */
  open(el: LabelElement, pxPerMm: number, origin: { x: number; y: number }): void {
    const k = pxPerMm;
    this.editingId = el.id;

    Object.assign(this.area.style, {
      left: `${origin.x + el.x * k}px`,
      top: `${origin.y + el.y * k}px`,
      width: `${Math.max(el.w * k, 80)}px`,
      height: `${Math.max(el.h * k, 24)}px`,
      fontSize: `${(el.fontSize ?? 10) * PT_TO_MM * k}px`,
      fontFamily: fontStack(el),
      fontWeight: el.bold ? '700' : '400',
      fontStyle: el.italic ? 'italic' : 'normal',
      textDecoration: el.underline ? 'underline' : 'none',
      textAlign: el.align ?? 'left',
      color: el.color ?? INK,
      transform: el.rotation ? `rotate(${el.rotation}deg)` : 'none', // หมุนรอบกึ่งกลางเหมือนวัตถุ
    });
    this.area.value = el.text ?? '';
    this.area.hidden = false;
    this.centerVertically();
    this.area.focus();
    this.area.select();
  }

  /** ปิดช่องแก้ไข — commit=true บันทึกข้อความ, false ทิ้ง */
  close(commit: boolean): void {
    const id = this.editingId;
    if (!id) return;
    this.editingId = null;
    const value = this.area.value;
    this.area.hidden = true;
    if (commit) this.hooks.commit(id, value);
    this.hooks.closed();
  }

  /** ปิดเงียบๆ ไม่บันทึก ไม่แจ้ง (เมื่อมีการวาดใหม่จากภายนอก เช่น undo ระหว่างพิมพ์) */
  abort(): void {
    this.editingId = null;
    this.area.hidden = true;
  }

  dispose(): void {
    this.area.removeEventListener('keydown', this.onKey);
    this.area.removeEventListener('input', this.centerVertically);
    this.area.removeEventListener('blur', this.onBlur);
  }

  private readonly onKey = (ev: KeyboardEvent): void => {
    ev.stopPropagation();
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      this.close(true);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      this.close(false);
    }
  };

  private readonly onBlur = (): void => this.close(true);

  /** จัดข้อความให้อยู่กึ่งกลางแนวตั้งเหมือน Konva.Text (verticalAlign: middle) */
  private readonly centerVertically = (): void => {
    const fontPx = parseFloat(this.area.style.fontSize) || 12;
    const lines = Math.max(1, this.area.value.split('\n').length);
    const boxH = parseFloat(this.area.style.height) || 24;
    this.area.style.paddingTop = `${Math.max(0, (boxH - lines * fontPx * LINE_HEIGHT) / 2)}px`;
  };
}
