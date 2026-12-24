import type { IAutoMovieProductionPngProfile } from "@automovie/interface";

/**
 * The chunks, by type and data, that tell a reader what the samples mean: sRGB
 * with the perceptual intent and the `gAMA` of 45455 the specification asks to
 * go with it for readers that know no `sRGB`, a `gAMA` of 100000 for linear
 * light, and none for samples that are no colour.
 *
 * @reference W3C PNG specification, third edition, sections 11.3.2.2 and
 *   11.3.2.5.
 */
export const PNG_COLOUR_CHUNKS: Readonly<
  Record<
    IAutoMovieProductionPngProfile["colorSpace"],
    readonly (readonly [type: string, data: readonly number[]])[]
  >
> = {
  srgb: [
    ["gAMA", [0x00, 0x00, 0xb1, 0x8f]],
    ["sRGB", [0]],
  ],
  linear: [["gAMA", [0x00, 0x01, 0x86, 0xa0]]],
  data: [],
};
