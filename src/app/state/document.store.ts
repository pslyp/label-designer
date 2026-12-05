import { Injectable, computed, signal } from '@angular/core';
import { createElement, nextElementId } from '../domain/element-factory';
import { MAX_PAGE_MM, MIN_SIZE_MM, SAFE_MARGIN_MM, clamp, round } from '../domain/geometry';
import { History } from '../domain/history';
import { ElementKind, EMPTY_LAYOUT, LabelElement, LayoutDoc, NewLayoutOptions } from '../domain/layout.model';
import { PageSetup } from '../domain/page-setup';
import { PageType } from '../domain/page-presets';
import { boundsOf } from '../domain/rotation';
import { ZMove, moveInOrder } from '../domain/z-order';

/** จัดชิด: l ซ้าย · c กึ่งกลางแนวนอน · r ขวา · t บน · m กึ่งกลางแนวตั้ง · b ล่าง */
export type PageAlignment = 'l' | 'c' | 'r' | 't' | 'm' | 'b';

type LayoutPatch = Partial<Pick<LayoutDoc, 'name' | 'pageType' | 'pageWidth' | 'pageHeight'>>;

/**
 * ตัวเก็บ "เอกสาร" ที่กำลังแก้: เลย์เอาต์ + วัตถุที่เลือก + ชื่อไฟล์ + ประวัติ undo/redo
 * ทุกการแก้เอกสารต้องผ่านเมธอดของคลาสนี้ (เอกสารเป็น immutable — แก้แล้วได้ก้อนใหม่เสมอ)
 * เรื่องมุมมอง (ซูม/แพน) อยู่ที่ ViewStore
 */
@Injectable({ providedIn: 'root' })
export class DocumentStore {
  /** เอกสารปัจจุบัน — ตอนยังไม่มีเลย์เอาต์จะเป็น EMPTY_LAYOUT (ดู hasDocument) เพื่อให้ผู้ใช้ไม่ต้องเช็ค null ทุกที่ */
  readonly doc = signal<LayoutDoc>(EMPTY_LAYOUT);
  /** false = ยังไม่มีเลย์เอาต์ (เปิดแอปใหม่ๆ) — ต้องกด "ใหม่" หรือเปิดไฟล์ก่อน */
  readonly hasDocument = signal(false);
  readonly selectedId = signal<string | null>(null);
  readonly fileName = signal('');
  readonly dirty = signal(false);

  /** เพิ่มทุกครั้งที่ "โหลดเอกสารใหม่" (เปิดไฟล์/สร้างใหม่) — ให้ฝั่งมุมมองรู้ว่าต้องจัดหน้าใหม่ */
  readonly loadVersion = signal(0);

  readonly canUndo = signal(false);
  readonly canRedo = signal(false);

  readonly selected = computed<LabelElement | null>(() => {
    const id = this.selectedId();
    return this.doc().elements.find((e) => e.id === id) ?? null;
  });

  /** ขนาดกระดาษ — เปลี่ยนค่าจริงเท่านั้นถึงแจ้งผู้ฟัง (แก้ชื่อ/วัตถุไม่กระทบ) */
  readonly pageSize = computed(
    () => ({ w: this.doc().pageWidth, h: this.doc().pageHeight }),
    { equal: (a, b) => a.w === b.w && a.h === b.h },
  );

  private readonly history = new History<LayoutDoc>();

  // ============================================================ ไฟล์ / เอกสารทั้งก้อน

  /** แทนที่เอกสารทั้งก้อน (เปิดไฟล์ / กู้ฉบับร่าง) — ล้างประวัติและการเลือก */
  load(doc: LayoutDoc, fileName: string, dirty = false): void {
    this.history.clear();
    this.syncHistoryFlags();
    this.doc.set(doc);
    this.hasDocument.set(true);
    this.selectedId.set(null);
    this.fileName.set(fileName);
    this.dirty.set(dirty);
    this.loadVersion.update((n) => n + 1);
  }

  /** กลับไปสภาพ "ยังไม่มีเลย์เอาต์" */
  clear(): void {
    this.history.clear();
    this.syncHistoryFlags();
    this.doc.set(EMPTY_LAYOUT);
    this.hasDocument.set(false);
    this.selectedId.set(null);
    this.fileName.set('');
    this.dirty.set(false);
    this.loadVersion.update((n) => n + 1);
  }

