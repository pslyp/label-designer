/**
 * เรขาคณิตของวัตถุที่หมุนได้ (ฟังก์ชันล้วน)
 *
 * โมเดลเก็บ "กล่องก่อนหมุน" (x, y, w, h) + มุม rotation (องศา ตามเข็มนาฬิกา) โดยหมุนรอบจุดกึ่งกลางกล่อง
 * ส่วน Konva หมุนรอบ "มุมซ้ายบน" ของโหนด จึงต้องแปลงไปมา: cornerOf / originFromCorner
 * เส้น (line) = กล่องบางๆ ยาว w หนา h ที่หมุน — เส้นเฉียงจึงไม่ต้องมีรูปแบบข้อมูลเพิ่ม
 */

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
}

const toRad = (deg: number): number => (deg * Math.PI) / 180;
const round = (v: number, digits: number): number => {
  const k = 10 ** digits;
  return Math.round(v * k) / k;
};

/** มุมในช่วง [0, 360) ปัดทศนิยม 1 ตำแหน่ง (ค่าที่ไม่ใช่ตัวเลข = 0) */
export function normalizeAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const a = round(((deg % 360) + 360) % 360, 1);
  return a >= 360 ? 0 : a;
}

/** จุดกึ่งกลางของกล่อง */
export function centerOf(b: Pick<Box, 'x' | 'y' | 'w' | 'h'>): Point {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/** เวกเตอร์จากมุมซ้ายบนไปจุดกึ่งกลาง หลังหมุนแล้ว */
function cornerToCenter(w: number, h: number, rotation: number): Point {
  const r = toRad(rotation);
  return {
    x: (w / 2) * Math.cos(r) - (h / 2) * Math.sin(r),
    y: (w / 2) * Math.sin(r) + (h / 2) * Math.cos(r),
  };
}

/** ตำแหน่งมุมซ้ายบนที่ Konva ต้องใช้ เพื่อให้กล่องหมุนรอบจุดกึ่งกลางของมัน */
export function cornerOf(b: Box): Point {
  const c = centerOf(b);
  const v = cornerToCenter(b.w, b.h, b.rotation);
  return { x: c.x - v.x, y: c.y - v.y };
}

/** กลับกัน: จากมุมซ้ายบนที่ Konva รายงาน (ขนาด w×h มุม rotation) → x,y ของกล่องก่อนหมุน */
export function originFromCorner(corner: Point, w: number, h: number, rotation: number): Point {
  const v = cornerToCenter(w, h, rotation);
  return { x: corner.x + v.x - w / 2, y: corner.y + v.y - h / 2 };
}

/** จุดปลายสองด้านของเส้น (กึ่งกลางความหนา) */
export function lineEndpoints(b: Box): [Point, Point] {
  const c = centerOf(b);
  const r = toRad(b.rotation);
  const dx = (b.w / 2) * Math.cos(r);
  const dy = (b.w / 2) * Math.sin(r);
  return [
    { x: c.x - dx, y: c.y - dy },
    { x: c.x + dx, y: c.y + dy },
  ];
}

/** กล่องของเส้นที่ลากจาก p1 ไป p2 (ความหนา thickness คงที่) */
export function lineBoxFrom(p1: Point, p2: Point, thickness: number): Box {
  const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const cx = (p1.x + p2.x) / 2;
  const cy = (p1.y + p2.y) / 2;
  const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
  return { x: cx - length / 2, y: cy - thickness / 2, w: length, h: thickness, rotation: normalizeAngle(angle) };
}

/** ปัดมุมของ p เทียบกับ origin ให้เป็นพหุคูณของ stepDeg (ใช้ตอนกด Shift ลากปลายเส้น) */
export function snapAngle(origin: Point, p: Point, stepDeg: number): Point {
  const dx = p.x - origin.x;
  const dy = p.y - origin.y;
  const length = Math.hypot(dx, dy);
  const a = Math.round(Math.atan2(dy, dx) / toRad(stepDeg)) * toRad(stepDeg);
  return { x: origin.x + length * Math.cos(a), y: origin.y + length * Math.sin(a) };
}

/** กรอบสี่เหลี่ยมแนวแกนที่ครอบกล่องที่หมุนแล้ว (ใช้กับไม้บรรทัดและการจัดชิดขอบกระดาษ) */
export function boundsOf(b: Box): { x: number; y: number; w: number; h: number } {
  const c = centerOf(b);
  const r = toRad(b.rotation);
  const halfW = (Math.abs(b.w * Math.cos(r)) + Math.abs(b.h * Math.sin(r))) / 2;
  const halfH = (Math.abs(b.w * Math.sin(r)) + Math.abs(b.h * Math.cos(r))) / 2;
  return { x: c.x - halfW, y: c.y - halfH, w: halfW * 2, h: halfH * 2 };
}
