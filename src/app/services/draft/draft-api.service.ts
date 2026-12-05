import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { DraftSnapshot, ServerLookup, toServerDraft } from '../../domain/draft';
import { DraftTransport, PutResult } from './draft-uploader';
import { WorkspaceService } from './workspace.service';

const URL = '/api/draft';
const TIMEOUT_MS = 3000;

/** เรียก /api/draft — ทุกคำขอแนบรหัสพื้นที่ทำงานใน header X-Workspace */
@Injectable({ providedIn: 'root' })
export class DraftApiService implements DraftTransport {
  private readonly http = inject(HttpClient);
  private readonly workspace = inject(WorkspaceService);

  private headers(): { [name: string]: string } {
    return { 'X-Workspace': this.workspace.code() };
  }

  /** ฉบับร่างเต็มบนเซิร์ฟเวอร์ (ติดต่อไม่ได้ → reachable:false) */
  async fetchDraft(): Promise<ServerLookup> {
    try {
      const raw = await firstValueFrom(this.http.get<unknown>(URL, { headers: this.headers() }).pipe(timeout(TIMEOUT_MS)));
      return { reachable: true, draft: toServerDraft(raw) };
    } catch {
      return { reachable: false };
    }
  }

  /** เฉพาะเลข revision (ไว้เช็คเป็นระยะ) — ติดต่อไม่ได้ → null */
  async fetchRevision(): Promise<number | null> {
    try {
      const r = await firstValueFrom(
        this.http.get<{ revision?: number }>(`${URL}/revision`, { headers: this.headers() }).pipe(timeout(TIMEOUT_MS)),
      );
      return typeof r.revision === 'number' ? r.revision : null;
    } catch {
      return null;
    }
  }

  async put(baseRevision: number, snapshot: DraftSnapshot): Promise<PutResult> {
    const body = { baseRevision, fileName: snapshot.fileName, dirty: snapshot.dirty, layout: snapshot.layout };
    try {
      const r = await firstValueFrom(
        this.http.put<{ revision: number }>(URL, body, { headers: this.headers() }).pipe(timeout(TIMEOUT_MS * 3)),
      );
      return { kind: 'saved', revision: r.revision };
    } catch (e) {
      return this.explain(e);
    }
  }

  private explain(e: unknown): PutResult {
    if (!(e instanceof HttpErrorResponse)) return { kind: 'offline' }; // timeout ฯลฯ
    if (e.status === 0) return { kind: 'offline' };
    const body = e.error as { error?: string; current?: unknown } | null;
    if (e.status === 409 && body?.current) return { kind: 'conflict', server: toServerDraft(body.current) };
    if (e.status === 400 || e.status === 413) {
      return { kind: 'rejected', message: body?.error ?? (e.status === 413 ? 'งานใหญ่เกินกำหนด (2 MB)' : 'ข้อมูลไม่ถูกต้อง') };
    }
    return { kind: 'retry' };
  }
}
