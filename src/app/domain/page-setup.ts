import { PageType, inferPageType, sizeFor } from './page-presets';

/**
 * ชนิด + ขนาดกระดาษ เป็นก้อนเดียว (immutable) — ทุกการแก้คืนก้อนใหม่
 * ใช้ร่วมกันทั้งหน้าต่างสร้างเลย์เอาต์ใหม่ และแผงตั้งค่าเลย์เอาต์
 */
export class PageSetup {
  constructor(
    readonly type: PageType,
    readonly width: number,
    readonly height: number,
  ) {}

  /** ทิศทางดูจาก กว้าง > สูง */
  get landscape(): boolean {
    return this.width > this.height;
  }

  /** เลือกชนิด: ชนิดสำเร็จรูปเปลี่ยนขนาดตามทิศทางปัจจุบัน, "กำหนดเอง" คงขนาดเดิม */
  withType(type: PageType): PageSetup {
    if (type === 'Custom') return new PageSetup('Custom', this.width, this.height);
    const s = sizeFor(type, this.landscape, { w: this.width, h: this.height });
    return new PageSetup(type, s.w, s.h);
  }

  /** สลับแนวตั้ง/นอน (สลับ กว้าง↔สูง, ชนิดคงเดิม) */
  withOrientation(landscape: boolean): PageSetup {
    if (landscape === this.landscape) return this;
    return new PageSetup(this.type, this.height, this.width);
  }

  /** แก้ขนาดเอง: ถ้าตรงกับชนิดที่มีอยู่จะเปลี่ยนเป็นชนิดนั้น ไม่ตรงเป็น "กำหนดเอง" */
  withWidth(width: number): PageSetup {
    return new PageSetup(inferPageType(width, this.height), width, this.height);
  }

  withHeight(height: number): PageSetup {
    return new PageSetup(inferPageType(this.width, height), this.width, height);
  }
}
