/**
 * Encoder and probe CLI names of the ITU-T H.273 colour values.
 *
 * @reference [Rec. ITU-T H.273](https://www.itu.int/rec/T-REC-H.273): tables 2
 *   to 4, colour primaries, transfer characteristics and matrix coefficients
 */
export const COLOR_NAMES: Readonly<
  Record<
    "primaries" | "transfer" | "matrix",
    Readonly<Record<number, string>>
  >
> = {
  primaries: {
    1: "bt709",
    5: "bt470bg",
    6: "smpte170m",
    9: "bt2020",
    11: "smpte431",
    12: "smpte432",
  },
  transfer: {
    1: "bt709",
    6: "smpte170m",
    8: "linear",
    13: "iec61966-2-1",
    14: "bt2020-10",
    15: "bt2020-12",
    16: "smpte2084",
    18: "arib-std-b67",
  },
  matrix: { 1: "bt709", 5: "bt470bg", 6: "smpte170m", 9: "bt2020nc" },
};
