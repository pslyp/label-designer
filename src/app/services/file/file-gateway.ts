export interface OpenedFile {
  text: string;
  name: string;
}

export interface SaveResult {
  name: string;
  /** true = เขียนทับไฟล์เดิมบนเครื่อง, false = ดาวน์โหลดเป็นไฟล์ใหม่ */
  inPlace: boolean;
}

/** วิธีเข้าถึงไฟล์บนเครื่องผู้ใช้ — แต่ละเบราว์เซอร์มีคลาสของตัวเอง ทั้งหมดทำตามสัญญานี้ */
export interface FileGateway {
  /** เปิดหน้าต่างเลือกไฟล์ คืน null ถ้าผู้ใช้ยกเลิก */
  open(): Promise<OpenedFile | null>;

  /** บันทึก XML — asNew=true บังคับเลือกที่เก็บใหม่ ("บันทึกเป็น") คืน null ถ้าผู้ใช้ยกเลิก */
  save(xml: string, suggestedName: string, asNew: boolean): Promise<SaveResult | null>;

  /** ลืมไฟล์ที่เปิดอยู่ (เช่นตอนสร้างเอกสารใหม่) */
  forget(): void;
}

export const isAbort = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError';
