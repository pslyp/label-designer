# PrintDesk — เว็บออกแบบฉลาก/เอกสารพิมพ์

Angular 18 + Konva.js (หน้าเว็บ) และ .NET 8 minimal API (อ่าน/เขียนไฟล์เลย์เอาต์ XML)

## ความสามารถ

| ที่ขอ | ทำงานอย่างไร |
|---|---|
| สร้างเลย์เอาต์ใหม่ | ปุ่ม **ใหม่** เปิดหน้าต่างกำหนดค่าเริ่มต้น: **ชื่อ** · **ชนิด** (A3, A4, A5, A6, Letter, ฉลาก 50×30, กำหนดเอง) · **ทิศทาง** แนวตั้ง/แนวนอน · **ขนาด กว้าง×สูง (มม.)** พร้อมกรอบตัวอย่างสัดส่วน — เลือกชนิดแล้วขนาดเปลี่ยนตาม แก้ขนาดเองแล้วชนิดจะสลับเป็นชนิดที่ตรงกัน หรือ "กำหนดเอง" |
| ปรับค่าเลย์เอาต์ภายหลัง | คลิกพื้นที่ว่างบนกระดาษ (ไม่เลือกวัตถุใดๆ — กระดาษจะมีขอบสีเน้น) แผงคุณสมบัติด้านขวาจะแสดงชื่อ ชนิด ทิศทาง และขนาด ให้แก้ได้ทันที (เปลี่ยนขนาดแล้วจะจัดมุมมองให้พอดีจอ และย้อนกลับได้ด้วย Ctrl+Z) |
| เลือกไฟล์บนเครื่อง | ปุ่ม **เปิดไฟล์ XML** (Ctrl+O) เปิดหน้าต่างเลือกไฟล์ของระบบ |
| เริ่มต้นแบบไม่มีเลย์เอาต์ | เปิดแอปครั้งแรกเป็นหน้า "ยังไม่มีเลย์เอาต์" — กด **สร้างเลย์เอาต์ใหม่** หรือ **เปิดไฟล์ XML** เอง (ไม่มีเลย์เอาต์ตัวอย่างแล้ว) |
| หมุนวัตถุ + เส้นเฉียง | ทุกวัตถุหมุนได้: ลากจุดกลมเหนือกรอบ (ปัดที่ 0/45/90…° เมื่อใกล้) หรือกรอกที่ช่อง **หมุน (°)** / ปุ่มหมุน 90° ในแผงคุณสมบัติ · **เส้น** เลือกแล้วจะมีจุดจับที่ปลายทั้งสอง ลากไปทิศไหนก็ได้ = เส้นเฉียง (กด Shift ปัดมุมทีละ 15°) · ปรับขนาดสี่เหลี่ยม/วงรีแล้วความหนาเส้นขอบคงเดิมตลอดการลาก |
| บันทึกสถานะอัตโนมัติ | ทุกการแก้ไขถูกเก็บ **ในเบราว์เซอร์ทันที** และ **ส่งขึ้นเซิร์ฟเวอร์** (หน่วง ~0.4 วิ) — เน็ตหลุด/รีเฟรช/ปิดแล้วเปิดใหม่ ก็กลับมาทำต่อจากล่าสุด · ข้ามเครื่อง: กดป้ายสถานะที่หัวเว็บ → คัดลอกลิงก์ไปเปิดบนเครื่องอื่น (ดูหัวข้อ "บันทึกอัตโนมัติและข้ามเครื่อง") |
| อ่านไฟล์ layout เป็น XML | Angular ส่งข้อความ XML ไป `POST /api/layouts/parse` → API ตรวจและแปลงเป็นเลย์เอาต์ → วาดด้วย Konva |
| บันทึกกลับเป็นไฟล์ XML เหมือนเดิม | ปุ่ม **บันทึก** (Ctrl+S) ส่งเลย์เอาต์ไป `POST /api/layouts/serialize` แล้ว **เขียนทับไฟล์เดิม** บนเครื่อง (Chrome/Edge) · **บันทึกเป็น…** (Ctrl+Shift+S) เลือกที่เก็บใหม่ |
| แก้ไขข้อความ Konva.Text | ดับเบิลคลิกกล่องข้อความ (หรือเลือกแล้วกด Enter) → มี `<textarea>` วางทับตำแหน่ง/ฟอนต์/ขนาดเดียวกัน · Enter = ตกลง, Shift+Enter = ขึ้นบรรทัดใหม่, Esc = ยกเลิก |
| Ruler ตามเมาส์ | ไม้บรรทัดบน/ซ้าย (มม.) มีเส้นแดง+สามเหลี่ยมเลื่อนตามเมาส์ มีแถบสีบอกช่วงของวัตถุที่เลือก และเส้นไกด์ตัดกลางจอ (ปิดได้) |

