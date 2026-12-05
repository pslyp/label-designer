import { FileGateway, OpenedFile, SaveResult } from './file-gateway';

/** เบราว์เซอร์อื่น: เลือกไฟล์ด้วย <input type=file> และ "บันทึก" ด้วยการดาวน์โหลด */
export class DownloadFileGateway implements FileGateway {
  async open(): Promise<OpenedFile | null> {
    const file = await this.pickWithInput();
    return file ? { text: await file.text(), name: file.name } : null;
  }

  async save(xml: string, suggestedName: string): Promise<SaveResult> {
    const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = suggestedName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { name: suggestedName, inPlace: false };
  }

  forget(): void {
    /* ไม่มีอะไรให้ลืม — ไม่เคยเก็บ handle */
  }

  private pickWithInput(): Promise<File | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.xml,application/xml,text/xml';
      input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
      input.addEventListener('cancel', () => resolve(null));
      input.click();
    });
  }
}
