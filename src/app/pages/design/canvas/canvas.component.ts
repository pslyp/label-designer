import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  untracked,
} from '@angular/core';
import Konva from 'konva';
import { ELEMENT_KINDS, ElementKind, LabelElement } from '../../../domain/layout.model';
import { DRAG_KIND_MIME } from '../../../shared/dnd';
import { DocumentStore } from '../../../state/document.store';
import { ViewStore } from '../../../state/view.store';
import { CanvasScene } from './canvas-scene';
import { elementNodeFactory } from '../../../rendering/element-node-factory';
import { ElementInteractions } from './element-interactions';
import { PaperRenderer } from './paper-renderer';
import { PointerTracker } from './pointer-tracker';
import { TEXT_NODE_NAME } from '../../../rendering/renderers/text.renderer';
import { RulerComponent } from './ruler.component';
import { SelectionController } from './selection-controller';
import { TextEditorOverlay } from './text-editor-overlay';
import { ViewportController } from './viewport-controller';

/**
 * พื้นที่ทำงานด้วย Konva.js — ตัวประสานงานเท่านั้น งานจริงอยู่ในคลาสย่อย:
 *   CanvasScene          โครง stage/layer/world
 *   PaperRenderer        กระดาษ กริด ขอบปลอดภัย
 *   ElementNodeFactory   วัตถุแต่ละชิ้น (แยกตามชนิดที่ renderers/)
 *   ElementInteractions  คลิก ลาก ปรับขนาด ของวัตถุ
 *   SelectionController  กรอบจับปรับขนาด
 *   ViewportController   ล้อเมาส์ แพน ขนาดจอ
 *   PointerTracker       เส้นไกด์ + ตำแหน่งเมาส์ให้ไม้บรรทัด
 *   TextEditorOverlay    ช่องแก้ข้อความทับบนผืนผ้าใบ
 *
 * การวาด (ไม่กระพริบ): redraw() ไม่ล้างแล้วสร้างใหม่ทั้งหมด — วัตถุที่ข้อมูลไม่เปลี่ยนใช้โหนดเดิมต่อ
 * สร้างใหม่เฉพาะวัตถุที่เปลี่ยน/เพิ่ม และลบที่หายไป · ซูม/แพนแค่ขยับ world · การเลือกเปลี่ยนแค่ย้ายกรอบจับ
 */