อื่นๆ: **ลากเครื่องมือจากแถบซ้ายไปวางบนกระดาษ** เพื่อเพิ่มวัตถุ (วางตรงจุดที่ปล่อย; คีย์บอร์ด Enter/Space บนปุ่มเครื่องมือเพิ่มกลางกระดาษ), จัดตำแหน่งวัตถุชิดขอบกระดาษได้ที่แผงคุณสมบัติ (แนวนอน/แนวตั้ง; ข้อความมีส่วน "จัดตำแหน่งข้อความ" แยกระหว่างข้อความในกล่องกับกล่องบนกระดาษ), เพิ่ม/ลบ/ทำสำเนาวัตถุ (ข้อความ สี่เหลี่ยม วงรี เส้น รูป บาร์โค้ด QR), ลาก+ดึงจุดมุมปรับขนาด (ปัดทีละ 0.5 มม. วาดเฉพาะวัตถุที่เปลี่ยน ไม่กะพริบ), ลากเครื่องมือจากแถบซ้ายไปวางบนกระดาษ (หรือคลิกเพื่อเพิ่มกลางกระดาษ), จัดตำแหน่งในแผงคุณสมบัติ, ย้อนกลับ/ทำซ้ำ, ล็อก/ซ่อนวัตถุ (ที่แท็บเลเยอร์), แผงคุณสมบัติ + เลเยอร์, ตัวอย่างก่อนพิมพ์ A4 (พิมพ์หลายดวงต่อแผ่น)

คีย์ลัด: `Ctrl+Z/Y` ย้อน/ทำซ้ำ (ไม่มีปุ่มบนหน้าจอ ใช้คีย์ลัด) · `Ctrl+D` สำเนา · `Ctrl+C/X/V` คัดลอก/ตัด/วาง (วางเลื่อนทีละ 2 มม.) · `Ctrl+]` / `Ctrl+[` นำขึ้นหน้า/ส่งไปหลัง (+Shift = สุดปลาย) · `Ctrl+0` พอดีจอ · `Ctrl+=` / `Ctrl+-` ซูม · `Delete` ลบ · ลูกศร ขยับ 0.5 มม. (Shift = 5 มม.) · `Ctrl+ล้อเมาส์` ซูม · ล้อเมาส์ เลื่อน · `Space+ลาก` หรือปุ่มกลาง แพน

## รัน

ต้องมี .NET 8 SDK และ Node.js 20+

```bash
# เทอร์มินัล 1 — API ที่ http://localhost:5080
cd api/LabelDesigner.Api
dotnet run

# เทอร์มินัล 2 — เว็บที่ http://localhost:4200 (proxy /api ไป 5080 ให้แล้ว)
cd web
npm install
npm start
```

เปิด http://localhost:4200 แล้วลองกด **เปิดไฟล์ XML** เลือก `samples/label-50x30.xml`

### รวมเป็นแอปเดียว (production)

```bash
cd web && npm run build           # ได้ dist/web/browser
cp -r dist/web/browser/* ../api/LabelDesigner.Api/wwwroot/   # สร้างโฟลเดอร์ wwwroot ก่อน
cd ../api/LabelDesigner.Api && dotnet run
```

API เสิร์ฟหน้าเว็บจาก `wwwroot` เอง จึงไม่ต้องใช้ proxy/CORS

