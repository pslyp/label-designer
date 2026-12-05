/** ชนิดของเลย์เอาต์ (ขนาดกระดาษ/ฉลากที่ตั้งไว้ให้เลือก) — ต้องตรงกับ LayoutRules.PageTypes ฝั่ง API (Xml/LayoutRules.cs) */
export type PageType = 'A3' | 'A4' | 'A5' | 'A6' | 'Letter' | 'Label' | 'Custom';

export interface PagePreset {
  id: Exclude<PageType, 'Custom'>;
  label: string;
  /** ขนาดตามแนวตั้งปกติ (มม.) — ฉลากกำหนดเป็นแนวนอนเพราะใช้แบบนั้นเป็นหลัก */
  w: number;
  h: number;
}

export const PAGE_PRESETS: readonly PagePreset[] = [
  { id: 'A3', label: 'A3 · 297 × 420 มม.', w: 297, h: 420 },
  { id: 'A4', label: 'A4 · 210 × 297 มม.', w: 210, h: 297 },
  { id: 'A5', label: 'A5 · 148 × 210 มม.', w: 148, h: 210 },
  { id: 'A6', label: 'A6 · 105 × 148 มม.', w: 105, h: 148 },
  { id: 'Letter', label: 'Letter · 215.9 × 279.4 มม.', w: 215.9, h: 279.4 },
  { id: 'Label', label: 'ฉลาก · 50 × 30 มม.', w: 50, h: 30 },
];

const TYPES: readonly string[] = [...PAGE_PRESETS.map((p) => p.id), 'Custom'];

export const isPageType = (v: unknown): v is PageType => typeof v === 'string' && TYPES.includes(v);

/** ขนาดของชนิดที่เลือกตามทิศทาง; ถ้าเป็น Custom ใช้ขนาดเดิม (fallback) แต่จัดทิศทางตามที่ขอ */
export function sizeFor(
  type: PageType,
  landscape: boolean,
  fallback: { w: number; h: number },
): { w: number; h: number } {
  const p = PAGE_PRESETS.find((x) => x.id === type);
  const base = p ? { w: p.w, h: p.h } : fallback;
  const lo = Math.min(base.w, base.h);
  const hi = Math.max(base.w, base.h);
  return landscape ? { w: hi, h: lo } : { w: lo, h: hi };
}

/** หาชนิดจากขนาด (ไม่สนทิศทาง) ถ้าไม่ตรงกับชนิดไหนคือ Custom */
export function inferPageType(w: number, h: number): PageType {
  const lo = Math.min(w, h);
  const hi = Math.max(w, h);
  const hit = PAGE_PRESETS.find(
    (p) => Math.abs(Math.min(p.w, p.h) - lo) < 0.05 && Math.abs(Math.max(p.w, p.h) - hi) < 0.05,
  );
  return hit ? hit.id : 'Custom';
}
