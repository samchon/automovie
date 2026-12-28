import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../../contracts";

import { recoveryAdmissionFinding } from "../../operation-results/recoveryAdmissionFinding";
import type { IPhotoMaskReading } from "./IPhotoMaskReading";
import { layoutPhotoMask } from "./layoutPhotoMask";

/**
 * Read the componentwise median colour and the bounds of whatever a mask marks
 * with a value other than 0.
 *
 * Each sRGB8 histogram finds the middle ranks without retaining a pixel list.
 * An even count uses their midpoint rounded to the nearest byte. A mask on
 * the frame edge may continue outside the image, so its span is incomplete.
 *
 * The reading is null where the mask marks no opaque pixel. A mask of another
 * size than the photo is laid over the whole photo in the rows and columns whose
 * proportions are nearest to the photo's, and a photo with fewer pixels than its
 * size states is read as far as it goes. Each comes with a finding.
 */
export function readPhotoMask(
  image: Pick<ImageData, "width" | "height" | "data">,
  mask: Uint8Array,
): IAutoMovieResult<
  IPhotoMaskReading | null,
  IAutoMovieRecoveryError.IAdmission,
  IPhotoMaskReading | null
> {
  const { width, height, data } = image;
  const size: number = width * height;
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  let marked: Uint8Array = mask;
  if (mask.length !== size) {
    const [columns, rows] = layoutPhotoMask(mask.length, width / height);
    marked = Uint8Array.from({ length: size }, (
      _: unknown,
      i: number,
    ): number =>
      mask[Math.floor(((Math.floor(i / width) + 0.5) * rows) / height) * columns +
        Math.floor(((i % width + 0.5) * columns) / width)] ?? 0);
    errors.push(recoveryAdmissionFinding(
      "$input.mask",
      mask.length,
      "One value for each pixel of the photo.",
      `The photo has ${width} by ${height} pixels and the mask ${mask.length} values. ` +
        `It is read as ${columns} by ${rows} values over the whole photo.`,
      "Supply the mask at the photo's size.",
    ));
  }
  if (data.length !== 4 * size)
    errors.push(recoveryAdmissionFinding(
      "$input.image.data",
      data.length,
      "Four channels for each pixel of the photo.",
      `The photo states ${width} by ${height} pixels and carries ${data.length / 4}. The pixels it lacks are not read.`,
      "Supply every pixel of the photo.",
    ));
  const value: IPhotoMaskReading | null = read(width, height, data, marked);
  return errors.length > 0
    ? { success: false, value, errors }
    : { success: true, value };
}

function read(
  width: number,
  height: number,
  data: Uint8ClampedArray,
  mask: Uint8Array,
): IPhotoMaskReading | null {
  const channels = [
    new Uint32Array(256),
    new Uint32Array(256),
    new Uint32Array(256),
  ];
  let count = 0;
  let first = mask.length;
  let last = -1;
  let left = width;
  let right = -1;
  for (let i = 0; i < mask.length; ++i) {
    if (mask[i] === 0 || data[4 * i + 3] !== 255) continue;
    for (let c = 0; c < 3; ++c) ++channels[c]![data[4 * i + c]!]!;
    ++count;
    if (i < first) first = i;
    last = i;
    const column = i % width;
    if (column < left) left = column;
    if (column > right) right = column;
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
  return {
    pixel,
    top,
    bottom,
    left,
    right,
    count,
    cropped:
      top === 0 || left === 0 || bottom === height - 1 || right === width - 1,
  };
}
