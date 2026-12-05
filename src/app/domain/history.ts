/**
 * ประวัติ undo/redo ของค่าอะไรก็ได้ (ใช้กับเอกสารที่ไม่เปลี่ยนค่าในที่เดิม — immutable)
 * วิธีใช้: ก่อนเปลี่ยนค่า เรียก record(ค่าปัจจุบัน) · ย้อนกลับ undo(ค่าปัจจุบัน) ได้ค่าก่อนหน้า
 */
export class History<T> {
  private past: T[] = [];
  private future: T[] = [];

  constructor(private readonly limit = 60) {}

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  /** จดค่าปัจจุบันไว้ก่อนถูกเปลี่ยน (ล้าง redo) */
  record(current: T): void {
    this.past = [...this.past.slice(-(this.limit - 1)), current];
    this.future = [];
  }

  /** คืนค่าก่อนหน้า หรือ undefined ถ้าไม่มี */
  undo(current: T): T | undefined {
    if (!this.past.length) return undefined;
    this.future = [...this.future, current];
    const previous = this.past[this.past.length - 1];
    this.past = this.past.slice(0, -1);
    return previous;
  }

  /** คืนค่าที่เพิ่งย้อนกลับ หรือ undefined ถ้าไม่มี */
  redo(current: T): T | undefined {
    if (!this.future.length) return undefined;
    this.past = [...this.past, current];
    const next = this.future[this.future.length - 1];
    this.future = this.future.slice(0, -1);
    return next;
  }

  clear(): void {
    this.past = [];
    this.future = [];
  }
}
