// Comfort settings: what can be saved, and how it becomes attributes on <html>. Pure, no DOM.
export const STORE_KEY = 'zahra-florist:comfort';
export const SIZES = ['normal', 'large', 'larger'] as const;
export type Size = (typeof SIZES)[number];

export interface Comfort { size: Size; contrast: boolean; font: boolean; motion: boolean }
export const DEFAULTS: Comfort = { size: 'normal', contrast: false, font: false, motion: false };

/** Settings from storage. Each field is checked by itself, so one damaged value does not lose the others. */
export function parseComfort(raw: string | null): Comfort {
  let v: unknown = null;
  try { v = JSON.parse(raw ?? 'null'); } catch { /* junk: defaults */ }
  if (!v || typeof v !== 'object') return { ...DEFAULTS };
  const o = v as Record<string, unknown>;
  return {
    size: SIZES.includes(o.size as Size) ? (o.size as Size) : 'normal',
    contrast: o.contrast === true,
    font: o.font === true,
    motion: o.motion === true,
  };
}

/** Attributes for <html>; null means remove it. */
export const attributesFor = (c: Comfort): Record<string, string | null> => ({
  'data-kt-size': c.size === 'normal' ? null : c.size,
  'data-kt-contrast': c.contrast ? '' : null,
  'data-kt-font': c.font ? '' : null,
  'data-kt-motion': c.motion ? '' : null,
});

export const isDefault = (c: Comfort) => Object.values(attributesFor(c)).every((v) => v === null);
