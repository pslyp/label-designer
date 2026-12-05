import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { LayoutDoc } from '../../domain/layout.model';
import { SheetLayout, SheetParams } from '../../domain/sheet-layout';
import { IconComponent } from '../../shared/icon.component';
import { ICONS } from '../../shared/icons';
import { NumberFieldComponent } from '../../shared/number-field.component';
import { DocumentStore } from '../../state/document.store';
import { ViewStore } from '../../state/view.store';
import { LabelImageRenderer } from './label-image-renderer';

interface CellView {
  style: string;
  filled: boolean;
}

/**
 * ตัวอย่างก่อนพิมพ์: วางฉลากหลายดวงบนกระดาษ A4
 * ฉลากเรนเดอร์ครั้งเดียว (LabelImageRenderer) เป็นภาพ ~300 dpi แล้ววางซ้ำตามช่อง
 * การคำนวณช่อง/แผ่นอยู่ที่ SheetLayout
 */
@Component({
  selector: 'app-print-preview',
  standalone: true,
  imports: [IconComponent, NumberFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './print-preview.component.html',
})
export class PrintPreviewComponent {
  protected readonly docs = inject(DocumentStore);
  private readonly view = inject(ViewStore);
  protected readonly I = ICONS;

  // ---- ค่าที่ผู้ใช้ตั้ง (เริ่มจากค่าที่เหมาะกับขนาดฉลาก)
  private readonly defaults = SheetLayout.defaultsFor(this.docs.doc().pageWidth, this.docs.doc().pageHeight);
  protected readonly cols = signal(this.defaults.cols);
  protected readonly rows = signal(this.defaults.rows);
  protected readonly count = signal(this.defaults.count);
  protected readonly top = signal(this.defaults.top);
  protected readonly left = signal(this.defaults.left);
  protected readonly gapX = signal(this.defaults.gapX);
  protected readonly gapY = signal(this.defaults.gapY);
  protected readonly frame = signal(false);
  protected readonly page = signal(1);

  /** ภาพฉลากหนึ่งดวง (data URL) */
  protected readonly labelUrl = signal('');

  // ---- ค่าที่คำนวณจากการตั้งค่า
  private readonly layout = computed(() => {
    const d = this.docs.doc();
    const params: SheetParams = {
      cols: this.cols(),
      rows: this.rows(),
      count: this.count(),
      top: this.top(),
      left: this.left(),
      gapX: this.gapX(),
      gapY: this.gapY(),
    };
    return new SheetLayout(d.pageWidth, d.pageHeight, params);
  });

  protected readonly perSheet = computed(() => this.layout().perSheet);
  protected readonly sheetCount = computed(() => this.layout().sheetCount);
  protected readonly fits = computed(() => this.layout().fits);
  protected readonly curPage = computed(() => this.layout().clampPage(this.page()));
  protected readonly range = computed(() => this.layout().range(this.page()));

  protected readonly sheets = computed<CellView[][]>(() => {
    const l = this.layout();
    const out: CellView[][] = [];
    for (let s = 0; s < l.sheetCount; s++) {
      out.push(
        l.cells(s).map((c) => ({
          style: `left:${c.x}mm;top:${c.y}mm;width:${l.labelWidth}mm;height:${l.labelHeight}mm`,
          filled: c.filled,
        })),
      );
    }
    return out;
  });

  private readonly labelRenderer = new LabelImageRenderer();

  constructor() {
    // เอกสารหรือฟอนต์เปลี่ยน → เรนเดอร์ภาพฉลากใหม่
    effect(() => {
      const doc = this.docs.doc();
      this.view.fontTick();
      untracked(() => void this.refreshLabelImage(doc));
    });
  }

  protected movePage(delta: number): void {
    this.page.set(this.layout().clampPage(this.curPage() + delta));
  }

  protected print(): void {
    window.print();
  }

  private async refreshLabelImage(doc: LayoutDoc): Promise<void> {
    const url = await this.labelRenderer.render(doc);
    if (url !== null) this.labelUrl.set(url);
  }
}
