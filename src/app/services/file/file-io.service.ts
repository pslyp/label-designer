import { Injectable } from '@angular/core';
import { DownloadFileGateway } from './download-file.gateway';
import { FileGateway } from './file-gateway';
import { FsAccessFileGateway } from './fs-access-file.gateway';

/** จุดเข้าเดียวของงานไฟล์: เลือกวิธีที่เบราว์เซอร์รองรับ แล้วส่งต่อให้ */
@Injectable({ providedIn: 'root' })
export class FileIoService {
  private readonly gateway: FileGateway = FsAccessFileGateway.isSupported()
    ? new FsAccessFileGateway()
    : new DownloadFileGateway();

  open = (): ReturnType<FileGateway['open']> => this.gateway.open();

  save = (xml: string, suggestedName: string, asNew: boolean): ReturnType<FileGateway['save']> =>
    this.gateway.save(xml, suggestedName, asNew);

  forget = (): void => this.gateway.forget();
}
