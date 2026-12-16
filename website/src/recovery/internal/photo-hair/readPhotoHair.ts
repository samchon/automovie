/** Pixel rows include the first and last opaque hair pixels in the working image. */
export interface IPhotoHairReading {
  pixel: Uint8ClampedArray;
  top: number;
  bottom: number;
  cropped: boolean;
  count: number;
}

/**
 * Use the componentwise median of the visible hair for one subject.
 *
 * Each sRGB8 histogram finds the middle ranks without retaining a pixel list.
 * An even count uses their midpoint rounded to the nearest byte. A mask on
 * the frame edge may continue outside the image, so its span is incomplete.
 */
export function readPhotoHair(
  image: Pick<ImageData, "width" | "height" | "data">,
  mask: Uint8Array,
): IPhotoHairReading | null {
  const { width, height, data } = image;
  if (width * height !== mask.length || data.length !== 4 * mask.length)
    throw new Error("The hair mask and photo dimensions differ.");
  const channels = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  let count = 0;
  let first = mask.length;
  let last = -1;
  let cropped = false;
  for (let i = 0; i < mask.length; ++i) {
    // HairSegmenter v1 assigns 0 to background and 1 to hair.
    if (mask[i] !== 1 || data[4 * i + 3] !== 255) continue;
    for (let c = 0; c < 3; ++c) ++channels[c]![data[4 * i + c]!]!;
    ++count;
    if (i < first) first = i;
    last = i;
    if (i % width === 0 || i % width === width - 1) cropped = true;
  }
  if (!count) return null;
  const top = Math.floor(first / width);
  const bottom = Math.floor(last / width);
  const pixel = new Uint8ClampedArray([0, 0, 0, 255]);
  for (const [c, bins] of channels.entries()) {
    let sum = 0;
    let lower = 0;
    for (let v = 0; v < bins.length; ++v) {
      const next = sum + bins[v]!;
      if (sum < count / 2 && next >= count / 2) lower = v;
      if (next > count / 2) {
        pixel[c] = Math.round((lower + v) / 2);
        break;
      }
      sum = next;
    }
  }
  return { pixel, top, bottom, count, cropped: cropped || top === 0 || bottom === height - 1 };
}

/** Vertical extent of occupied pixel cells in the front view, not a strand length. */
export function projectedHairSpan(
  reading: IPhotoHairReading,
  originalRows: number,
  workingRows: number,
  mmPerPixel = 1,
): number | null {
  if (reading.cropped) return null;
  const span = (reading.bottom - reading.top + 1) * originalRows / workingRows * mmPerPixel;
  return Number.isFinite(span) && span > 0 ? span : null;
}