## รูปแบบไฟล์ XML

```xml
<?xml version="1.0" encoding="utf-8"?>
<layout version="1" name="ฉลากน้ำพริกหนุ่ม" unit="mm">
  <page type="Label" width="50" height="30" />
  <elements>
    <element type="text" id="name" name="ชื่อสินค้า" x="14" y="3" w="23" h="6"
             fontFamily="IBM Plex Sans Thai" fontSize="11" bold="true" italic="false"
             underline="false" align="left" color="#1E1D1A" bind="{{ชื่อสินค้า}}">
      <content xml:space="preserve">น้ำพริกหนุ่ม</content>
    </element>
    <element type="line" id="rule" x="3" y="13.4" w="44" h="0.3" color="#1E1D1A" />
  </elements>
</layout>
```

- หน่วยเป็น **มิลลิเมตร** ทั้งหมด (`fontSize` เป็น pt)
- `<page type="..." width height>`: `type` เป็น `A3` `A4` `A5` `A6` `Letter` `Label` หรือ `Custom` (ไม่ใส่ = `Custom`; ตอนเปิดไฟล์เก่าที่ไม่มี `type` แต่ขนาดตรงกับชนิดใดชนิดหนึ่ง แอปจะเดาชนิดให้) ขนาดจริงใช้จาก `width`/`height` เสมอ ทิศทางดูจาก กว้าง > สูง
- `type`: `text` · `rect` · `ellipse` · `line` · `image` · `barcode` · `qr`
- attribute เฉพาะชนิด: `text` (fontFamily fontSize bold italic underline align color bind + `<content>`), `rect`/`ellipse` (fill stroke strokeWidth, `fill="none"` = ไม่มีสีพื้น), `line`/`image`/`qr` (color), `barcode` (color digits bind)
- ทุก element: `id` (ไม่ซ้ำ, A-Z a-z 0-9 _ -), `x y w h`, ไม่บังคับ `name hidden locked rotation` — `rotation` เป็นองศาตามเข็มนาฬิกา (-360…360) หมุนรอบจุดกึ่งกลางของกล่อง `x y w h` (กล่องก่อนหมุน); ไม่ใส่ = 0 · **เส้นเฉียง** คือ `line` ที่มี `rotation` (ยาว `w`, หนา `h`)
- API จะปฏิเสธไฟล์ที่ผิดรูปแบบพร้อมข้อความบอกจุดที่ผิด (400) และไม่รับ DTD (กัน XXE), ไม่เกิน 500 วัตถุ, ไฟล์ไม่เกิน 2 MB
- ตอนบันทึก API อ่านไฟล์ที่เพิ่งสร้างกลับด้วยกฎชุดเดียวกัน เพื่อให้แน่ใจว่าเปิดกลับได้

ตัวอย่าง: `samples/label-50x30.xml`, `samples/shelf-tag-60x40.xml`

## โครงสร้างโค้ด

หลักคิด: **คลาส** สำหรับสิ่งที่มีสถานะ/วงจรชีวิต/หลายชนิดที่ทำงานต่างกัน (store, controller, renderer ต่อชนิด) ·
**ฟังก์ชันธรรมดา** สำหรับการคำนวณล้วนๆ · หนึ่งไฟล์ หนึ่งหน้าที่ · ลูกศรการพึ่งพาชี้ลงล่างเสมอ (ชั้นล่างไม่รู้จักชั้นบน)

### API (.NET)

