import { rulerTicks } from '../../../domain/ruler-ticks';

/** ข้อมูลที่ไม้บรรทัดหนึ่งแกนต้องใช้วาด (ตำแหน่งทั้งหมดเป็น px ของแกนนั้น ส่วนช่วงเป็น มม.) */
export interface RulerState {
  horizontal: boolean;
  width: number;
  height: number;
  pxPerMm: number;
  /** ตำแหน่ง px ของ 0 มม. บนแกนนี้ */
  origin: number;
  /** ความยาวกระดาษบนแกนนี้ (มม.) */
  pageMm: number;
  /** ช่วงของวัตถุที่เลือก (มม.) — null = ไม่เลือก */
  selection: { start: number; size: number } | null;
  /** ตำแหน่งเมาส์บนแกนนี้ (มม.) — null = เมาส์อยู่นอกพื้นที่ */
  cursorMm: number | null;
}

const COLORS = {
  background: '#EFEDE8',
  page: '#FFFFFF',
  selection: 'rgba(14,124,123,0.22)',
  tick: '#8F8A7F',
  label: '#6B675F',
  edge: '#CFCBC2',
  cursor: '#D64545',
};

/** วาดไม้บรรทัดหนึ่งแกนลง canvas 2D — ไม่รู้จัก Angular/store ทำแค่ "รับข้อมูล → วาด" */
export class RulerPainter {
  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  paint(s: RulerState): void {
    this.paintBackground(s);
    this.paintSelection(s);
    this.paintTicks(s);
    this.paintEdge(s);
    this.paintCursor(s);
  }

  /** พื้นหลัง + ช่วงของหน้ากระดาษ */
  private paintBackground(s: RulerState): void {
    const { ctx } = this;
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, s.width, s.height);
    const p0 = s.origin;
    const p1 = s.origin + s.pageMm * s.pxPerMm;
    ctx.fillStyle = COLORS.page;
    if (s.horizontal) ctx.fillRect(p0, 0, p1 - p0, s.height);
    else ctx.fillRect(0, p0, s.width, p1 - p0);
  }

  /** แถบสีบอกช่วงของวัตถุที่เลือก */
  private paintSelection(s: RulerState): void {
    if (!s.selection) return;
    const a = s.origin + s.selection.start * s.pxPerMm;
    const size = Math.max(s.selection.size * s.pxPerMm, 1.5);
    this.ctx.fillStyle = COLORS.selection;
    if (s.horizontal) this.ctx.fillRect(a, 0, size, s.height);
    else this.ctx.fillRect(0, a, s.width, size);
  }

  /** ขีดและตัวเลข */
  private paintTicks(s: RulerState): void {
    const { ctx } = this;
    const thick = s.horizontal ? s.height : s.width;
    const length = s.horizontal ? s.width : s.height;
    const ticks = rulerTicks(s.pxPerMm, s.origin, length);

    ctx.strokeStyle = COLORS.tick;
    ctx.fillStyle = COLORS.label;
    ctx.lineWidth = 1;
    ctx.font = '10px "IBM Plex Mono", ui-monospace, Consolas, monospace';
    ctx.textBaseline = 'top';

    ctx.beginPath();
    for (const t of ticks) {
      const p = Math.round(t.px) + 0.5;
      const len = t.kind === 'major' ? thick * 0.62 : t.kind === 'mid' ? thick * 0.42 : thick * 0.24;
      if (s.horizontal) {
        ctx.moveTo(p, thick);
        ctx.lineTo(p, thick - len);
      } else {
        ctx.moveTo(thick, p);
        ctx.lineTo(thick - len, p);
      }
    }
    ctx.stroke();

    for (const t of ticks) {
      if (!t.label) continue;
      if (s.horizontal) {
        ctx.fillText(t.label, t.px + 3, 2);
      } else {
        ctx.save();
        ctx.translate(2, t.px + 3 + ctx.measureText(t.label).width);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(t.label, 0, 0);
        ctx.restore();
      }
    }
  }

  /** เส้นขอบด้านที่ติดพื้นที่ทำงาน */
  private paintEdge(s: RulerState): void {
    const { ctx } = this;
    ctx.strokeStyle = COLORS.edge;
    ctx.beginPath();
    if (s.horizontal) {
      ctx.moveTo(0, s.height - 0.5);
      ctx.lineTo(s.width, s.height - 0.5);
    } else {
      ctx.moveTo(s.width - 0.5, 0);
      ctx.lineTo(s.width - 0.5, s.height);
    }
    ctx.stroke();
  }

  /** เส้นแดง + สามเหลี่ยมตามเมาส์ */
  private paintCursor(s: RulerState): void {
    if (s.cursorMm === null) return;
    const length = s.horizontal ? s.width : s.height;
    const c = s.origin + s.cursorMm * s.pxPerMm;
    if (c < 0 || c > length) return;

    const { ctx } = this;
    const p = Math.round(c) + 0.5;
    ctx.strokeStyle = COLORS.cursor;
    ctx.fillStyle = COLORS.cursor;
    ctx.beginPath();
    if (s.horizontal) {
      ctx.moveTo(p, 0);
      ctx.lineTo(p, s.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p - 4, 0);
      ctx.lineTo(p + 4, 0);
      ctx.lineTo(p, 6);
    } else {
      ctx.moveTo(0, p);
      ctx.lineTo(s.width, p);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p - 4);
      ctx.lineTo(0, p + 4);
      ctx.lineTo(6, p);
    }
    ctx.closePath();
    ctx.fill();
  }
}
