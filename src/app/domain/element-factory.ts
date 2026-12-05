import { ACCENT, DEFAULT_FONT, ELEMENT_KINDS, ElementKind, INK, LabelElement, LayoutDoc } from './layout.model';
import { normalizeAngle } from './rotation';
import { inferPageType, isPageType } from './page-presets';

/** วัตถุใหม่ของชนิดที่ขอ พร้อมค่าเริ่มต้นเฉพาะชนิด (ตำแหน่งอยู่ที่ 0,0) */
export function createElement(kind: ElementKind, id: string): LabelElement {
  const base = { id, type: kind, x: 0, y: 0, hidden: false, locked: false, rotation: 0 };
  switch (kind) {
    case 'text':
      return { ...base, name: 'ข้อความ', w: 20, h: 5, text: 'ข้อความใหม่', fontFamily: DEFAULT_FONT,
        fontSize: 10, bold: false, italic: false, underline: false, align: 'left', color: INK, bind: '' };
    case 'rect':
      return { ...base, name: 'สี่เหลี่ยม', w: 14, h: 8, fill: 'none', stroke: INK, strokeWidth: 0.3 };
    case 'ellipse':
      return { ...base, name: 'วงรี', w: 12, h: 8, fill: 'none', stroke: INK, strokeWidth: 0.3 };
    case 'line':
      return { ...base, name: 'เส้น', w: 20, h: 0.3, color: INK };
    case 'image':
      return { ...base, name: 'รูปภาพ', w: 9, h: 9, color: ACCENT };
    case 'barcode':
      return { ...base, name: 'บาร์โค้ด', w: 27, h: 9.5, color: INK, digits: '8 850001 230123', bind: '' };
    case 'qr':
      return { ...base, name: 'คิวอาร์โค้ด', w: 12, h: 12, color: INK, bind: '' };
  }
}

/** id ที่ยังไม่ซ้ำ รูปแบบ "<ชนิด>_<เลข>" */
export function nextElementId(kind: ElementKind, existing: readonly LabelElement[]): string {
  let n = 1;
  while (existing.some((e) => e.id === `${kind}_${n}`)) n++;
  return `${kind}_${n}`;
}

type RawElement = Partial<LabelElement> & { type: ElementKind; id: string };

/** เติมค่าเริ่มต้นให้วัตถุที่ได้จาก API (ค่า null/ขาดหาย) */
export function normalizeElement(raw: RawElement): LabelElement {
  const out: LabelElement = { ...createElement(raw.type, raw.id) };
  for (const [k, v] of Object.entries(raw)) {
    if (v !== null && v !== undefined) (out as unknown as Record<string, unknown>)[k] = v;
  }
  out.hidden = !!raw.hidden;
  out.locked = !!raw.locked;
  out.rotation = normalizeAngle(Number(raw.rotation ?? 0));
  return out;
}

const isRawElement = (e: unknown): e is RawElement => {
  const t = (e as { type?: string } | null)?.type;
  return !!t && (ELEMENT_KINDS as string[]).includes(t) && typeof (e as { id?: unknown }).id === 'string';
};

/** แปลง JSON จาก API เป็น LayoutDoc ที่ครบทุกช่อง */
export function normalizeLayout(raw: unknown): LayoutDoc {
  const r = (raw ?? {}) as {
    name?: string;
    pageType?: string;
    pageWidth?: number;
    pageHeight?: number;
    elements?: unknown[];
  };
  const pageWidth = r.pageWidth ?? 50;
  const pageHeight = r.pageHeight ?? 30;
  return {
    name: r.name ?? '',
    // ไฟล์เก่าที่ไม่ระบุชนิด (หรือเป็น Custom) → เดาจากขนาด
    pageType: isPageType(r.pageType) && r.pageType !== 'Custom' ? r.pageType : inferPageType(pageWidth, pageHeight),
    pageWidth,
    pageHeight,
    elements: (r.elements ?? []).filter(isRawElement).map(normalizeElement),
  };
}
