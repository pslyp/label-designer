/* ตรวจตรรกะล้วนๆ ที่ไม่พึ่ง Angular/Konva: npm run check:core */
import { snapMm, clamp } from '../src/app/domain/geometry';
import { rulerTicks, formatMm } from '../src/app/domain/ruler-ticks';
import { barsPath, qrPath } from '../src/app/rendering/renderers/art';
import { createElement, normalizeLayout, nextElementId } from '../src/app/domain/element-factory';
import { INK, LayoutDoc } from '../src/app/domain/layout.model';
import { DraftSnapshot, LocalDraft, ServerDraft, deepEqual, reconcileOnStart, sameSnapshot, toServerDraft } from '../src/app/domain/draft';
import { codeFromHash, encodeBase64Url, hashFor, isWorkspaceCode, newWorkspaceCode, parseWorkspaceInput } from '../src/app/domain/workspace-code';
import { DraftTransport, DraftUploader, PutResult, Scheduler, UploadStatus } from '../src/app/services/draft/draft-uploader';
import { Box, centerOf, cornerOf, lineBoxFrom, lineEndpoints, normalizeAngle, originFromCorner, snapAngle } from '../src/app/domain/rotation';
import { moveInOrder } from '../src/app/domain/z-order';
import { History } from '../src/app/domain/history';
import { PageSetup } from '../src/app/domain/page-setup';
import { SheetLayout } from '../src/app/domain/sheet-layout';
import { PAGE_PRESETS, inferPageType, isPageType, sizeFor } from '../src/app/domain/page-presets';

let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (!cond) {
    failed++;
    console.error('FAIL:', msg);
  } else {
    console.log('ok  :', msg);
  }
}

// snap
ok(snapMm(3.26, 0.5) === 3.5, 'snap 3.26 -> 3.5');
ok(snapMm(3.24, 0.5) === 3, 'snap 3.24 -> 3');
ok(snapMm(1.234, 0) === 1.23, 'no snap rounds to 0.01');
ok(clamp(5, 0, 3) === 3 && clamp(-1, 0, 3) === 0, 'clamp');
ok(formatMm(5) === '5' && formatMm(2.5) === '2.5', 'formatMm');

// ruler: 10 px/mm, origin at 24px, 600px long -> major every 5 mm, minor every 1 mm
const t = rulerTicks(10, 24, 600);
const majors = t.filter((x) => x.kind === 'major');
ok(majors[0].mm === 0 && majors[1].mm === 5, 'ruler majors start 0,5');
ok(majors[0].px === 24 && majors[1].px === 74, 'ruler px positions follow origin');
ok(t.every((x) => x.px >= -1 && x.px <= 601), 'ruler ticks stay inside the visible range');
ok(t.some((x) => x.mm === 1 && x.kind === 'minor'), 'ruler has 1mm minor ticks');
// negative range (origin scrolled right) still labels negative mm
const neg = rulerTicks(10, 200, 400).filter((x) => x.kind === 'major' && x.mm < 0);
ok(neg.length > 0 && neg.every((x) => x.label!.startsWith('-')), 'negative mm labelled');
// zoomed out (1 px/mm): coarse majors, labels never closer than 40px
const far = rulerTicks(1, 0, 800);
const farMajors = far.filter((x) => x.kind === 'major');
ok(farMajors[1].mm - farMajors[0].mm === 50, 'zoomed-out ruler uses 50mm majors');
ok(farMajors.every((x, i) => i === 0 || x.px - farMajors[i - 1].px >= 40), 'major labels are >= 40px apart');
// always terminates & non-empty for extreme zooms
ok(rulerTicks(120, -5000, 900).length > 0, 'extreme zoom-in produces ticks');

// art
ok(barsPath().startsWith('M2 0h'), 'barcode path starts at x=2');
ok(qrPath().includes('M0 0h1v1h-1z'), 'qr has top-left finder module');

