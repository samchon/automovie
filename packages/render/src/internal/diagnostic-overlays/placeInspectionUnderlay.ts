import type { IAutoMovieInspectionUnderlay } from "@automovie/interface";

import type { IInspectionUnderlayPlacement } from "./IInspectionUnderlayPlacement";
import type { IInspectionUnderlaySize } from "./IInspectionUnderlaySize";
import { formatInspectionFour } from "./formatInspectionFour";
import { wrapInspectionAngle } from "./wrapInspectionAngle";

/**
 * Place a reference image on the floor from its underlay and the texture's
 * pixel size, in closed form, or throw for a placement that would misread it.
 *
 * Both forms give a similarity of the top view, x to the right and z down,
 * which keeps the image's handedness, so it is never mirrored:
 *
 * - The pin form takes metres per pixel `s = |W1 - W0| / |P1 - P0|` and the turn
 *   `θ`, the angle from `P1 - P0` to `W1 - W0` measured from x toward z, in
 *   (-180°, 180°]. The plane is the image's width and height times `s`, turned
 *   by `θ` about P0's pixel, which lands on `W0`.
 * - The corner form is unturned, and its rectangle must keep the image's aspect
 *   shape: an image's sides are whole pixels, so its true size is `W + a` by
 *   `H + b` pixels with `|a|, |b| <= 1/2`. A rectangle `X` by `Z` metres has
 *   that shape for some `a` and `b` exactly when
 *   `|W Z - H X| = |b X - a Z| <= (X + Z) / 2`. Any other rectangle would
 *   stretch the image by more than rounding explains and throws, naming both
 *   sizes, the depth that fits and the pin form. Its scale is the rectangle's
 *   width over the image's.
 *
 * It also throws for a texture with no pixel size yet, whose image is missing.
 */
export function placeInspectionUnderlay(
  underlay: IAutoMovieInspectionUnderlay,
  size: IInspectionUnderlaySize,
): IInspectionUnderlayPlacement {
  const { width, height }: IInspectionUnderlaySize = size;
  if (width <= 0 || height <= 0)
    throw new Error(
      `Inspection underlay "${underlay.name}" has a texture of ${width} x ${height} pixels; a reference image needs its pixels loaded before it is laid`,
    );
  if (underlay.kind === "corners") {
    const across: number = underlay.max.x - underlay.min.x;
    const deep: number = underlay.max.z - underlay.min.z;
    if (Math.abs(width * deep - height * across) > (across + deep) / 2)
      throw new Error(
        `Inspection underlay "${underlay.name}" spans a ${across} by ${deep} m rectangle, width over depth ${formatInspectionFour(across / deep)}, over an image of ${width} by ${height} pixels, width over height ${formatInspectionFour(width / height)}; they differ by more than half a pixel of rounding on each side, which stretches the image. A depth of ${formatInspectionFour((across * height) / width)} m keeps its shape at this width. Or place it by two pins instead, as name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`,
      );
    return {
      width: across,
      depth: deep,
      centre: {
        x: (underlay.min.x + underlay.max.x) / 2,
        z: (underlay.min.z + underlay.max.z) / 2,
      },
      turn: 0,
      metresPerPixel: across / width,
    };
  }

  const [first, second]: [
    IAutoMovieInspectionUnderlay.IPin,
    IAutoMovieInspectionUnderlay.IPin,
  ] = underlay.pins;
  const du: number = second.pixel.u - first.pixel.u;
  const dv: number = second.pixel.v - first.pixel.v;
  const dx: number = second.floor.x - first.floor.x;
  const dz: number = second.floor.z - first.floor.z;
  const scale: number = Math.hypot(dx, dz) / Math.hypot(du, dv);
  const turn: number = wrapInspectionAngle(
    Math.atan2(dz, dx) - Math.atan2(dv, du),
  );
  // The image centre from the first pin, in metres before the turn.
  const cx: number = (width / 2 - first.pixel.u) * scale;
  const cz: number = (height / 2 - first.pixel.v) * scale;
  const cos: number = Math.cos(turn);
  const sin: number = Math.sin(turn);
  return {
    width: width * scale,
    depth: height * scale,
    centre: {
      x: first.floor.x + cx * cos - cz * sin,
      z: first.floor.z + cx * sin + cz * cos,
    },
    turn,
    metresPerPixel: scale,
  };
}