```
Program.cs                    ประกอบบริการ + pipeline เท่านั้น
Endpoints/LayoutEndpoints.cs  /api/health · /api/layouts/parse · /api/layouts/serialize
Endpoints/DraftEndpoints.cs   /api/draft (GET · GET /revision · PUT) — ฉบับร่างต่อพื้นที่ทำงาน
Drafts/                       ระบบฉบับร่าง
  IDraftStore.cs              ที่เก็บ (interface) — สลับเป็นฐานข้อมูลได้โดยเขียนคลาสใหม่
  FileDraftStore.cs           เก็บเป็นไฟล์ JSON ใน App_Data/drafts (ชื่อไฟล์ = SHA-256 ของรหัส, เขียนแบบ atomic)
  DraftService.cs             ตรวจเลย์เอาต์ + เทียบ revision (ชน → 409) ภายใต้ล็อกเดียว
  WorkspaceKey.cs             อ่าน/ตรวจรหัสพื้นที่ทำงานจาก header X-Workspace
Models/                       LayoutDto · ElementDto (JSON camelCase)
Xml/
  LayoutXmlService.cs         จุดเข้าเดียว: Parse / Serialize (เขียนแล้วอ่านกลับตรวจเสมอ)
  LayoutXmlReader.cs          XML → LayoutDto   (กฎของ <layout>/<page>/<element> ที่ใช้ร่วมกัน)
  LayoutXmlWriter.cs          LayoutDto → XML
  LayoutRules.cs              ค่าคงที่/รูปแบบที่ตรวจ (จำนวนสูงสุด, id, สี, ชนิดกระดาษ)
  AttributeReader.cs          อ่าน attribute พร้อมตรวจค่า (Text/Number/Flag/Choice/Color)
  Codecs/                     ส่วน "เฉพาะชนิดวัตถุ" — 1 คลาสต่อชนิด ทำตาม IElementCodec
    TextCodec · ShapeCodec (rect+ellipse) · LineCodec · ImageCodec · BarcodeCodec · QrCodec
    ElementCodecRegistry      ถามด้วยชื่อชนิด → ได้ codec
```

### เว็บ (Angular) — `web/src/app/`

```
domain/     ข้อมูลและการคำนวณล้วนๆ (ไม่พึ่ง Angular/Konva ทดสอบได้ใน Node)
            layout.model · element-factory · page-presets · page-setup (ชนิด+ขนาดกระดาษ)
            history (undo/redo) · sheet-layout (วางฉลากบน A4) · geometry · ruler-ticks
            rotation (หมุน/มุมซ้ายบน/เส้นเฉียง) · z-order (ลำดับซ้อน)
            draft (ฉบับร่าง + ตารางตัดสินใจตอนเปิดแอป reconcileOnStart) · workspace-code (รหัสพื้นที่ทำงาน)
state/      สถานะของแอป (signals)
            document.store  เอกสาร + เลือก + undo/redo + ชื่อไฟล์     ← ทุกการแก้เอกสารผ่านที่นี่
            view.store      ซูม/แพน/ขนาดจอ/สวิตช์แสดงผล/โหมดหน้าจอ
            notice.service  ข้อความแจ้งเตือน
services/   งานที่คุยกับโลกภายนอก
            layout-api.service     เรียก .NET API
            file/                  FileGateway (interface) → FsAccessFileGateway (Chrome/Edge) · DownloadFileGateway
            layout-file.commands   ใหม่ · เปิด · บันทึก (ประสาน API + ไฟล์ + store + แจ้งเตือน)
            draft/                 บันทึกอัตโนมัติ
                                   draft-sync.service    ผู้ประสาน: เขียนในเครื่อง + ส่งขึ้นเซิร์ฟเวอร์ + กู้ตอนเปิด + ตามเครื่องอื่น
                                   draft-uploader        ตรรกะล้วน: debounce · ส่งทีละครั้ง · ส่งซ้ำ (backoff) · ชน (409)
                                   local-draft.store     localStorage · draft-api.service  เรียก /api/draft · workspace.service  รหัสพื้นที่ทำงาน
            keyboard-shortcuts · font.service
pages/      หน้าของแอป — แต่ละหน้าเป็นโฟลเดอร์ของตัวเอง
  design/   หน้า "ออกแบบ" (DesignPageComponent ประกอบทุกส่วนด้านล่าง)
            canvas/    พื้นที่ทำงาน Konva — CanvasComponent เป็นแค่ตัวประสาน ส่วนที่เหลือแยกตามหน้าที่
                       canvas-scene · paper-renderer · element-interactions · selection-controller
                       viewport-controller · pointer-tracker · text-editor-overlay · ruler.component + ruler-painter
            panels/    toolbar (คลิก = เพิ่มกลางกระดาษ · ลากไปวาง = เพิ่มตรงจุดที่ปล่อย)
                       properties/ properties-panel (แท็บ คุณสมบัติ/เลเยอร์) · element-properties · layout-properties · layers-panel
                                   text-alignment-section (จัดข้อความในกล่อง + จัดกล่องบนกระดาษ)
                                   shape-alignment-section (จัดกล่องบนกระดาษ) · page-position
            context-bar · status-bar
  empty/    หน้า "ยังไม่มีเลย์เอาต์" (สไตล์แยกที่ styles/empty-page.css)
  print/    หน้า "ตัวอย่างก่อนพิมพ์": print-preview + label-image-renderer (เรนเดอร์ฉลาก 1 ดวงเป็นภาพ)
rendering/  วาดวัตถุเป็นโหนด Konva (ใช้ร่วมทั้งหน้าออกแบบและหน้าพิมพ์): element-node-factory
            renderers/  ElementRenderer ต่อชนิด: text · shape(rect/ellipse) · line · image · barcode · qr
shell/      app-header (หัวเว็บที่ใช้ทุกหน้า) · sync-status (ป้ายสถานะบันทึกอัตโนมัติ) · sync-conflict-bar (แถบเลือกเมื่อชน)
dialogs/    new-layout-dialog · workspace-dialog (ลิงก์ทำงานต่อบนเครื่องอื่น)
dialogs/    new-layout-dialog
shared/     icon · icons · number-field · color-field · dom-utils
```

