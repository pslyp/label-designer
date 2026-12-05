# สไตล์ (CSS) ของแอป

`src/styles.css` มีแต่ `@import` — กฎ CSS ทั้งหมดอยู่ในไฟล์ย่อยตามหน้าที่ แต่ละไฟล์เปิดอ่านจบในหน้าเดียว

```
styles/
  core/tokens.css           ตัวแปรสี/ฟอนต์ (--accent, --ink, --line, --ui, --mono ...)  ← เปลี่ยนธีมที่นี่
  core/base.css             reset, ฟอนต์พื้นฐาน, focus, .grow
  ui/buttons.css            .btn .ibtn .seg .chip .zb .sw
  ui/forms.css              .fld .inp .colorrow .row .g2
  ui/feedback.css           .notice .note .hint .dim
  ui/sections.css          .sec (กล่องหัวข้อ ใช้ทั้งหน้าออกแบบและหน้าพิมพ์)
  layout/shell.css          .app .top .body .main .ctx .status (โครงหน้าจอหลัก)
  features/                 สไตล์ของส่วนงานหนึ่งส่วน (รวมจอเล็ก/@media print ของส่วนนั้นไว้ในไฟล์เดียวกัน)
    print-preview.css   new-layout-dialog.css
  pages/print.css           รวม features ที่หน้าพิมพ์ต้องใช้

(หน้าออกแบบ) src/app/pages/design/styles/
  design-page.css           จุดรวมของหน้า — โหลดพร้อม DesignPageComponent ผ่าน styleUrl ไม่ผ่าน styles.css
  toolbar.css  canvas.css  properties-panel.css
```

## กติกา (ทำให้คัดลอกไปใช้ที่อื่นได้)
- ทุกไฟล์พึ่งแค่ `core/tokens.css` (ผ่าน `var(--...)`) — ไม่พึ่งกันเองข้ามไฟล์ `features/`
- ไฟล์ใน `ui/` ไม่รู้จักหน้าใดเลย (ชื่อ class ทั่วไป) · ไฟล์ใน `features/` ตั้งชื่อตามส่วนงาน
- `@media` ของส่วนงานไหน อยู่ในไฟล์ของส่วนงานนั้น

## เอาไปใช้กับโปรเจกต์อื่น
- ใช้ปุ่ม/ช่องกรอก: คัดลอก `core/` + `ui/` ไปทั้งโฟลเดอร์ แล้ว `@import` ตามลำดับใน `styles.css`
- ใช้ทั้งหน้า (เช่นหน้าพิมพ์): เพิ่ม `layout/shell.css` + `pages/print.css` + `features/print-preview.css`
- ธีมใหม่: แก้เฉพาะ `core/tokens.css`

## เพิ่มหน้าใหม่
1. สร้าง `features/<ชื่อ>.css` สำหรับส่วนงานของหน้านั้น
2. (แนะนำ) สไตล์ของหน้าอยู่ข้างคอมโพเนนต์หน้านั้น: `pages/<หน้า>/styles/<หน้า>-page.css` แล้วใส่ `styleUrl` + `encapsulation: ViewEncapsulation.None` ที่คอมโพเนนต์ (ดู `DesignPageComponent`) — ไม่ต้องแตะ `styles.css`
3. สิ่งที่ 2 หน้าขึ้นไปใช้ร่วมกัน ให้ย้ายไป `styles/ui/`

หมายเหตุ: ยังเป็นสไตล์แบบ global (ใช้ class ตรงๆ ใน template) ไม่ได้ผูกกับคอมโพเนนต์ใดของ Angular จึงคัดลอกไปใช้กับเฟรมเวิร์กอื่นได้
