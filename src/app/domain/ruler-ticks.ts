import { round } from './geometry';

export interface RulerTick {
  mm: number;
  px: number;
  kind: 'major' | 'mid' | 'minor';
  label?: string;
}

interface RulerStep {
  major: number;
  minor: number;
}

const RULER_STEPS: RulerStep[] = [
  { major: 1, minor: 0.1 },
  { major: 2, minor: 0.5 },
  { major: 5, minor: 1 },
  { major: 10, minor: 1 },
  { major: 20, minor: 5 },
  { major: 50, minor: 10 },
  { major: 100, minor: 10 },
  { major: 200, minor: 50 },
  { major: 500, minor: 100 },
];

export function formatMm(mm: number): string {
  const r = round(mm, 1);
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/**
 * สร้างขีดไม้บรรทัดสำหรับช่วงจอ [0, lengthPx]
 * @param pxPerMm   px ต่อ 1 มม.
 * @param originPx  ตำแหน่ง px ของ 0 มม. บนแกนนี้
 */
export function rulerTicks(pxPerMm: number, originPx: number, lengthPx: number): RulerTick[] {
  const step =
    RULER_STEPS.find((s) => s.major * pxPerMm >= 40) ?? RULER_STEPS[RULER_STEPS.length - 1];
  const showMinor = step.minor * pxPerMm >= 4;
  const unit = showMinor ? step.minor : step.major;
  const n = Math.round(step.major / step.minor);

  const startMm = -originPx / pxPerMm;
  const endMm = (lengthPx - originPx) / pxPerMm;
  const i0 = Math.floor(startMm / unit);
  const i1 = Math.ceil(endMm / unit);

  const out: RulerTick[] = [];
  for (let i = i0; i <= i1; i++) {
    const mm = round(i * unit, 3);
    const px = originPx + mm * pxPerMm;
    if (px < -1 || px > lengthPx + 1) continue;

    let kind: RulerTick['kind'];
    if (!showMinor) kind = 'major';
    else if (i % n === 0) kind = 'major';
    else if (n % 2 === 0 && i % (n / 2) === 0) kind = 'mid';
    else kind = 'minor';

    out.push({ mm, px, kind, label: kind === 'major' ? formatMm(mm) : undefined });
  }
  return out;
}