ทิศทางการพึ่งพา: `pages / shell / dialogs → rendering → domain` และ `pages → state → domain` และ `services → state → domain` (หน้าไม่พึ่งกันเอง)

### เพิ่มวัตถุชนิดใหม่ (เช่น `star`)

1. **API** — เขียน `Xml/Codecs/StarCodec.cs` (`Kinds`, `Read`, `Write`) แล้วใส่ใน `ElementCodecRegistry.CreateDefault()`
2. **domain** — เพิ่ม `'star'` ใน `ElementKind` และ `KIND_LABEL` (`layout.model.ts`) และค่าเริ่มต้นใน `createElement` (`element-factory.ts`)
3. **rendering** — เขียน `rendering/renderers/star.renderer.ts` (ทำตาม `ElementRenderer`) แล้วใส่ใน `ElementNodeFactory`
4. **UI** — ไอคอนใน `shared/icons.ts` (`KIND_ICON`) · ปุ่มใน `pages/design/panels/toolbar.component.ts` · ส่วนคุณสมบัติใน `pages/design/panels/properties/element-properties.component.html` ถ้ามีช่องเฉพาะ

### คำสั่งตรวจ

```bash
cd web && npm run check:core    # ตรวจตรรกะใน domain/ (ไม่ต้องติดตั้งอะไร)
```

## บันทึกอัตโนมัติและข้ามเครื่อง

```
แก้ไข ─► เก็บใน localStorage ทันที ─► ส่ง PUT /api/draft (หน่วง 0.4 วิ, ส่งทีละครั้ง, เน็ตหลุดลองใหม่ 1s→2s→4s…สูงสุด 30s)
เปิดแอป ─► อ่านฉบับในเครื่อง + GET /api/draft ─► reconcileOnStart เลือกฉบับที่จะกู้ (ตารางอยู่ใน domain/draft.ts และมีเทสต์)
ทุก ~10 วิ / กลับมาที่แท็บ / กลับมาออนไลน์ ─► เช็ค revision ถ้าเครื่องอื่นอัปเดตและเครื่องนี้ไม่มีงานค้าง → โหลดตาม
```

