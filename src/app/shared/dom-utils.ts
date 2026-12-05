/** เป้าหมายของคีย์บอร์ดเป็นช่องที่กำลังพิมพ์อยู่หรือไม่ (ถ้าใช่ คีย์ลัดต้องไม่แย่งปุ่ม) */
export const isTypingTarget = (t: EventTarget | null): boolean => {
  const el = t as HTMLElement | null;
  return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
};
