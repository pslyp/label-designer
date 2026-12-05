import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { DraftSnapshot, LocalDraft, ServerDraft, StartDecision, reconcileOnStart } from '../../domain/draft';
import { DocumentStore } from '../../state/document.store';
import { NoticeService } from '../../state/notice.service';
import { DraftApiService } from './draft-api.service';
import { DraftUploader, UploadStatus } from './draft-uploader';
import { LocalDraftStore } from './local-draft.store';
import { WorkspaceService } from './workspace.service';

const POLL_MS = 10_000;

/**
 * ผู้ประสานงานระบบ "บันทึกสถานะอัตโนมัติ"
 *
 *   ทุกการแก้ไข ─► เขียนลงเครื่องทันที (LocalDraftStore) ─► DraftUploader ส่งขึ้นเซิร์ฟเวอร์ (หน่วง ~0.4 วิ, ลองใหม่เมื่อเน็ตหลุด)
 *   เปิดแอป      ─► ถามเซิร์ฟเวอร์ + ดูฉบับในเครื่อง ─► reconcileOnStart ตัดสินว่าจะกู้ฉบับไหน
 *   ทุก ~10 วิ / เมื่อกลับมาที่แท็บ ─► เช็ค revision ถ้าเครื่องอื่นอัปเดตและเรายังไม่มีงานค้าง ก็โหลดตามมา
 *
 * ส่วนที่เป็นตรรกะล้วน (ตัดสินใจ/ส่งซ้ำ/ชน) อยู่ที่ domain/draft.ts และ draft-uploader.ts — คลาสนี้แค่ต่อเข้ากับ Angular
 */
@Injectable({ providedIn: 'root' })
export class DraftSyncService {
  private readonly docs = inject(DocumentStore);
  private readonly workspace = inject(WorkspaceService);
  private readonly local = inject(LocalDraftStore);
  private readonly api = inject(DraftApiService);
  private readonly notices = inject(NoticeService);

  /** กำลังกู้งานตอนเปิดแอป (ยังไม่ควรแสดงหน้าว่าง) */
  readonly restoring = signal(true);
  readonly status = signal<UploadStatus>('idle');
  readonly lastSavedAt = signal<Date | null>(null);
  /** มีค่า = เครื่องอื่นบันทึกชนกับเรา ต้องให้ผู้ใช้เลือก */
  readonly conflict = signal<ServerDraft | null>(null);