- **ไม่มีระบบล็อกอิน** — งานผูกกับ "รหัสพื้นที่ทำงาน" (สุ่ม 128 บิต) ที่อยู่ในส่วน `#ws=…` ของ URL และจำไว้ในเบราว์เซอร์ ใครมีลิงก์ก็เปิดงานเดียวกันได้ จึงถือเป็นความลับ (ส่วน `#` ไม่ถูกส่งไปกับ URL ของคำขอ; รหัสส่งใน header `X-Workspace` และเซิร์ฟเวอร์เก็บเป็นแฮช) ถ้าต้องการบัญชีผู้ใช้จริง ให้เปลี่ยนที่ `WorkspaceKey` (ฝั่ง API) กับ `WorkspaceService` (ฝั่งเว็บ) แล้วที่เหลือใช้เดิม
- **กันเขียนทับ**: ทุกการบันทึกส่ง `baseRevision`; ถ้าเครื่องอื่นบันทึกไปก่อน เซิร์ฟเวอร์ตอบ 409 — เนื้อหาเหมือนกันก็รับต่อเงียบๆ ไม่เหมือนกันจะขึ้นแถบให้เลือก "ใช้ฉบับของเครื่องอื่น" หรือ "คงฉบับเครื่องนี้ (ทับ)" (ระหว่างรอเลือกจะไม่ส่งอะไรเพิ่ม งานเครื่องนี้ยังอยู่ในเครื่อง)
- เก็บฉบับร่างเป็นไฟล์ที่ `App_Data/drafts` (ตั้งได้ที่ `Drafts:Directory`) — ฉบับร่างคือ "งานที่กำลังแก้" ไม่ใช่ไฟล์ XML; ปุ่ม **บันทึก** ยังเขียนไฟล์ XML เหมือนเดิม
- ป้ายสถานะ: กำลังบันทึก · บันทึกแล้ว · ออฟไลน์ (เก็บในเครื่องแล้ว) · ส่งไม่สำเร็จ · ขัดแย้ง
- ข้อจำกัด: ไม่ใช่การแก้พร้อมกันแบบ Google Docs (เครื่องอื่นเห็นภายใน ~10 วิหรือเมื่อสลับกลับมาที่แท็บ) · ช่องทางเขียนไฟล์ในที่เดิม (File System Access) จำข้ามรีเฟรช/ข้ามเครื่องไม่ได้ จึงกด **บันทึก** ครั้งแรกหลังกู้งานจะให้เลือกไฟล์ใหม่ · ไม่มีการล้างฉบับร่างเก่าบนเซิร์ฟเวอร์ · ที่เก็บแบบไฟล์ + ล็อกในหน่วยความจำ ใช้ได้กับเซิร์ฟเวอร์ตัวเดียว (หลายตัวให้เขียน `IDraftStore` ใหม่) · ถ้าปิดแท็บทันทีหลังแก้ขณะออฟไลน์ งานยังอยู่ในเครื่อง แต่ต้องเปิดเครื่องเดิมเพื่อให้ส่งขึ้นเซิร์ฟเวอร์

## สถานะการตรวจสอบ — อ่านก่อนใช้

โปรเจกต์นี้เขียนในสภาพแวดล้อมที่ไม่มี .NET SDK และติดตั้งแพ็กเกจ npm ไม่ได้ จึง **ยังไม่เคย build หรือรันจริง**

ที่ตรวจแล้ว:
- `npm run check:core` (ไม้บรรทัด/สแนป/โมเดล/History/PageSetup/SheetLayout + **ระบบบันทึกอัตโนมัติ**: ตารางตัดสินใจตอนเปิดแอป, ตัวส่ง debounce/ส่งซ้ำ/backoff/ชน ทดสอบด้วยเวลาและเซิร์ฟเวอร์ปลอม, รหัสพื้นที่ทำงาน) ผ่านทั้งหมด 107 รายการ
- type-check ทั้งโปรเจกต์ TypeScript แบบ strict โดยใช้ type จำลองของ Angular/Konva/rxjs (จับชื่อ/ชนิด/การ import ผิด แต่ไม่ได้ตรวจกับ type จริงของไลบรารี)
- ตัวตรวจ template แบบหยาบ: ชื่อที่ template อ้างถึงมีอยู่ในคลาส ไม่ใช่ `private` และ `[input]`/`(output)` ของคอมโพเนนต์ลูกมีจริง
- วงเล็บของไฟล์ C# สมดุล (ยังไม่ได้คอมไพล์)
- ไฟล์ตัวอย่าง XML ผ่านกฎชุดเดียวกับที่ API ใช้ (ตรวจด้วยสคริปต์จำลองกฎก่อน refactor — ตรรกะกฎไม่เปลี่ยน แต่ตัว API ที่แยกใหม่ยังไม่เคยรันจริง)

