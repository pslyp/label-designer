import { FileGateway, OpenedFile, SaveResult, isAbort } from './file-gateway';

/** ส่วนของ File System Access API ที่ใช้ (ยังไม่อยู่ใน lib.dom ของ TypeScript ทุกเวอร์ชัน) */
interface FsWritable {
  write(data: string): Promise<void>;
  close(): Promise<void>;
}
interface FsHandle {
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<FsWritable>;
  queryPermission?(d: { mode: 'readwrite' }): Promise<string>;
  requestPermission?(d: { mode: 'readwrite' }): Promise<string>;
}
interface FsPickerWindow {
  showOpenFilePicker?(o: unknown): Promise<FsHandle[]>;
  showSaveFilePicker?(o: unknown): Promise<FsHandle>;
}

const XML_TYPES = [
  { description: 'ไฟล์เลย์เอาต์ XML', accept: { 'application/xml': ['.xml'], 'text/xml': ['.xml'] } },
];

/** Chrome/Edge: จำ handle ของไฟล์ไว้ แล้ว "บันทึก" เขียนทับไฟล์เดิมได้เลย */
export class FsAccessFileGateway implements FileGateway {
  private handle: FsHandle | null = null;

  /** เบราว์เซอร์นี้ใช้ File System Access API ได้หรือไม่ */
  static isSupported(): boolean {
    const w = window as unknown as FsPickerWindow;
    return !!w.showOpenFilePicker && !!w.showSaveFilePicker;
  }

  private get win(): Required<FsPickerWindow> {
    return window as unknown as Required<FsPickerWindow>;
  }

  async open(): Promise<OpenedFile | null> {
    try {
      const [h] = await this.win.showOpenFilePicker({ types: XML_TYPES, multiple: false });
      const text = await (await h.getFile()).text();
      this.handle = h;
      return { text, name: h.name };
    } catch (e) {
      if (isAbort(e)) return null;
      throw e;
    }
  }

  async save(xml: string, suggestedName: string, asNew: boolean): Promise<SaveResult | null> {
    if (this.handle && !asNew && (await this.ensureWritable(this.handle))) {
      await this.write(this.handle, xml);
      return { name: this.handle.name, inPlace: true };
    }
    // ยังไม่มีไฟล์ / "บันทึกเป็น" / ไม่ได้สิทธิ์เขียน → เลือกที่เก็บใหม่
    try {
      const h = await this.win.showSaveFilePicker({ suggestedName, types: XML_TYPES });
      await this.write(h, xml);
      this.handle = h;
      return { name: h.name, inPlace: true };
    } catch (e) {
      if (isAbort(e)) return null;
      throw e;
    }
  }

  forget(): void {
    this.handle = null;
  }

  private async ensureWritable(h: FsHandle): Promise<boolean> {
    if (!h.queryPermission || !h.requestPermission) return true;
    if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
    return (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
  }

  private async write(h: FsHandle, data: string): Promise<void> {
    const w = await h.createWritable();
    try {
      await w.write(data);
    } finally {
      await w.close();
    }
  }
}
