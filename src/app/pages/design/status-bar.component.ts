import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { IconComponent } from '../../shared/icon.component';
import { ICONS } from '../../shared/icons';
import { DocumentStore } from '../../state/document.store';
import { ViewStore } from '../../state/view.store';

const ZOOM_STEP = 1.25;
const BASE_HINT =
  'ลากเพื่อย้าย · ดึงจุดมุมเพื่อปรับขนาด · ดับเบิลคลิกข้อความเพื่อแก้ไข · Ctrl+ล้อเมาส์ = ซูม · Space+ลาก = แพน';

/** แถบล่าง: ตำแหน่งเมาส์ (มม.) · คำแนะนำ · ปุ่มซูม */
@Component({
  selector: 'app-status-bar',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host{display:contents}'],
  template: `
    <footer class="status">
      <span class="mono">X {{ fmt(view.cursorMm()?.x) }} · Y {{ fmt(view.cursorMm()?.y) }} มม.</span>
      <span class="hint-text">{{ hint() }}</span>
      <div class="grow"></div>
      <button type="button" class="ibtn bd sm" aria-label="ซูมออก" (click)="view.zoomCenter(1 / zoomStep)"><app-icon [d]="I.zoomOut" [size]="16" /></button>
      <span class="mono" style="min-width: 52px; text-align: center">{{ zoomLabel() }}</span>
      <button type="button" class="ibtn bd sm" aria-label="ซูมเข้า" (click)="view.zoomCenter(zoomStep)"><app-icon [d]="I.zoomIn" [size]="16" /></button>
      <button type="button" class="zb" (click)="view.fitToView()"><app-icon [d]="I.fit" [size]="14" />พอดีหน้าจอ</button>
    </footer>
  `,
})
export class StatusBarComponent {
  protected readonly view = inject(ViewStore);
  private readonly docs = inject(DocumentStore);
  protected readonly I = ICONS;
  protected readonly zoomStep = ZOOM_STEP;

  protected readonly zoomLabel = computed(() => `${Math.round(this.view.zoomPct())}%`);
  protected readonly hint = computed(() => {
    const sel = this.docs.selected();
    return sel
      ? `เลือก: ${sel.name} · ${BASE_HINT}`
      : `กำลังแก้ไขเลย์เอาต์ (คลิกวัตถุเพื่อเลือก) · ${BASE_HINT}`;
  });

  protected fmt(v: number | undefined): string {
    return v === undefined ? '–' : (Math.round(v * 10) / 10).toFixed(1);
  }
}
