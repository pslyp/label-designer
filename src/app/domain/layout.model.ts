import { PageType } from './page-presets';

/** ชนิดวัตถุ — ต้องตรงกับ Codec ฝั่ง API (api/.../Xml/Codecs) */
export type ElementKind = 'text' | 'rect' | 'ellipse' | 'line' | 'image' | 'barcode' | 'qr';
export type TextAlign = 'left' | 'center' | 'right';

/** วัตถุหนึ่งชิ้นบนกระดาษ — ช่องที่เป็น optional คือช่องเฉพาะบางชนิด */
export interface LabelElement {
  id: string;
  type: ElementKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hidden: boolean;
  locked: boolean;
  /** องศาตามเข็มนาฬิกา หมุนรอบจุดกึ่งกลางกล่อง (x,y,w,h คือกล่องก่อนหมุน) 0–360 */
  rotation: number;

  // text
  text?: string;
  fontFamily?: string;
  fontSize?: number; // pt
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: TextAlign;

  // สี / เส้น
  color?: string;
  fill?: string; // '#rrggbb' หรือ 'none'
  stroke?: string;
  strokeWidth?: number; // มม.

  // barcode / ผูกข้อมูล
  digits?: string;
  bind?: string;
}

/** เลย์เอาต์หนึ่งชุด (หน่วยทั้งหมดเป็นมิลลิเมตร) */
export interface LayoutDoc {
  name: string;
  pageType: PageType;
  pageWidth: number;
  pageHeight: number;
  elements: LabelElement[];
}

/** ค่าแทนตอนยังไม่มีเลย์เอาต์ (ไม่ถูกแสดง/บันทึก — มีไว้ให้ชนิดข้อมูลไม่เป็น null) */
export const EMPTY_LAYOUT: LayoutDoc = Object.freeze({
  name: '',
  pageType: 'Label',
  pageWidth: 50,
  pageHeight: 30,
  elements: [],
}) as LayoutDoc;

/** ค่าที่กรอกในหน้าต่าง "สร้างเลย์เอาต์ใหม่" */
export interface NewLayoutOptions {
  name: string;
  pageType: PageType;
  pageWidth: number;
  pageHeight: number;
}

export const ACCENT = '#0E7C7B';
export const INK = '#1E1D1A';
export const DEFAULT_FONT = 'IBM Plex Sans Thai';

export const KIND_LABEL: Record<ElementKind, string> = {
  text: 'ข้อความ',
  rect: 'สี่เหลี่ยม',
  ellipse: 'วงรี',
  line: 'เส้น',
  image: 'รูปภาพ',
  barcode: 'บาร์โค้ด',
  qr: 'คิวอาร์โค้ด',
};

export const ELEMENT_KINDS = Object.keys(KIND_LABEL) as ElementKind[];
