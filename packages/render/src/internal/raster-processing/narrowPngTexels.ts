import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IPngTexels } from "./IPngTexels";

/** The picture record of decoded texels. A sample of 16 bits keeps its high byte. */
export function narrowPngTexels({
  width,
  height,
  data,
}: IPngTexels): IAutoMovieRasterImage {
  return {
    width,
    height,
    pixels:
      data instanceof Uint16Array
        ? Uint8ClampedArray.from(data, (sample: number): number => sample >> 8)
        : new Uint8ClampedArray(data.buffer, data.byteOffset, data.length),
  };
}
