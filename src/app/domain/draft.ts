import { normalizeLayout } from './element-factory';
import { LayoutDoc } from './layout.model';

/**
 * ฉบับร่าง = "สถานะงานล่าสุด" ที่ต้องเก็บไว้ให้ทำต่อได้ (ฟังก์ชันล้วน ไม่แตะ Angular/เบราว์เซอร์)
 *   DraftSnapshot  สิ่งที่เก็บ: เลย์เอาต์ (null = ยังไม่มี) + ชื่อไฟล์ + ยังไม่ได้บันทึกลงไฟล์หรือไม่
 *   ServerDraft    ฉบับบนเซิร์ฟเวอร์ (มีเลข revision; 0 = ยังไม่เคยมี)
 *   LocalDraft     ฉบับในเครื่อง (จำ revision ที่เห็นล่าสุด + ยังไม่ได้ส่งขึ้นเซิร์ฟเวอร์หรือไม่)
 */
export interface DraftSnapshot {
  layout: LayoutDoc | null;
  fileName: string;
  dirty: boolean;
}

export interface ServerDraft extends DraftSnapshot {
  revision: number;
}

export interface LocalDraft extends DraftSnapshot {
  /** revision ของเซิร์ฟเวอร์ที่ฉบับนี้ต่อยอดมา */
  baseRevision: number;
  /** true = มีการแก้ที่ยังไม่ได้ยืนยันว่าถึงเซิร์ฟเวอร์ */
  unsynced: boolean;
}

// ---------------------------------------------------------------- เทียบค่า

/** เทียบข้อมูล JSON ลึก (ลำดับคีย์ไม่สำคัญ) */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  return ka.length === kb.length && ka.every((k) => k in (b as object) && deepEqual((a as never)[k], (b as never)[k]));
}

/** เนื้อหาเหมือนกันหรือไม่ — ปรับรูปเลย์เอาต์ให้เป็นแบบเดียวกันก่อน (ฝั่งเซิร์ฟเวอร์อาจเติม/ตัดค่า null) */
export function sameSnapshot(a: DraftSnapshot, b: DraftSnapshot): boolean {
  if (a.fileName !== b.fileName || a.dirty !== b.dirty) return false;
  if (a.layout === null || b.layout === null) return a.layout === b.layout;
  return deepEqual(normalizeLayout(a.layout), normalizeLayout(b.layout));
}

/** แปลง JSON จากเซิร์ฟเวอร์เป็น ServerDraft (ค่าที่ขาด/ผิดรูปจะได้ค่าปลอดภัย) */
export function toServerDraft(raw: unknown): ServerDraft {
  const r = (raw ?? {}) as { revision?: unknown; fileName?: unknown; dirty?: unknown; layout?: unknown };
  return {
    revision: typeof r.revision === 'number' && r.revision >= 0 ? Math.floor(r.revision) : 0,
    fileName: typeof r.fileName === 'string' ? r.fileName : '',
    dirty: r.dirty === true,
    layout: r.layout && typeof r.layout === 'object' ? normalizeLayout(r.layout) : null,
  };
}

// ---------------------------------------------------------------- ตอนเปิดแอป

/** ผลการถามเซิร์ฟเวอร์ตอนเริ่ม */
export type ServerLookup = { reachable: false } | { reachable: true; draft: ServerDraft };

/** ตัดสินใจว่าจะเริ่มจากอะไร */
export type StartDecision =
  | { action: 'empty'; baseRevision: number }
  | { action: 'use-server'; server: ServerDraft }
  /** ใช้ฉบับในเครื่อง; push=true → ต้องส่งขึ้นเซิร์ฟเวอร์ (ด้วย baseRevision นี้) */
  | { action: 'use-local'; local: LocalDraft; push: boolean; baseRevision: number };

/**
 * ตารางตัดสินใจตอนเปิดแอป (local = ฉบับในเครื่อง, R = revision บนเซิร์ฟเวอร์)
 *
 *  เซิร์ฟเวอร์ติดต่อไม่ได้      มี local → ใช้ local (ส่งภายหลังถ้ายังไม่ได้ส่ง) · ไม่มี → ว่าง
 *  R = 0 (เซิร์ฟเวอร์ว่าง)      มี local → ใช้ local แล้วส่งขึ้นไป (base 0) · ไม่มี → ว่าง
 *  R > 0, ไม่มี local            ใช้ฉบับเซิร์ฟเวอร์
 *  R > 0, local ยังไม่ได้ส่ง     ใช้ local แล้วส่งด้วย base เดิม — ถ้าเครื่องอื่นแก้ไปก่อน เซิร์ฟเวอร์จะตอบ "ชน" (409)
 *                                และตัวส่งจะพาไปหน้าเลือกเอง (เนื้อหาเหมือนกันก็รับไปเงียบๆ)
 *  R > 0, local ส่งแล้ว          base = R → ใช้ local · base < R (เครื่องอื่นอัปเดต) → ใช้เซิร์ฟเวอร์
 *                                base > R (เซิร์ฟเวอร์ถูกรีเซ็ต) → ใช้ local แล้วส่งใหม่ที่ base R
 */
export function reconcileOnStart(local: LocalDraft | null, server: ServerLookup): StartDecision {
  if (!server.reachable) {
    return local
      ? { action: 'use-local', local, push: local.unsynced, baseRevision: local.baseRevision }
      : { action: 'empty', baseRevision: 0 };
  }

  const R = server.draft.revision;
  if (R === 0) {
    return local
      ? { action: 'use-local', local, push: local.layout !== null, baseRevision: 0 }
      : { action: 'empty', baseRevision: 0 };
  }
  if (!local) return { action: 'use-server', server: server.draft };

  if (local.unsynced) return { action: 'use-local', local, push: true, baseRevision: local.baseRevision };
  if (local.baseRevision === R) return { action: 'use-local', local, push: false, baseRevision: R };
  if (local.baseRevision < R) return { action: 'use-server', server: server.draft };
  return { action: 'use-local', local, push: true, baseRevision: R };
}
