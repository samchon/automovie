import type { IPngColourType } from "./IPngColourType";

/**
 * The PNG colour types by number: grey, RGB, palette, grey with alpha and RGBA,
 * each with its allowed bit depths (PNG specification, third edition, §11.2.1).
 */
export const PNG_COLOUR_TYPES: Readonly<Record<number, IPngColourType>> = {
  0: { channels: 1, depths: [1, 2, 4, 8, 16] },
  2: { channels: 3, depths: [8, 16] },
  3: { channels: 1, depths: [1, 2, 4, 8] },
  4: { channels: 2, depths: [8, 16] },
  6: { channels: 4, depths: [8, 16] },
};