ที่ **ยังไม่ได้ตรวจ** — คาดว่าต้องแก้เล็กน้อยตอน build ครั้งแรก:
- คอมไพล์ C# (`dotnet build`) และเรียก endpoint จริง (รวม `/api/draft` ที่เพิ่มใหม่ — เขียนแล้วแต่ยังไม่เคยรัน)
- บันทึกอัตโนมัติกับเบราว์เซอร์/เซิร์ฟเวอร์จริง: localStorage, การโพลล์, การสลับเครื่อง (ตรรกะแกนทดสอบแล้ว แต่ส่วนต่อ Angular/HTTP ยังไม่เคยรัน)
- คอมไพล์ Angular (`ng build` มี `strictTemplates` เข้มงวด อาจเจอ type error เล็กน้อย)
- หน้าต่างสร้างเลย์เอาต์ใหม่ (`<dialog>` + `showModal()`) ในเบราว์เซอร์จริง
- พฤติกรรมของ Konva ในเบราว์เซอร์: การลาก/ปรับขนาด, textarea ทับข้อความ, ตำแหน่งตัวหนังสือภาษาไทย

ข้อจำกัดที่รู้อยู่:
- บันทึกทับไฟล์เดิมได้เฉพาะ Chrome/Edge (File System Access API ต้องเปิดผ่าน `localhost` หรือ https) เบราว์เซอร์อื่นจะดาวน์โหลดไฟล์ใหม่แทน และแจ้งในแถบข้อความ
- บาร์โค้ดและ QR เป็นลายตัวอย่างสำหรับจัดเลย์เอาต์ ไม่ใช่รหัสที่สแกนได้จริง — ถ้าต้องพิมพ์จริงให้ใช้ไลบรารี เช่น `bwip-js` หรือ `qrcode` สร้างภาพแล้วแก้ `rendering/renderers/barcode.renderer.ts` / `qr.renderer.ts`
- `bind` (`{{ชื่อคอลัมน์}}`) เก็บและแก้ได้ แต่แอปนี้ไม่ได้แทนค่า — การแทนค่าตอนพิมพ์เป็นหน้าที่ของโปรแกรมพิมพ์ปลายทาง
- เปลี่ยนขนาดกระดาษเป็นขนาดเล็กลง วัตถุที่เคยอยู่นอกขอบใหม่จะไม่ถูกย้ายให้อัตโนมัติ (ยังเลือกได้จากแท็บเลเยอร์)
- ไม่มีการหมุนวัตถุ (ไฟล์ XML ยังไม่มี attribute หมุน)
- ตั้งค่า Angular 18 ไว้ ถ้าจะใช้รุ่นใหม่กว่าให้รัน `ng update` หลังติดตั้ง

## พฤติกรรมที่เปลี่ยนจากการ refactor

โดยตั้งใจคงพฤติกรรมเดิมทั้งหมด ยกเว้นรายการเล็กๆ เหล่านี้:
- ช่องกว้าง/สูงของกระดาษในแผงตั้งค่า: ค่านอกช่วง 1–1000 จะ **ถูกบีบเข้าช่วง** (เดิมปฏิเสธแล้วคืนค่าเดิม)
- จัดมุมมองให้พอดีจอ ทำงานผ่าน effect ที่ดู "ขนาดกระดาษ" และ "การโหลดเอกสารใหม่" — ผลคือ **undo/redo ที่ทำให้ขนาดกระดาษเปลี่ยน** จะจัดมุมมองให้พอดีใหม่ด้วย (เดิมไม่จัด)
- API: ข้อความ error และลำดับการตรวจเหมือนเดิม; เปลี่ยน `[GeneratedRegex]` เป็น `Regex` ธรรมดา (ผลเท่ากัน)
