import { Injectable, inject } from '@angular/core';
import { ViewStore } from '../state/view.store';

/** โหลดฟอนต์ล่วงหน้า แล้วบอก ViewStore ให้วาดใหม่ (Canvas วัดความกว้างข้อความตอนวาด ฟอนต์มาช้าจะเพี้ยน) */
@Injectable({ providedIn: 'root' })
export class FontService {
  private readonly view = inject(ViewStore);

  warmUp(): void {
    const fonts = document.fonts;
    if (!fonts) return;
    const probe = 'ก้ำ Aa';
    void Promise.allSettled([
      fonts.load('400 12px "IBM Plex Sans Thai"', probe),
      fonts.load('italic 400 12px "IBM Plex Sans Thai"', probe),
      fonts.load('600 12px "IBM Plex Sans Thai"', probe),
      fonts.load('400 12px "IBM Plex Mono"', '0123'),
    ]).then(() => this.view.bumpFonts());
    void fonts.ready.then(() => this.view.bumpFonts());
  }
}
