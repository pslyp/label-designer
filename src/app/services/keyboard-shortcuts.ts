import { Injectable, inject } from '@angular/core';
import { isTypingTarget } from '../shared/dom-utils';
import { NUDGE_BIG_MM, NUDGE_MM } from '../domain/geometry';
import { DocumentStore } from '../state/document.store';
import { ViewStore } from '../state/view.store';
import { LayoutFileCommands } from './layout-file.commands';

/** คีย์ลัดทั้งแอป — AppComponent ส่ง keydown ของ document มาให้ที่ handle() */
@Injectable({ providedIn: 'root' })
export class KeyboardShortcuts {
  private readonly docs = inject(DocumentStore);
  private readonly view = inject(ViewStore);
  private readonly files = inject(LayoutFileCommands);

  handle(ev: KeyboardEvent): void {
    const mod = ev.ctrlKey || ev.metaKey;
    const key = ev.key.toLowerCase();

    // ไฟล์: ใช้ได้แม้กำลังพิมพ์ในช่องกรอก
    if (mod && key === 's') {
      ev.preventDefault();
      void this.files.save(ev.shiftKey); // ไม่มีเลย์เอาต์ = ไม่ทำอะไร (ดูใน save)
      return;
    }
    if (mod && key === 'o') {
      ev.preventDefault();
      void this.files.open();
      return;
    }

    // ที่เหลือใช้เฉพาะตอนไม่ได้พิมพ์อยู่ และอยู่หน้าออกแบบ
    if (isTypingTarget(ev.target) || this.view.mode() !== 'edit' || !this.docs.hasDocument()) return;

    if (mod && this.handleModified(ev, key)) return;
    this.handleSelection(ev);
  }

  /** Ctrl/⌘ + z y d (ย้อน/ทำซ้ำ/สำเนา) · c x v (คัดลอก/ตัด/วาง) · ] [ (ลำดับซ้อน; +Shift = สุดปลาย) · 0 = - ซูม — คืน true ถ้าจัดการแล้ว */
  private handleModified(ev: KeyboardEvent, key: string): boolean {
    if (key === 'z') {
      if (ev.shiftKey) this.docs.redo();
      else this.docs.undo();
    } else if (key === 'y') {
      this.docs.redo();
    } else if (key === 'd') {
      this.docs.duplicate();
    } else if (key === 'c') {
      this.docs.copy();
    } else if (key === 'x') {
      this.docs.cut();
    } else if (key === 'v') {
      this.docs.paste();
    } else if (key === ']' || key === '}') {
      this.docs.reorder(ev.shiftKey ? 'front' : 'forward');
    } else if (key === '[' || key === '{') {
      this.docs.reorder(ev.shiftKey ? 'back' : 'backward');
    } else if (key === '0') {
      this.view.fitToView();
    } else if (key === '=' || key === '+') {
      this.view.zoomCenter(1.25);
    } else if (key === '-') {
      this.view.zoomCenter(0.8);
    } else {
      return false;
    }
    ev.preventDefault();
    return true;
  }

  /** ปุ่มที่ทำกับวัตถุที่เลือก */
  private handleSelection(ev: KeyboardEvent): void {
    const sel = this.docs.selected();
    if (!sel) return;

    if (ev.key === 'Delete' || ev.key === 'Backspace') {
      ev.preventDefault();
      this.docs.remove();
    } else if (ev.key === 'Escape') {
      this.docs.select(null);
    } else if (ev.key === 'Enter' && sel.type === 'text' && (ev.target as HTMLElement | null)?.tagName !== 'BUTTON') {
      ev.preventDefault();
      this.view.requestTextEdit(sel.id);
    } else if (ev.key.startsWith('Arrow')) {
      ev.preventDefault();
      const s = ev.shiftKey ? NUDGE_BIG_MM : NUDGE_MM;
      this.docs.nudge(
        ev.key === 'ArrowLeft' ? -s : ev.key === 'ArrowRight' ? s : 0,
        ev.key === 'ArrowUp' ? -s : ev.key === 'ArrowDown' ? s : 0,
      );
    }
  }
}