  /** สร้างเลย์เอาต์ว่างตามค่าที่กำหนด (ขนาดถูกจำกัดที่ 1–1000 มม. เท่ากับที่ API รับ) */
  createDocument(o: NewLayoutOptions, fileName: string): void {
    this.load(
      {
        name: o.name,
        pageType: o.pageType,
        pageWidth: clamp(o.pageWidth, 1, MAX_PAGE_MM),
        pageHeight: clamp(o.pageHeight, 1, MAX_PAGE_MM),
        elements: [],
      },
      fileName,
    );
  }

  markSaved(fileName: string): void {
    this.fileName.set(fileName);
    this.dirty.set(false);
  }

  // ============================================================ ตั้งค่าเลย์เอาต์

  rename(name: string): void {
    this.updateLayout({ name });
  }

  setPage(page: PageSetup): void {
    this.updateLayout({ pageType: page.type as PageType, pageWidth: page.width, pageHeight: page.height });
  }

  private updateLayout(patch: LayoutPatch): void {
    if (!this.hasDocument()) return;
    const d = this.doc();
    const next = { ...d, ...patch };
    next.pageWidth = clamp(next.pageWidth, 1, MAX_PAGE_MM);
    next.pageHeight = clamp(next.pageHeight, 1, MAX_PAGE_MM);
    const same =
      next.pageWidth === d.pageWidth &&
      next.pageHeight === d.pageHeight &&
      next.name === d.name &&
      next.pageType === d.pageType;
    if (!same) this.commit(next);
  }

  // ============================================================ วัตถุ

  update(id: string, patch: Partial<LabelElement>): void {
    const d = this.doc();
    const cur = d.elements.find((e) => e.id === id);
    if (!cur) return;
    const changed = (Object.keys(patch) as (keyof LabelElement)[]).some((k) => cur[k] !== patch[k]);
    if (!changed) return;
    const merged: LabelElement = { ...cur, ...patch };
    if (merged.w < MIN_SIZE_MM) merged.w = MIN_SIZE_MM;
    if (merged.h < MIN_SIZE_MM) merged.h = MIN_SIZE_MM;
    this.commit({ ...d, elements: d.elements.map((e) => (e.id === id ? merged : e)) });
  }

  /**
   * เพิ่มวัตถุชนิดใหม่ แล้วเลือกมัน
   * @param center จุด (มม.) ที่จะวางกึ่งกลางวัตถุ — ไม่ระบุ = กลางกระดาษ; ถ้าเกินกระดาษจะถูกดึงกลับให้อยู่ในกระดาษ
   */
  add(kind: ElementKind, center?: { x: number; y: number }): void {
    if (!this.hasDocument()) return;
    const d = this.doc();
    const el = createElement(kind, nextElementId(kind, d.elements));
    el.w = Math.min(el.w, d.pageWidth);
    el.h = Math.min(el.h, d.pageHeight);
    const cx = center?.x ?? d.pageWidth / 2;
    const cy = center?.y ?? d.pageHeight / 2;
    el.x = round(clamp(cx - el.w / 2, 0, Math.max(0, d.pageWidth - el.w)), 1);
    el.y = round(clamp(cy - el.h / 2, 0, Math.max(0, d.pageHeight - el.h)), 1);
    this.commit({ ...d, elements: [...d.elements, el] });
    this.selectedId.set(el.id);
  }

  duplicate(): void {
    const src = this.selected();
    if (!src) return;
    const d = this.doc();
    const copy: LabelElement = {
      ...src,
      id: nextElementId(src.type, d.elements),
      name: `${src.name} (สำเนา)`,
      x: round(src.x + 2, 2),
      y: round(src.y + 2, 2),
      locked: false,
    };
    this.commit({ ...d, elements: [...d.elements, copy] });
    this.selectedId.set(copy.id);
  }

  // ---- คัดลอก / ตัด / วาง (ภายในแอป — วางข้ามเอกสารได้)

  /** วัตถุที่คัดลอกไว้ (ก้อนเดิม ไม่เปลี่ยนค่า) */
  private clip: LabelElement | null = null;
  private pasteCount = 0;
  readonly canPaste = signal(false);

  copy(): void {
    const sel = this.selected();
    if (!sel) return;
    this.clip = sel;
    this.pasteCount = 0;
    this.canPaste.set(true);
  }