// models
/** เลย์เอาต์ตัวอย่างสำหรับทดสอบ (ฉลาก 50×30 มม. 8 วัตถุ) */
function sampleLayout(): LayoutDoc {
  const kinds = ['image', 'text', 'text', 'text', 'line', 'barcode', 'qr', 'text'] as const;
  return {
    name: 'ฉลากทดสอบ',
    pageType: 'Label',
    pageWidth: 50,
    pageHeight: 30,
    elements: kinds.map((k, i) => ({ ...createElement(k, `e${i}`), color: INK })),
  };
}
const doc = sampleLayout();
ok(doc.elements.length === 8, 'sample doc has 8 elements');
ok(new Set(doc.elements.map((e) => e.id)).size === 8, 'sample doc ids are unique');
const n = normalizeLayout({
  name: null,
  pageWidth: 60,
  pageHeight: 40,
  elements: [
    { id: 'a', type: 'text', x: 1, y: 2, w: 3, h: 4, text: null, fontSize: null },
    { id: 'b', type: 'bogus' },
    { type: 'text' },
  ],
});
ok(n.elements.length === 1, 'normalize drops unknown kinds / missing ids');
ok(n.elements[0].fontSize === 10 && n.elements[0].text === 'ข้อความใหม่', 'normalize fills null with defaults');
ok(n.name === '', 'normalize null name -> empty');
ok(createElement('line', 'x').h === 0.3, 'line default thickness');

// page presets
ok(PAGE_PRESETS.some((p) => p.id === 'A4' && p.w === 210 && p.h === 297), 'A4 preset is 210x297');
ok(PAGE_PRESETS.some((p) => p.id === 'A5' && p.w === 148 && p.h === 210), 'A5 preset is 148x210');
ok(sizeFor('A4', false, { w: 1, h: 1 }).w === 210 && sizeFor('A4', false, { w: 1, h: 1 }).h === 297, 'A4 portrait');
ok(sizeFor('A4', true, { w: 1, h: 1 }).w === 297 && sizeFor('A4', true, { w: 1, h: 1 }).h === 210, 'A4 landscape swaps');
ok(sizeFor('Label', false, { w: 1, h: 1 }).w === 30, 'label portrait is 30 wide');
const cu = sizeFor('Custom', true, { w: 40, h: 90 });
ok(cu.w === 90 && cu.h === 40, 'custom keeps size but follows orientation');
ok(inferPageType(148, 210) === 'A5' && inferPageType(210, 148) === 'A5', 'infer A5 in both orientations');
ok(inferPageType(50, 30) === 'Label', 'infer label 50x30');
ok(inferPageType(60, 40) === 'Custom', 'unknown size is Custom');
ok(isPageType('A4') && isPageType('Custom') && !isPageType('A9') && !isPageType(null), 'isPageType');
ok(normalizeLayout({ pageWidth: 210, pageHeight: 297 }).pageType === 'A4', 'old file without type is inferred');
ok(normalizeLayout({ pageType: 'A5', pageWidth: 148, pageHeight: 210 }).pageType === 'A5', 'explicit type kept');
ok(normalizeLayout({ pageType: 'Bogus', pageWidth: 61, pageHeight: 33 }).pageType === 'Custom', 'invalid type falls back to Custom');


// history (undo/redo)
const h = new History<number>(3);
ok(!h.canUndo && !h.canRedo, 'history starts empty');
h.record(1); h.record(2);
ok(h.canUndo && h.undo(3) === 2 && h.canRedo, 'undo returns previous value');
ok(h.redo(2) === 3 && !h.canRedo, 'redo returns the undone value');
h.record(4);
ok(h.undo(5) === 4 && h.redo(4) === 5, 'undo/redo round trip');
h.record(6);
ok(!h.canRedo, 'recording clears redo');
const lim = new History<number>(2);
lim.record(1); lim.record(2); lim.record(3);
ok(lim.undo(4) === 3 && lim.undo(3) === 2 && lim.undo(2) === undefined, 'history keeps only `limit` entries');
lim.clear();
ok(!lim.canUndo, 'history clear');

