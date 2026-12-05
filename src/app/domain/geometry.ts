/** หน่วยทั้งหมดในเอกสารเป็นมิลลิเมตร ส่วน px ใช้เฉพาะตอนแสดงผลบนหน้าจอ */

export const PX_PER_MM_100 = 96 / 25.4; // ซูม 100% = ขนาดจริงที่ 96 dpi
export const PT_TO_MM = 25.4 / 72;
export const MIN_ZOOM = 25;
export const MAX_ZOOM = 3200;

export const SAFE_MARGIN_MM = 2;
export const GRID_STEP_MM = 5;
export const SNAP_STEP_MM = 0.5;
export const FINE_STEP_MM = 0.1; // ตอนปิด "ยึดติด"
export const NUDGE_MM = 0.5;
export const NUDGE_BIG_MM = 5;
export const MIN_SIZE_MM = 0.1;
export const MAX_PAGE_MM = 1000;

export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

export const round = (v: number, digits = 2): number => {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
};

/** ปัดค่าให้ลงขั้น step (มม.) ถ้า step <= 0 คืนค่าเดิมที่ปัด 0.01 */
export const snapMm = (v: number, step: number): number =>
  step > 0 ? round(Math.round(v / step) * step, 3) : round(v, 2);
