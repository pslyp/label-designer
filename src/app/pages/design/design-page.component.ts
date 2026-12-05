import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { CanvasComponent } from './canvas/canvas.component';
import { ContextBarComponent } from './context-bar.component';
import { PropertiesPanelComponent } from './panels/properties/properties-panel.component';
import { ToolbarComponent } from './panels/toolbar.component';
import { StatusBarComponent } from './status-bar.component';

/**
 * หน้า "ออกแบบ" — ประกอบส่วนออกแบบทั้งหมดเป็นหน้าเดียว
 *
 *   ซ้าย   ToolbarComponent          เครื่องมือเพิ่มวัตถุ (คลิก/ลากวาง)
 *   กลาง   ContextBarComponent       สวิตช์แสดงผล + สำเนา/ล็อก/ลบ
 *          CanvasComponent           ผืนผ้าใบ Konva + ไม้บรรทัด
 *          StatusBarComponent        ตำแหน่งเมาส์ + ซูม
 *   ขวา    PropertiesPanelComponent  คุณสมบัติ/จัดตำแหน่ง/เลเยอร์
 *
 * ทุกอย่างที่เกี่ยวกับการออกแบบอยู่ใต้โฟลเดอร์นี้ — หน้าอื่นไม่ต้องรู้จักส่วนเหล่านี้
 * (สิ่งที่ใช้ร่วมกับหน้าพิมพ์คือ rendering/ กับ state/ ซึ่งอยู่นอกโฟลเดอร์นี้)
 */
@Component({
  selector: 'app-design-page',
  standalone: true,
  imports: [ToolbarComponent, ContextBarComponent, CanvasComponent, StatusBarComponent, PropertiesPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // สไตล์ของหน้านี้อยู่ในไฟล์แยก (styles/design-page.css) — ไม่ใช้ encapsulation เพราะคลาสถูกใช้ข้ามคอมโพเนนต์ลูก
  styleUrl: './styles/design-page.css',
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="body">
      <app-toolbar class="tools" role="toolbar" aria-label="เครื่องมือวาด" />

      <main class="main">
        <app-context-bar />
        <app-canvas class="cv-wrap" />
        <app-status-bar />
      </main>

      <app-properties class="panel" aria-label="คุณสมบัติ" />
    </div>
  `,
})
export class DesignPageComponent {}