// page setup
const lab = new PageSetup('Label', 50, 30);
ok(lab.landscape, 'label 50x30 is landscape');
const a4 = lab.withType('A4');
ok(a4.type === 'A4' && a4.width === 297 && a4.height === 210, 'A4 keeps landscape orientation');
ok(a4.withOrientation(false).width === 210 && a4.withOrientation(false).type === 'A4', 'orientation swaps size, keeps type');
ok(a4.withOrientation(true) === a4, 'same orientation returns the same object');
ok(lab.withType('Custom').width === 50 && lab.withType('Custom').type === 'Custom', 'Custom keeps size');
ok(new PageSetup('A5', 148, 210).withWidth(100).type === 'Custom', 'manual width change -> Custom');
ok(new PageSetup('Custom', 148, 200).withHeight(210).type === 'A5', 'manual size matching a preset -> that preset');

// sheet layout
const small = SheetLayout.defaultsFor(50, 30);
ok(small.cols === 4 && small.rows === 9 && small.count === 48 && small.top === 13.5, 'defaults for a small label');
const big = SheetLayout.defaultsFor(148, 210);
ok(big.cols === 1 && big.rows === 1 && big.left === 0 && big.top === 0, 'defaults for A5 on A4');
const sl = new SheetLayout(50, 30, small);
ok(sl.perSheet === 36 && sl.sheetCount === 2, '4x9 grid -> 36/sheet, 48 labels -> 2 sheets');
ok(sl.fits, '4x(50x30) fits A4');
ok(!new SheetLayout(60, 30, { ...small, cols: 4 }).fits, '4x60mm + 5mm margin does not fit A4');
const r2 = sl.range(2);
ok(r2.first === 37 && r2.last === 48, 'range of sheet 2');
ok(sl.clampPage(99) === 2 && sl.clampPage(0) === 1, 'clampPage');
const c2 = sl.cells(1);
ok(c2.length === 36 && c2.filter((c) => c.filled).length === 12, 'sheet 2 has 12 filled cells');
ok(c2[0].x === 5 && c2[0].y === 13.5 && c2[1].x === 55 && c2[4].y === 43.5, 'cell positions follow margins');

// element factory
ok(nextElementId('qr', [createElement('qr', 'qr_1'), createElement('qr', 'qr_2')]) === 'qr_3', 'next id skips used ones');
ok(createElement('text', 't').text === 'ข้อความใหม่' && createElement('rect', 'r').fill === 'none', 'kind-specific defaults');




// ---------------------------------------------------------------- หมุน / เส้นเฉียง
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
ok(normalizeAngle(-90) === 270 && normalizeAngle(450) === 90 && normalizeAngle(359.96) === 0 && normalizeAngle(NaN) === 0, 'normalizeAngle');
const rb: Box = { x: 10, y: 20, w: 8, h: 4, rotation: 0 };
const c0 = cornerOf(rb);
ok(near(c0.x, 10) && near(c0.y, 20), 'corner of unrotated box is its x,y');
for (const rot of [0, 30, 90, 137.5, 270]) {
  const b = { ...rb, rotation: rot };
  const corner = cornerOf(b);
  const back = originFromCorner(corner, b.w, b.h, rot);
  ok(near(back.x, b.x) && near(back.y, b.y), `corner/origin round trip at ${rot}deg`);
}
const c90 = cornerOf({ ...rb, rotation: 90 });
ok(near(c90.x, 16) && near(c90.y, 18), 'rotating 90deg keeps the centre (14,22): corner moves to (16,18)');
const ln: Box = { x: 0, y: 9.85, w: 20, h: 0.3, rotation: 0 };
const [e1, e2] = lineEndpoints(ln);
ok(near(e1.x, 0) && near(e1.y, 10) && near(e2.x, 20) && near(e2.y, 10), 'horizontal line endpoints');
const diag = lineBoxFrom({ x: 0, y: 0 }, { x: 10, y: 10 }, 0.3);
ok(near(diag.w, Math.hypot(10, 10)) && near(diag.rotation, 45) && near(centerOf(diag).x, 5) && near(centerOf(diag).y, 5), 'diagonal line box: length, 45deg, centre');
const [d1, d2] = lineEndpoints(diag);
ok(near(d1.x, 0) && near(d1.y, 0) && near(d2.x, 10) && near(d2.y, 10), 'line box -> endpoints round trip');
ok(lineBoxFrom({ x: 5, y: 5 }, { x: 0, y: 5 }, 0.3).rotation === 180 && lineBoxFrom({ x: 0, y: 5 }, { x: 0, y: 0 }, 0.3).rotation === 270, 'line angle directions');
const sn = snapAngle({ x: 0, y: 0 }, { x: 10, y: 1 }, 15);
ok(near(sn.y, 0) && sn.x > 10, 'snapAngle snaps to the nearest 15deg (near-horizontal -> horizontal)');
ok(normalizeLayout({ elements: [{ id: 'a', type: 'line', rotation: -45 }] }).elements[0].rotation === 315, 'rotation normalized from file');
ok(normalizeLayout({ elements: [{ id: 'a', type: 'line' }] }).elements[0].rotation === 0, 'old file without rotation -> 0');