  cut(): void {
    if (!this.selected()) return;
    this.copy();
    this.remove();
  }

  /** วางสำเนา เลื่อนจากต้นฉบับทีละ 2 มม. ต่อครั้ง (กันวางทับกันสนิท) แล้วเลือกสำเนานั้น */
  paste(): void {
    const src = this.clip;
    if (!src || !this.hasDocument()) return;
    const d = this.doc();
    const shift = 2 * ++this.pasteCount;
    const copy: LabelElement = {
      ...src,
      id: nextElementId(src.type, d.elements),
      x: round(clamp(src.x + shift, 0, Math.max(0, d.pageWidth - src.w)), 2),
      y: round(clamp(src.y + shift, 0, Math.max(0, d.pageHeight - src.h)), 2),
      locked: false,
    };
    this.commit({ ...d, elements: [...d.elements, copy] });
    this.selectedId.set(copy.id);
  }

  // ---- ลำดับซ้อน

  /** ย้ายวัตถุที่เลือกขึ้น/ลงตามลำดับซ้อน (ท้ายสุดของรายการ = บนสุด) */
  reorder(move: ZMove): void {
    const sel = this.selected();
    if (!sel) return;
    const d = this.doc();
    const next = moveInOrder(d.elements, sel.id, move);
    if (next !== d.elements) this.commit({ ...d, elements: next as LabelElement[] });
  }

  remove(): void {
    const sel = this.selected();
    if (!sel) return;
    const d = this.doc();
    this.commit({ ...d, elements: d.elements.filter((e) => e.id !== sel.id) });
    this.selectedId.set(null);
  }

  nudge(dx: number, dy: number): void {
    const sel = this.selected();
    if (!sel || sel.locked) return;
    this.update(sel.id, { x: round(sel.x + dx, 2), y: round(sel.y + dy, 2) });
  }

  /** จัดวัตถุที่เลือกชิดขอบกระดาษ (เว้นขอบปลอดภัย) — l/c/r = แนวนอน, t/m/b = แนวตั้ง */
  alignToPage(where: PageAlignment): void {
    const sel = this.selected();
    if (!sel) return;
    const d = this.doc();
    const place = (pos: 'start' | 'center' | 'end', page: number, size: number): number =>
      pos === 'start' ? SAFE_MARGIN_MM : pos === 'end' ? page - SAFE_MARGIN_MM - size : (page - size) / 2;

    // จัดตามกรอบที่ "มองเห็น" (หมุนแล้ว) แล้วเลื่อนวัตถุตามส่วนต่าง
    const b = boundsOf(sel);
    if (where === 'l' || where === 'c' || where === 'r') {
      const target = place(where === 'l' ? 'start' : where === 'r' ? 'end' : 'center', d.pageWidth, b.w);
      this.update(sel.id, { x: round(sel.x + target - b.x, 2) });
    } else {
      const target = place(where === 't' ? 'start' : where === 'b' ? 'end' : 'center', d.pageHeight, b.h);
      this.update(sel.id, { y: round(sel.y + target - b.y, 2) });
    }
  }

  toggle(id: string, key: 'hidden' | 'locked'): void {
    const el = this.doc().elements.find((e) => e.id === id);
    if (!el) return;
    this.update(id, key === 'hidden' ? { hidden: !el.hidden } : { locked: !el.locked });
  }

  select(id: string | null): void {
    this.selectedId.set(id);
  }

  // ============================================================ undo / redo

  undo(): void {
    const previous = this.history.undo(this.doc());
    if (previous) this.restore(previous);
  }

  redo(): void {
    const next = this.history.redo(this.doc());
    if (next) this.restore(next);
  }

  // ============================================================ ภายใน

  /** เปลี่ยนเอกสารแบบมีประวัติ */
  private commit(next: LayoutDoc): void {
    this.history.record(this.doc());
    this.doc.set(next);
    this.dirty.set(true);
    this.syncHistoryFlags();
  }

  private restore(doc: LayoutDoc): void {
    this.doc.set(doc);
    this.dirty.set(true);
    this.syncHistoryFlags();
    const id = this.selectedId();
    if (id && !doc.elements.some((e) => e.id === id)) this.selectedId.set(null);
  }

  private syncHistoryFlags(): void {
    this.canUndo.set(this.history.canUndo);
    this.canRedo.set(this.history.canRedo);
  }
}
