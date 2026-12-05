import { DEFAULT_FONT, LabelElement } from '../../domain/layout.model';

export const MONO_FONT = '"IBM Plex Mono", ui-monospace, Consolas, monospace';

export const fontStack = (el: LabelElement): string =>
  `"${el.fontFamily || DEFAULT_FONT}", "Noto Sans Thai", "Leelawadee UI", Tahoma, sans-serif`;

export function konvaFontStyle(el: LabelElement): string {
  const parts: string[] = [];
  if (el.italic) parts.push('italic');
  if (el.bold) parts.push('bold');
  return parts.length ? parts.join(' ') : 'normal';
}
