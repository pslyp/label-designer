import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { normalizeLayout } from '../domain/element-factory';
import { LayoutDoc } from '../domain/layout.model';

const BASE = '/api/layouts';

/** แปลงข้อผิดพลาดจาก API ให้เป็นข้อความที่อ่านรู้เรื่อง */
function explain(err: unknown): Error {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return new Error('เชื่อมต่อ API ไม่ได้ — ตรวจว่ารัน .NET API ที่พอร์ต 5080 แล้ว');
    const body = err.error as { error?: string } | string | null;
    if (body && typeof body === 'object' && body.error) return new Error(body.error);
    if (err.status === 413) return new Error('ไฟล์ใหญ่เกินกำหนด (สูงสุด 2 MB)');
    return new Error(`API ตอบกลับผิดพลาด (${err.status})`);
  }
  return err instanceof Error ? err : new Error(String(err));
}

/** เรียก .NET API: XML ⇄ เลย์เอาต์ */
@Injectable({ providedIn: 'root' })
export class LayoutApiService {
  private readonly http = inject(HttpClient);

  /** ส่งข้อความ XML ให้ API ตรวจและแปลงเป็นเลย์เอาต์ */
  parse(xml: string): Observable<LayoutDoc> {
    return this.http
      .post<unknown>(`${BASE}/parse`, xml, { headers: { 'Content-Type': 'application/xml' } })
      .pipe(map(normalizeLayout), catchError((e) => throwError(() => explain(e))));
  }

  /** ส่งเลย์เอาต์ให้ API สร้างเป็นข้อความ XML */
  serialize(doc: LayoutDoc): Observable<string> {
    return this.http
      .post(`${BASE}/serialize`, doc, { responseType: 'text' })
      .pipe(catchError((e) => throwError(() => explain(e))));
  }
}
