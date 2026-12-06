/** What one PNG colour type stores per pixel. */
export interface IPngColourType {
  /** Samples per pixel; a palette index is one. */
  channels: number;

  /** The bit depths the colour type allows. */
  depths: readonly number[];
}