  private readonly uploader = new DraftUploader(
    this.api,
    { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h as number) },
    {
      statusChanged: (s) => this.status.set(s),
      saved: (rev, snap) => this.onSaved(rev, snap),
      conflict: (server) => this.conflict.set(server),
      rejected: (msg) => this.notices.show('error', `บันทึกฉบับร่างขึ้นเซิร์ฟเวอร์ไม่ได้: ${msg}`),
    },
  );

  /** snapshot ล่าสุดที่ "เรา" รู้อยู่แล้ว (แก้เองหรือโหลดมาเอง) — ใช้แยกการแก้ของผู้ใช้ออกจากการโหลดงาน */
  private observed: DraftSnapshot | null = null;
  private polling = false;

  constructor() {
    effect(() => {
      const snapshot = this.readSnapshot(); // อ่าน signal ที่นี่ทั้งสามตัวเพื่อให้ effect ติดตาม
      if (this.restoring()) return;
      untracked(() => this.onEdited(snapshot));
    }, { allowSignalWrites: true }); // onEdited อาจทำให้สถานะการส่งเปลี่ยน (เขียน signal)
  }

  // ============================================================ เริ่มต้น / เปลี่ยนพื้นที่ทำงาน

  /** เรียกครั้งเดียวตอนเปิดแอป */
  async start(): Promise<void> {
    await this.restore();
    this.listenForWakeups();
    setInterval(() => void this.poll(), POLL_MS);
  }

  /** เปลี่ยนไปพื้นที่ทำงานอื่น (วางรหัสจากเครื่องอื่น) แล้วกู้งานของพื้นที่นั้น */
  async switchWorkspace(code: string): Promise<void> {
    this.restoring.set(true);
    this.conflict.set(null);
    this.uploader.reset(0);
    this.docs.clear();
    this.workspace.use(code);
    await this.restore();
  }

  private async restore(): Promise<void> {
    const code = this.workspace.code();
    const local = this.local.read(code);
    const lookup = await this.api.fetchDraft();
    this.apply(reconcileOnStart(local, lookup));
    this.restoring.set(false);
  }

  private apply(decision: StartDecision): void {
    switch (decision.action) {
      case 'empty':
        this.docs.clear();
        this.observed = this.readSnapshot();
        this.uploader.reset(decision.baseRevision);
        break;
      case 'use-server':
        this.adoptServer(decision.server);
        break;
      case 'use-local': {
        this.show(decision.local);
        this.uploader.reset(decision.baseRevision);
        if (decision.push) {
          this.saveLocal(decision.local, decision.baseRevision, true);
          this.uploader.submit(this.observed!);
        } else {
          this.saveLocal(decision.local, decision.baseRevision, false);
          this.status.set('saved');
        }
        break;
      }
    }
  }

  // ============================================================ การแก้ไขของผู้ใช้

  private onEdited(snapshot: DraftSnapshot): void {
    const seen = this.observed;
    if (seen && seen.layout === snapshot.layout && seen.fileName === snapshot.fileName && seen.dirty === snapshot.dirty) return;
    this.observed = snapshot;
    this.local.write(this.workspace.code(), { ...snapshot, baseRevision: this.uploader.baseRevision, unsynced: true });
    this.uploader.submit(snapshot);
  }

  private onSaved(revision: number, sent: DraftSnapshot): void {
    this.lastSavedAt.set(new Date());
    const now = this.readSnapshotUntracked();
    // ระหว่างส่งอาจมีการแก้ใหม่แล้ว → ฉบับในเครื่องยังถือว่า "ยังไม่ส่ง"
    const upToDate = now.layout === sent.layout && now.fileName === sent.fileName && now.dirty === sent.dirty;
    this.local.write(this.workspace.code(), { ...now, baseRevision: revision, unsynced: !upToDate });
  }

  // ============================================================ ชน (เครื่องอื่นบันทึกก่อน)

  keepMine(): void {
    this.conflict.set(null);
    this.uploader.keepMine();
  }

  useTheirs(): void {
    const server = this.uploader.useTheirs();
    this.conflict.set(null);
    if (server) this.adoptServer(server);
  }

  // ============================================================ ตามเครื่องอื่น

  /** ถามเซิร์ฟเวอร์ว่ามีฉบับใหม่ไหม — โหลดเฉพาะเมื่อเราไม่มีงานค้าง (ไม่งั้นปล่อยให้ตัวส่งจัดการชน) */
  private async poll(): Promise<void> {
    if (this.polling || this.restoring() || document.hidden) return;
    if (this.uploader.hasUnsent || this.uploader.inConflict) return;
    this.polling = true;
    try {
      const revision = await this.api.fetchRevision();
      if (revision === null || revision <= this.uploader.baseRevision) return;
      const lookup = await this.api.fetchDraft();
      if (!lookup.reachable || this.uploader.hasUnsent || this.uploader.inConflict) return;
      if (lookup.draft.revision <= this.uploader.baseRevision) return;
      this.adoptServer(lookup.draft);
      this.notices.show('info', 'โหลดงานล่าสุดจากอีกเครื่องแล้ว');
    } finally {
      this.polling = false;
    }
  }

  /** กลับมาที่แท็บ/กลับมาออนไลน์ → เช็คและส่งค้างทันที; ซ่อนแท็บ → ส่งที่ค้างก่อน */
  private listenForWakeups(): void {
    const wake = (): void => {
      this.uploader.flushNow();
      void this.poll();
    };
    window.addEventListener('online', wake);
    window.addEventListener('focus', wake);
    document.addEventListener('visibilitychange', () => (document.hidden ? this.uploader.flushNow() : wake()));
  }

  /** มีงานที่ไม่ได้อยู่ทั้งในเครื่องและบนเซิร์ฟเวอร์ (ควรเตือนก่อนปิดแท็บ) */
  hasUnsafeChanges(): boolean {
    return !this.local.isWorking && this.uploader.hasUnsent;
  }

  // ============================================================ ภายใน

  /** ฉบับจากเซิร์ฟเวอร์ → แสดงในตัวแก้ไข และถือว่าตรงกันแล้ว (ไม่ส่งกลับ) */
  private adoptServer(server: ServerDraft): void {
    this.show(server);
    this.uploader.reset(server.revision);
    this.saveLocal(server, server.revision, false);
    this.status.set('saved');
    this.lastSavedAt.set(new Date());
  }

  /** ใส่ฉบับร่างลงตัวแก้ไข แล้วจำ snapshot ไว้ไม่ให้ effect นับว่าเป็นการแก้ */
  private show(draft: DraftSnapshot): void {
    if (draft.layout) this.docs.load(draft.layout, draft.fileName, draft.dirty);
    else this.docs.clear();
    this.observed = this.readSnapshotUntracked();
  }

  private saveLocal(draft: DraftSnapshot, baseRevision: number, unsynced: boolean): void {
    const copy: LocalDraft = { layout: draft.layout, fileName: draft.fileName, dirty: draft.dirty, baseRevision, unsynced };
    this.local.write(this.workspace.code(), copy);
  }

  private readSnapshot(): DraftSnapshot {
    const has = this.docs.hasDocument();
    return { layout: has ? this.docs.doc() : null, fileName: this.docs.fileName(), dirty: this.docs.dirty() };
  }

  private readSnapshotUntracked(): DraftSnapshot {
    return untracked(() => this.readSnapshot());
  }
}