// ---------------------------------------------------------------- ลำดับซ้อน
const zs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const ids = (l: readonly { id: string }[]): string => l.map((x) => x.id).join('');
ok(ids(moveInOrder(zs, 'a', 'forward')) === 'bac' && ids(moveInOrder(zs, 'c', 'backward')) === 'acb', 'z-order one step');
ok(ids(moveInOrder(zs, 'a', 'front')) === 'bca' && ids(moveInOrder(zs, 'c', 'back')) === 'cab', 'z-order to ends');
ok(moveInOrder(zs, 'c', 'front') === zs && moveInOrder(zs, 'a', 'back') === zs && moveInOrder(zs, 'zz', 'front') === zs, 'z-order no-op returns same array');
ok(ids(zs) === 'abc', 'z-order does not mutate input');

// ---------------------------------------------------------------- workspace code
const fixedBytes = (b: Uint8Array): void => b.forEach((_, i) => (b[i] = i * 17));
const wsCode = newWorkspaceCode(fixedBytes);
ok(wsCode.length === 22 && isWorkspaceCode(wsCode), 'workspace code is 22 url-safe chars');
ok(encodeBase64Url(new Uint8Array([0xfb, 0xff])) === '-_8', 'base64url uses - and _');
ok(encodeBase64Url(new Uint8Array([102, 111, 111])) === 'Zm9v', 'base64 of "foo"');
ok(!isWorkspaceCode('short') && !isWorkspaceCode('a'.repeat(22) + '!') && !isWorkspaceCode(null), 'invalid codes rejected');
ok(codeFromHash(hashFor(wsCode)) === wsCode && codeFromHash('#x=1') === null && codeFromHash('#ws=bad') === null, 'code from URL hash');
ok(parseWorkspaceInput(` https://x.test/app/${hashFor(wsCode)} `) === wsCode && parseWorkspaceInput(wsCode) === wsCode, 'parse pasted link or bare code');
ok(parseWorkspaceInput('hello') === null, 'garbage input rejected');

// ---------------------------------------------------------------- draft: เทียบค่า
ok(deepEqual({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 }), 'deepEqual ignores key order');
ok(!deepEqual({ a: 1 }, { a: 2 }) && !deepEqual([1], [1, 2]) && !deepEqual({ a: 1 }, { a: 1, b: 2 }), 'deepEqual detects differences');
const snap = (layout: LayoutDoc | null, fileName = 'a.xml', dirty = false): DraftSnapshot => ({ layout, fileName, dirty });
ok(sameSnapshot(snap(sampleLayout()), snap(sampleLayout())), 'equal snapshots');
ok(!sameSnapshot(snap(sampleLayout()), snap(null)) && sameSnapshot(snap(null), snap(null)), 'null layout compare');
ok(!sameSnapshot(snap(sampleLayout()), snap(sampleLayout(), 'b.xml')) && !sameSnapshot(snap(sampleLayout()), snap(sampleLayout(), 'a.xml', true)), 'file name / dirty matter');
const moved = sampleLayout();
moved.elements[0].x = 9;
ok(!sameSnapshot(snap(sampleLayout()), snap(moved)), 'element change detected');
const sd = toServerDraft({ revision: 3, fileName: 'x.xml', dirty: true, layout: { name: null, pageWidth: 60, pageHeight: 40, elements: [] } });
ok(sd.revision === 3 && sd.dirty && sd.layout?.name === '' && sd.layout?.pageWidth === 60, 'toServerDraft normalizes');
ok(toServerDraft({}).revision === 0 && toServerDraft({}).layout === null && toServerDraft(null).fileName === '', 'toServerDraft handles empty');

