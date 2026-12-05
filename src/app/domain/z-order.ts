/** ลำดับซ้อนของวัตถุ: ตัวท้ายสุดของอาเรย์อยู่บนสุด */
export type ZMove = 'front' | 'back' | 'forward' | 'backward';

/**
 * ย้ายวัตถุ id ตามลำดับซ้อน — คืนอาเรย์ใหม่ (ไม่เปลี่ยนตัวเดิม)
 * ถ้าอยู่ตำแหน่งปลายทางแล้ว/ไม่พบ id คืนอาเรย์เดิมตัวเดียวกัน (ผู้เรียกใช้เช็คด้วย === ว่าไม่มีอะไรเปลี่ยน)
 */
export function moveInOrder<T extends { id: string }>(items: readonly T[], id: string, move: ZMove): readonly T[] {
  const from = items.findIndex((e) => e.id === id);
  if (from < 0) return items;
  const last = items.length - 1;
  const to =
    move === 'front' ? last : move === 'back' ? 0 : move === 'forward' ? Math.min(last, from + 1) : Math.max(0, from - 1);
  if (to === from) return items;
  const next = items.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
