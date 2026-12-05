import { DraftSnapshot, ServerDraft, sameSnapshot } from '../../domain/draft';

/** ผลของการส่ง 1 ครั้ง (แปลงจากคำตอบ HTTP ที่ DraftApiService) */
export type PutResult =
  | { kind: 'saved'; revision: number }
  | { kind: 'conflict'; server: ServerDraft } // 409: เครื่องอื่นบันทึกไปก่อน
  | { kind: 'offline' } //                       ต่อไม่ได้/หมดเวลา → ลองใหม่
  | { kind: 'retry' } //                         เซิร์ฟเวอร์ผิดพลาดชั่วคราว (5xx) → ลองใหม่
  | { kind: 'rejected'; message: string }; //    ข้อมูลไม่ผ่านการตรวจ (400/413) → ลองอีกก็ไม่ผ่าน

export interface DraftTransport {
  put(baseRevision: number, snapshot: DraftSnapshot): Promise<PutResult>;
}

/** ตัวตั้งเวลา — แยกออกมาเพื่อให้ทดสอบได้โดยไม่ต้องรอเวลาจริง */
export interface Scheduler {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export type UploadStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error' | 'conflict';

export interface UploaderEvents {
  statusChanged(status: UploadStatus): void;
  /** เซิร์ฟเวอร์รับ snapshot นี้แล้วที่ revision นี้ */
  saved(revision: number, snapshot: DraftSnapshot): void;
  conflict(server: ServerDraft): void;
  rejected(message: string): void;
}

export interface UploaderOptions {
  debounceMs: number;
  maxBackoffMs: number;
}

/**
 * ส่งฉบับร่างขึ้นเซิร์ฟเวอร์: หน่วงรวมการแก้ถี่ๆ (debounce) · ส่งทีละครั้ง · ส่งซ้ำเมื่อเน็ตหลุด (backoff) · จัดการ "ชน"
 * ไม่รู้จัก Angular/HTTP/เวลาจริง — ทุกอย่างเข้ามาทาง transport และ scheduler (ดู core-check ที่ทดสอบด้วยของปลอม)
 *
 * สถานะภายใน (อย่างมาก 1 ใบ/ที่):
 *   pending   snapshot ล่าสุดที่รอส่ง (มีใบใหม่กว่า = ทับใบเก่า)
 *   inflight  snapshot ที่กำลังส่ง
 *   conflict  เซิร์ฟเวอร์ที่ชนอยู่ — หยุดส่งจนกว่าผู้ใช้เลือก keepMine/useTheirs
 */
export class DraftUploader {
  private readonly options: UploaderOptions;
  private base = 0;
  private pending: DraftSnapshot | null = null;
  private inflight: DraftSnapshot | null = null;
  private conflictWith: ServerDraft | null = null;
  private failures = 0;
  private timer: unknown = null;
  /** เพิ่มทุกครั้งที่ reset — คำตอบของการส่งรุ่นเก่าจะถูกทิ้ง */
  private generation = 0;
  private current: UploadStatus = 'idle';

  constructor(
    private readonly transport: DraftTransport,
    private readonly scheduler: Scheduler,
    private readonly events: UploaderEvents,
    options: Partial<UploaderOptions> = {},
  ) {
    this.options = { debounceMs: 400, maxBackoffMs: 30_000, ...options };
  }

  get baseRevision(): number {
    return this.base;
  }

  get status(): UploadStatus {
    return this.current;
  }

  /** มีงานที่ยังไม่ถึงเซิร์ฟเวอร์ (รอส่ง/กำลังส่ง/ติดชน) */
  get hasUnsent(): boolean {
    return this.pending !== null || this.inflight !== null;
  }

  get inConflict(): boolean {
    return this.conflictWith !== null;
  }

  /** เริ่มใหม่ (เปิดแอป/เปลี่ยนพื้นที่ทำงาน/รับงานจากเครื่องอื่น): ทิ้งงานค้างทั้งหมดและตั้ง revision */
  reset(baseRevision: number): void {
    this.generation++;
    this.cancelTimer();
    this.base = baseRevision;
    this.pending = null;
    this.inflight = null;
    this.conflictWith = null;
    this.failures = 0;
    this.setStatus('idle');
  }