// ---------------------------------------------------------------- draft: reconcileOnStart
const L = sampleLayout();
const local = (baseRevision: number, unsynced: boolean): LocalDraft => ({ ...snap(L), baseRevision, unsynced });
const serverAt = (revision: number): { reachable: true; draft: ServerDraft } => ({ reachable: true, draft: { ...snap(L, 's.xml'), revision } });
const none = { reachable: true as const, draft: { ...snap(null, ''), revision: 0 } };
const off = { reachable: false as const };
const act = (d: ReturnType<typeof reconcileOnStart>): string =>
  d.action === 'use-local' ? `local${d.push ? '+push' : ''}@${d.baseRevision}` : d.action === 'use-server' ? 'server' : 'empty';
ok(act(reconcileOnStart(null, off)) === 'empty', 'offline, nothing -> empty');
ok(act(reconcileOnStart(local(2, true), off)) === 'local+push@2', 'offline, unsynced local -> local, push later');
ok(act(reconcileOnStart(local(2, false), off)) === 'local@2', 'offline, synced local -> local');
ok(act(reconcileOnStart(null, none)) === 'empty', 'server empty, no local -> empty');
ok(act(reconcileOnStart(local(5, false), none)) === 'local+push@0', 'server reset -> push local at base 0');
ok(act(reconcileOnStart(null, serverAt(4))) === 'server', 'no local, server has draft -> server');
ok(act(reconcileOnStart(local(4, true), serverAt(4))) === 'local+push@4', 'unsynced local, same base -> push');
ok(act(reconcileOnStart(local(3, true), serverAt(4))) === 'local+push@3', 'unsynced local, stale base -> push (uploader will hit 409)');
ok(act(reconcileOnStart(local(4, false), serverAt(4))) === 'local@4', 'synced local, same revision -> local, no push');
ok(act(reconcileOnStart(local(3, false), serverAt(4))) === 'server', 'synced local, server newer -> server');
ok(act(reconcileOnStart(local(9, false), serverAt(4))) === 'local+push@4', 'synced local, server older -> push at server revision');