@Component({
  selector: 'app-canvas',
  standalone: true,
  imports: [RulerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cv">
      <div class="cv-corner"></div>
      <app-ruler class="cv-rt" orientation="h" />
      <app-ruler class="cv-rl" orientation="v" />
      <div class="cv-host" #host (dragover)="onDragOver($event)" (dragleave)="onDragLeave($event)" (drop)="onDrop($event)">
        <div class="cv-konva" #konva></div>
        <textarea
          #editor
          class="cv-editor"
          hidden
          wrap="off"
          spellcheck="false"
          aria-label="แก้ไขข้อความบนฉลาก (Enter = ตกลง, Shift+Enter = ขึ้นบรรทัดใหม่, Esc = ยกเลิก)"
        ></textarea>
      </div>
    </div>
  `,
})
export class CanvasComponent implements AfterViewInit, OnDestroy {
  @ViewChild('host', { static: true }) private hostRef!: ElementRef<HTMLDivElement>;
  @ViewChild('konva', { static: true }) private konvaRef!: ElementRef<HTMLDivElement>;
  @ViewChild('editor', { static: true }) private editorRef!: ElementRef<HTMLTextAreaElement>;

  private readonly docs = inject(DocumentStore);
  private readonly view = inject(ViewStore);
  private readonly zone = inject(NgZone);

  private scene?: CanvasScene;
  private paper!: PaperRenderer;
  private selection!: SelectionController;
  private pointer!: PointerTracker;
  private viewport!: ViewportController;
  private interactions!: ElementInteractions;
  private textEditor!: TextEditorOverlay;

  /** โหนดที่วาดอยู่ พร้อมข้อมูลวัตถุที่ใช้สร้าง (ไว้เทียบว่าวัตถุไหนเปลี่ยน) — เรียงตามชั้นเหมือนเอกสาร */
  private rendered = new Map<string, { el: LabelElement; node: Konva.Group }>();
  /** วัตถุที่ต้องสร้างโหนดใหม่แม้ข้อมูลไม่เปลี่ยน (โหนดถูกยืดค้าง/ซ่อนข้อความไว้ระหว่างโต้ตอบ) */
  private readonly stale = new Set<string>();
  private lastFontTick = 0;
  private lastEditSeq = 0;

  constructor() {
    // เอกสาร/มุมมอง/ฟอนต์เปลี่ยน → ทำให้ผืนผ้าใบตรงกับสถานะ (สร้างใหม่เฉพาะวัตถุที่เปลี่ยน)
    effect(() => {
      this.docs.doc();
      this.view.pxPerMm();
      this.view.origin();
      this.view.gridOn();
      this.view.safeOn();
      const fonts = this.view.fontTick();
      if (!this.scene) return;
      untracked(() => {
        if (fonts !== this.lastFontTick) {
          this.lastFontTick = fonts;
          for (const id of this.rendered.keys()) this.stale.add(id); // ฟอนต์ใหม่ → วัดข้อความใหม่ทุกชิ้น
        }
        this.redraw();
      });
    });
    // การเลือกเปลี่ยน → ย้ายกรอบจับ
    effect(() => {
      this.docs.selectedId();
      if (!this.scene) return;
      untracked(() => this.applySelection());
    });
    // มีคำขอแก้ข้อความ (จากแผงคุณสมบัติ/กด Enter)
    effect(() => {
      const request = this.view.textEditRequest();
      if (!request || !this.scene) return;
      untracked(() => {
        if (request.n === this.lastEditSeq) return;
        this.lastEditSeq = request.n;
        this.startTextEdit(request.id);
      });
    });
    // ปิดเส้นไกด์ → ซ่อนทันที
    effect(() => {
      const on = this.view.crosshairOn();
      if (!this.scene) return;
      untracked(() => {
        if (!on) this.pointer.hideGuides();
      });
    });
  }

  // ====================================================== วงจรชีวิต

  ngAfterViewInit(): void {
    this.textEditor = new TextEditorOverlay(this.editorRef.nativeElement, {
      commit: (id, text) => this.docs.update(id, { text }),
      closed: () => this.redraw(), // คืนโหนดข้อความที่ซ่อนไว้ และแสดงค่าที่แก้
    });

    this.zone.runOutsideAngular(() => this.buildScene());
    this.redraw();
  }

  ngOnDestroy(): void {
    this.viewport?.dispose();
    this.pointer?.dispose();
    this.textEditor?.dispose();
    this.scene?.destroy();
  }

  private buildScene(): void {
    const scene = new CanvasScene(this.konvaRef.nativeElement);
    this.scene = scene;

    this.paper = new PaperRenderer(scene.world);
    this.pointer = new PointerTracker(scene.stage, scene.uiLayer, this.view, this.zone); // เส้นไกด์อยู่ใต้กรอบจับ
    this.selection = new SelectionController(scene.uiLayer, this.docs, this.view, this.zone);
    this.viewport = new ViewportController(this.hostRef.nativeElement, scene.stage, this.view, this.zone, () =>
      this.view.fitToView(),
    );
    this.interactions = new ElementInteractions(this.docs, this.view, this.zone, {
      refreshElement: (id) => {
        this.stale.add(id);
        this.redraw();
      },
      startTextEdit: (id) => this.startTextEdit(id),
      isPanMode: () => this.viewport.spaceDown,
      setCursor: (cursor) => (scene.stage.container().style.cursor = cursor),
    });

    // คลิกพื้นที่ว่าง = เลิกเลือก (กลับไปตั้งค่าเลย์เอาต์)
    scene.stage.on('mousedown touchstart', (e) => {
      const button = (e.evt as MouseEvent).button;
      if (e.target === scene.stage && button !== 1 && !this.viewport.spaceDown) {
        this.zone.run(() => this.docs.select(null));
      }
    });
  }

  // ====================================================== วาด

  private redraw(): void {
    const scene = this.scene;
    if (!scene) return;
    if (this.textEditor.isOpen) this.textEditor.abort();

    this.selection.clear(); // ถอดกรอบจับก่อน เผื่อโหนดที่ครอบอยู่ถูกแทนที่
    scene.placeWorld(this.view.origin(), this.view.pxPerMm());
    this.paper.draw(this.docs.pageSize(), this.view.gridOn(), this.view.safeOn());
    this.syncElements(this.docs.doc().elements);

    this.applySelection();
    scene.drawContent();
  }

  /** ทำให้โหนดตรงกับเอกสาร โดยสร้างใหม่เฉพาะวัตถุที่เปลี่ยน/ใหม่ และลบที่หายไป */
  private syncElements(elements: readonly LabelElement[]): void {
    const world = this.scene?.world;
    if (!world) return;
    const next = new Map<string, { el: LabelElement; node: Konva.Group }>();

    elements.forEach((el, index) => {
      const old = this.rendered.get(el.id);
      let node: Konva.Group;
      if (old && old.el === el && !this.stale.has(el.id)) {
        node = old.node;
      } else {
        old?.node.destroy();
        node = elementNodeFactory.create(el, true);
        this.interactions.attach(node, el);
        world.add(node);
      }
      node.zIndex(PaperRenderer.LAYER_COUNT + index); // ลำดับในเอกสาร = ลำดับซ้อน
      next.set(el.id, { el, node });
    });

    for (const [id, old] of this.rendered) {
      if (!next.has(id)) old.node.destroy();
    }
    this.rendered = next;
    this.stale.clear();
  }

  private applySelection(): void {
    const scene = this.scene;
    if (!scene || this.textEditor.isOpen) return;

    const el = this.docs.selected();
    this.selection.show(el, el ? this.rendered.get(el.id)?.node : undefined);
    this.paper.highlight(!this.docs.selectedId());
    scene.drawContent();
  }

  // ====================================================== ลากวัตถุจากแถบเครื่องมือมาวาง

  protected onDragOver(ev: DragEvent): void {
    if (!this.isToolDrag(ev)) return;
    ev.preventDefault(); // อนุญาตให้วางที่นี่
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
    this.hostRef.nativeElement.classList.add('drop-over');
  }

  protected onDragLeave(ev: DragEvent): void {
    const host = this.hostRef.nativeElement;
    if (!host.contains(ev.relatedTarget as Node | null)) host.classList.remove('drop-over');
  }

  /** วาง → เพิ่มวัตถุโดยให้กึ่งกลางวัตถุอยู่ที่จุดที่วาง (แปลงพิกัดหน้าจอเป็น มม. บนกระดาษ) */
  protected onDrop(ev: DragEvent): void {
    const host = this.hostRef.nativeElement;
    host.classList.remove('drop-over');
    const kind = ev.dataTransfer?.getData(DRAG_KIND_MIME);
    if (!kind || !(ELEMENT_KINDS as string[]).includes(kind)) return;
    ev.preventDefault();

    const rect = host.getBoundingClientRect();
    const k = this.view.pxPerMm();
    const o = this.view.origin();
    this.docs.add(kind as ElementKind, {
      x: (ev.clientX - rect.left - o.x) / k,
      y: (ev.clientY - rect.top - o.y) / k,
    });
  }

  private isToolDrag(ev: DragEvent): boolean {
    return Array.from(ev.dataTransfer?.types ?? []).includes(DRAG_KIND_MIME);
  }

  // ====================================================== แก้ไขข้อความ

  private startTextEdit(id: string): void {
    const scene = this.scene;
    if (!scene) return;
    if (this.textEditor.isOpen) this.textEditor.close(true);

    const el = this.docs.doc().elements.find((e) => e.id === id);
    const node = this.rendered.get(id)?.node;
    const textNode = node?.findOne<Konva.Text>(`.${TEXT_NODE_NAME}`);
    if (!el || el.type !== 'text' || el.locked || el.hidden || !node || !textNode) return;

    this.stale.add(id); // ข้อความจริงถูกซ่อนระหว่างแก้ไข → ต้องสร้างโหนดใหม่ตอนปิด
    this.docs.select(id);
    this.selection.clear();
    textNode.hide(); // ซ่อนข้อความจริงไว้ใต้ช่องแก้ไข
    scene.drawContent();
    scene.drawUi();

    this.textEditor.open(el, this.view.pxPerMm(), this.view.origin());
  }
}
