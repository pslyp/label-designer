import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Output,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { MAX_PAGE_MM } from '../domain/geometry';
import { NewLayoutOptions } from '../domain/layout.model';
import { PAGE_PRESETS, isPageType } from '../domain/page-presets';
import { PageSetup } from '../domain/page-setup';
import { NumberFieldComponent } from '../shared/number-field.component';

const DEFAULT_NAME = 'เลย์เอาต์ใหม่';
const PREVIEW_BOX_PX = 140;

/**
 * หน้าต่างกำหนดค่าเริ่มต้นตอนสร้างเลย์เอาต์ใหม่: ชื่อ · ชนิด (A4, A5, …) · ทิศทาง · ขนาด
 * ใช้ <dialog> ของเบราว์เซอร์ (showModal) จึงได้ focus trap, Esc และ backdrop ในตัว
 * ตรรกะชนิด/ขนาดอยู่ที่ PageSetup (ใช้ร่วมกับแผงตั้งค่าเลย์เอาต์)
 */
@Component({
  selector: 'app-new-layout-dialog',
  standalone: true,
  imports: [NumberFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './new-layout-dialog.component.html',
})
export class NewLayoutDialogComponent implements AfterViewInit {
  @Output() readonly created = new EventEmitter<NewLayoutOptions>();
  @Output() readonly cancelled = new EventEmitter<void>();

  @ViewChild('dlg', { static: true }) private dlg!: ElementRef<HTMLDialogElement>;
  @ViewChild('nameInput', { static: true }) private nameInput!: ElementRef<HTMLInputElement>;

  protected readonly presets = PAGE_PRESETS;
  protected readonly maxMm = MAX_PAGE_MM;

  protected readonly name = signal(DEFAULT_NAME);
  protected readonly setup = signal(new PageSetup('Label', 50, 30));

  protected readonly pageType = computed(() => this.setup().type);
  protected readonly w = computed(() => this.setup().width);
  protected readonly h = computed(() => this.setup().height);
  protected readonly landscape = computed(() => this.setup().landscape);

  protected readonly error = computed<string | null>(() => {
    const w = this.w();
    const h = this.h();
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1 || w > MAX_PAGE_MM || h > MAX_PAGE_MM) {
      return `ขนาดต้องอยู่ระหว่าง 1 ถึง ${MAX_PAGE_MM} มม.`;
    }
    if (this.name().length > 200) return 'ชื่อยาวเกิน 200 ตัวอักษร';
    return null;
  });

  /** กรอบตัวอย่างสัดส่วนกระดาษ (พอดีกล่อง 140×140 px) */
  protected readonly previewStyle = computed(() => {
    const w = this.w();
    const h = this.h();
    const ok = Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0;
    const k = ok ? PREVIEW_BOX_PX / Math.max(w, h) : 1;
    return `width:${Math.max(6, Math.round((ok ? w : 50) * k))}px;height:${Math.max(6, Math.round((ok ? h : 30) * k))}px`;
  });

  ngAfterViewInit(): void {
    this.dlg.nativeElement.showModal();
    this.nameInput.nativeElement.select();
  }

  protected setType(ev: Event): void {
    const v = (ev.target as HTMLSelectElement).value;
    if (isPageType(v)) this.setup.update((s) => s.withType(v));
  }

  protected setOrientation(landscape: boolean): void {
    this.setup.update((s) => s.withOrientation(landscape));
  }

  protected setWidth(v: number): void {
    this.setup.update((s) => s.withWidth(v));
  }

  protected setHeight(v: number): void {
    this.setup.update((s) => s.withHeight(v));
  }

  protected submit(ev: Event): void {
    ev.preventDefault();
    if (this.error()) return;
    const s = this.setup();
    this.created.emit({
      name: this.name().trim() || DEFAULT_NAME,
      pageType: s.type,
      pageWidth: s.width,
      pageHeight: s.height,
    });
  }

  protected onCancel(ev: Event): void {
    ev.preventDefault(); // ให้พาเรนต์เป็นคนปิด (ถอดคอมโพเนนต์ออก)
    this.cancelled.emit();
  }

  /** คลิกพื้นหลังมืด (ตัว <dialog> เอง ไม่ใช่เนื้อในฟอร์ม) = ยกเลิก */
  protected onBackdrop(ev: MouseEvent): void {
    if (ev.target === this.dlg.nativeElement) this.cancelled.emit();
  }
}