// ---------------------------------------------------------------- DraftUploader (ตัวส่งปลอม + เวลาปลอม)
class FakeClock implements Scheduler {
  private tasks = new Map<number, { at: number; fn: () => void }>();
  private seq = 0;
  now = 0;
  set(fn: () => void, ms: number): unknown {
    const id = ++this.seq;
    this.tasks.set(id, { at: this.now + ms, fn });
    return id;
  }
  clear(h: unknown): void {
    this.tasks.delete(h as number);
  }
  get waiting(): number {
    return this.tasks.size;
  }
  /** เดินเวลาไปข้างหน้า รันงานที่ถึงกำหนดทีละอัน แล้วรอให้ promise ที่ค้างจบ */
  async advance(ms: number): Promise<void> {
    const end = this.now + ms;
    for (;;) {
      const next = [...this.tasks.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      this.tasks.delete(next[0]);
      this.now = Math.max(this.now, next[1].at);
      next[1].fn();
      await flush();
    }
    this.now = end;
  }
}
const flush = async (): Promise<void> => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

class FakeTransport implements DraftTransport {
  calls: { base: number; snapshot: DraftSnapshot }[] = [];
  private queue: ((call: { base: number; snapshot: DraftSnapshot }) => Promise<PutResult>)[] = [];
  nextReturns(...results: PutResult[]): void {
    results.forEach((r) => this.queue.push(async () => r));
  }
  nextHolds(): { release: (r: PutResult) => void } {
    let release!: (r: PutResult) => void;
    const p = new Promise<PutResult>((res) => (release = res));
    this.queue.push(() => p);
    return { release };
  }
  put(base: number, snapshot: DraftSnapshot): Promise<PutResult> {
    const call = { base, snapshot };
    this.calls.push(call);
    const handler = this.queue.shift();
    return handler ? handler(call) : Promise.resolve({ kind: 'saved', revision: base + 1 });
  }
}

function rig(opts?: { debounceMs?: number; maxBackoffMs?: number }) {
  const clock = new FakeClock();
  const transport = new FakeTransport();
  const log = { statuses: [] as UploadStatus[], saved: [] as number[], conflicts: [] as ServerDraft[], rejected: [] as string[] };
  const up = new DraftUploader(
    transport,
    clock,
    {
      statusChanged: (s) => log.statuses.push(s),
      saved: (r) => log.saved.push(r),
      conflict: (c) => log.conflicts.push(c),
      rejected: (m) => log.rejected.push(m),
    },
    opts,
  );
  return { clock, transport, log, up };
}
const docN = (n: number): DraftSnapshot => snap({ ...sampleLayout(), name: `v${n}` });

async function uploaderChecks(): Promise<void> {
  // debounce: แก้ถี่ๆ ส่งครั้งเดียวด้วยใบล่าสุด
  {
    const { clock, transport, log, up } = rig();
    up.reset(0);
    up.submit(docN(1));
    await clock.advance(200);
    up.submit(docN(2));
    await clock.advance(200);
    ok(transport.calls.length === 0, 'debounce: nothing sent before the quiet period ends');
    await clock.advance(300);
    ok(transport.calls.length === 1 && transport.calls[0].snapshot.layout?.name === 'v2', 'debounce: one request with the newest snapshot');
    ok(up.baseRevision === 1 && log.saved[0] === 1 && up.status === 'saved', 'saved advances base revision');
  }
  // แก้ระหว่างกำลังส่ง → ส่งต่อหลังจบ ด้วย revision ใหม่
  {
    const { clock, transport, up } = rig();
    up.reset(0);
    const hold = transport.nextHolds();
    up.submit(docN(1));
    await clock.advance(400);
    up.submit(docN(2));
    await clock.advance(500);
    ok(transport.calls.length === 1, 'in-flight: second send waits for the first');
    hold.release({ kind: 'saved', revision: 1 });
    await flush();
    await clock.advance(0);
    ok(transport.calls.length === 2 && transport.calls[1].base === 1 && transport.calls[1].snapshot.layout?.name === 'v2', 'in-flight: newer snapshot follows with base=1');
  }
  // เน็ตหลุด: ลองใหม่แบบ backoff 1s,2s,4s แล้วสำเร็จ
  {
    const { clock, transport, log, up } = rig();
    up.reset(0);
    transport.nextReturns({ kind: 'offline' }, { kind: 'offline' }, { kind: 'offline' });
    up.submit(docN(1));
    await clock.advance(400);
    ok(up.status === 'offline' && up.hasUnsent, 'offline: marked offline, work kept');
    await clock.advance(999);
    ok(transport.calls.length === 1, 'backoff 1s not elapsed');
    await clock.advance(1);
    ok(transport.calls.length === 2, 'retry after 1s');
    await clock.advance(2000);
    ok(transport.calls.length === 3, 'retry after 2s more');
    await clock.advance(4000);
    ok(transport.calls.length === 4 && up.status === 'saved' && !up.hasUnsent && log.saved.at(-1) === 1, 'retry after 4s succeeds');
    ok(transport.calls.every((c) => c.base === 0 && c.snapshot.layout?.name === 'v1'), 'retries resend the same data at the same base');
  }
  // backoff มีเพดาน
  {
    const { clock, transport, up } = rig({ maxBackoffMs: 3000 });
    up.reset(0);
    transport.nextReturns(...Array.from({ length: 6 }, () => ({ kind: 'offline' }) as PutResult));
    up.submit(docN(1));
    await clock.advance(400);
    await clock.advance(1000);
    await clock.advance(2000);
    const before = transport.calls.length;
    await clock.advance(3000);
    ok(transport.calls.length === before + 1, 'backoff capped at max');
  }
  // 409 เนื้อหาเหมือนกัน → รับ revision เงียบๆ
  {
    const { clock, log, transport, up } = rig();
    up.reset(0);
    const same = docN(1);
    transport.nextReturns({ kind: 'conflict', server: { ...same, revision: 7 } });
    up.submit(same);
    await clock.advance(400);
    ok(up.baseRevision === 7 && up.status === 'saved' && log.conflicts.length === 0, '409 with identical content is adopted silently');
  }
  // 409 จริง → หยุด รอเลือก; keepMine ส่งทับที่ base ใหม่
  {
    const { clock, log, transport, up } = rig();
    up.reset(2);
    transport.nextReturns({ kind: 'conflict', server: { ...docN(99), revision: 5 } });
    up.submit(docN(1));
    await clock.advance(400);
    ok(up.status === 'conflict' && up.inConflict && log.conflicts.length === 1, 'real conflict is reported');
    up.submit(docN(2));
    await clock.advance(5000);
    ok(transport.calls.length === 1, 'sending is paused during conflict');
    up.keepMine();
    await clock.advance(0);
    ok(transport.calls.length === 2 && transport.calls[1].base === 5 && transport.calls[1].snapshot.layout?.name === 'v2', 'keepMine resends newest at server revision');
    ok(up.status === 'saved' && up.baseRevision === 6, 'keepMine completes');
  }
  // useTheirs: ทิ้งงานค้าง คืนฉบับเซิร์ฟเวอร์
  {
    const { clock, transport, up } = rig();
    up.reset(0);
    transport.nextReturns({ kind: 'conflict', server: { ...docN(99), revision: 3 } });
    up.submit(docN(1));
    await clock.advance(400);
    const theirs = up.useTheirs();
    ok(theirs?.revision === 3 && up.baseRevision === 3 && !up.hasUnsent && !up.inConflict, 'useTheirs adopts server draft and drops pending work');
  }
  // rejected: ไม่ลองซ้ำเอง
  {
    const { clock, transport, log, up } = rig();
    up.reset(0);
    transport.nextReturns({ kind: 'rejected', message: 'bad' });
    up.submit(docN(1));
    await clock.advance(400);
    await clock.advance(60000);
    ok(transport.calls.length === 1 && up.status === 'error' && log.rejected[0] === 'bad', 'rejected is reported and not retried automatically');
    up.submit(docN(2));
    await clock.advance(400);
    ok(transport.calls.length === 2, 'next user edit tries again');
  }
  // reset ระหว่างส่ง: คำตอบเก่าถูกทิ้ง
  {
    const { clock, transport, log, up } = rig();
    up.reset(0);
    const hold = transport.nextHolds();
    up.submit(docN(1));
    await clock.advance(400);
    up.reset(10);
    hold.release({ kind: 'saved', revision: 1 });
    await flush();
    ok(up.baseRevision === 10 && log.saved.length === 0, 'stale response after reset is ignored');
  }
  // flushNow ส่งทันที
  {
    const { clock, transport, up } = rig();
    up.reset(0);
    up.submit(docN(1));
    up.flushNow();
    await clock.advance(0);
    ok(transport.calls.length === 1, 'flushNow sends without waiting for debounce');
  }
}


declare const process: { exit(code: number): never };
function finish(): void {
  if (failed) {
    console.error(`\n${failed} check(s) failed`);
    process.exit(1);
  }
  console.log('\nall core checks passed');
}
// ส่วนทดสอบตัวส่งเป็น async (ใช้เวลาปลอม จึงจบทันที)
uploaderChecks().then(finish, (e) => {
  console.error(e);
  process.exit(1);
});