  /** มีการแก้ใหม่ — รอสักครู่แล้วส่ง */
  submit(snapshot: DraftSnapshot): void {
    this.pending = snapshot;
    if (this.conflictWith) return; // หยุดรอผู้ใช้เลือก
    this.schedule(this.options.debounceMs);
  }

  /** ส่งเดี๋ยวนี้ (กลับมาออนไลน์/ซ่อนแท็บ) */
  flushNow(): void {
    if (this.conflictWith || this.inflight || !this.pending) return;
    this.schedule(0);
  }

  /** ผู้ใช้เลือก "คงฉบับเครื่องนี้": ส่งทับโดยยึด revision ล่าสุดของเซิร์ฟเวอร์ */
  keepMine(): void {
    const server = this.conflictWith;
    if (!server) return;
    this.conflictWith = null;
    this.base = server.revision;
    this.failures = 0;
    if (this.pending) this.schedule(0);
    else this.setStatus('saved');
  }

  /** ผู้ใช้เลือก "ใช้ฉบับของเครื่องอื่น": ทิ้งงานค้าง คืนฉบับเซิร์ฟเวอร์ให้ผู้เรียกไปโหลด */
  useTheirs(): ServerDraft | null {
    const server = this.conflictWith;
    if (!server) return null;
    this.reset(server.revision);
    this.setStatus('saved');
    return server;
  }

  // ---------------------------------------------------------------- ภายใน

  private schedule(ms: number): void {
    this.cancelTimer();
    this.timer = this.scheduler.set(() => {
      this.timer = null;
      void this.pump();
    }, ms);
  }

  private cancelTimer(): void {
    if (this.timer !== null) this.scheduler.clear(this.timer);
    this.timer = null;
  }

  /** ส่งใบที่รออยู่ 1 ใบ แล้วดูผล */
  private async pump(): Promise<void> {
    if (this.inflight || !this.pending || this.conflictWith) return;
    const gen = this.generation;
    const sent = this.pending;
    this.pending = null;
    this.inflight = sent;
    this.setStatus('saving');

    let result: PutResult;
    try {
      result = await this.transport.put(this.base, sent);
    } catch {
      result = { kind: 'offline' };
    }
    if (gen !== this.generation) return; // ระหว่างรอมีการ reset — คำตอบนี้ล้าสมัยแล้ว

    this.inflight = null;
    switch (result.kind) {
      case 'saved':
        this.accept(result.revision, sent);
        break;
      case 'conflict':
        // เนื้อหาเหมือนกันเป๊ะ (เช่น เครื่องเรากับอีกเครื่องแก้ตรงกัน/ส่งซ้ำหลังเน็ตหลุดแต่จริงๆ ถึงแล้ว) → รับ revision ไปเงียบๆ
        if (sameSnapshot(sent, result.server)) {
          this.accept(result.server.revision, sent);
        } else {
          this.pending ??= sent;
          this.conflictWith = result.server;
          this.setStatus('conflict');
          this.events.conflict(result.server);
        }
        break;
      case 'offline':
      case 'retry':
        this.pending ??= sent; // ใบใหม่กว่า (ถ้ามี) ทับใบนี้
        this.failures++;
        this.setStatus(result.kind === 'offline' ? 'offline' : 'error');
        this.schedule(this.backoffMs());
        break;
      case 'rejected':
        // ส่งซ้ำก็ไม่ผ่าน — ไม่วนลองเอง รอการแก้ครั้งถัดไปของผู้ใช้
        this.setStatus('error');
        this.events.rejected(result.message);
        if (this.pending) this.schedule(this.options.debounceMs);
        break;
    }
  }

  private accept(revision: number, snapshot: DraftSnapshot): void {
    this.base = revision;
    this.failures = 0;
    this.events.saved(revision, snapshot);
    if (this.pending) {
      this.schedule(0); // มีการแก้ใหม่ระหว่างส่ง → ส่งต่อทันที
    } else {
      this.setStatus('saved');
    }
  }

  /** 1s, 2s, 4s, … สูงสุด maxBackoffMs */
  private backoffMs(): number {
    return Math.min(this.options.maxBackoffMs, 1000 * 2 ** (this.failures - 1));
  }

  private setStatus(status: UploadStatus): void {
    if (this.current === status) return;
    this.current = status;
    this.events.statusChanged(status);
  }
}
