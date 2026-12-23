/** What the samples of a high dynamic range PNG stand for. */
export interface IPngHighRange {
  /** `pq` for SMPTE ST 2084 and `hlg` for ARIB STD-B67. */
  transfer: "pq" | "hlg";

  /** The primaries of its red, green and blue. */
  primaries: "bt709" | "bt2020" | "p3-d65";
}
