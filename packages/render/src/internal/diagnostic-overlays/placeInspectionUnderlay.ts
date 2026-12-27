import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieInspectionUnderlay } from "@automovie/interface";

import type { IInspectionUnderlaySize } from "./IInspectionUnderlaySize";
import type { IPlacedInspectionUnderlay } from "./IPlacedInspectionUnderlay";
import { formatInspectionFour } from "./formatInspectionFour";
import { wrapInspectionAngle } from "./wrapInspectionAngle";

/**
 * Place a reference image on the floor from its underlay and the texture's
 * pixel size, in closed form.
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
 *   stretch the image by more than rounding explains, so the image keeps its shape
 *   at the rectangle's width about its centre. Its scale is the rectangle's
 *   width over the image's.
 *
 * A texture without pixels, whose image is missing, is not laid.
 */
export function placeInspectionUnderlay(
  underlay: IAutoMovieInspectionUnderlay,
  size: IInspectionUnderlaySize,
): IPlacedInspectionUnderlay {
  const { width, height }: IInspectionUnderlaySize = size;
  if (width <= 0 || height <= 0)
    return {
      placement: null,
      problem: `The underlay "${underlay.name}" is not laid, because its image has ${width} by ${height} pixels.`,
    };
  if (underlay.kind === "corners") {
    const across: number = underlay.max.x - underlay.min.x;
    const deep: number = underlay.max.z - underlay.min.z;
    const fits: boolean =
      Math.abs(width * deep - height * across) <= (across + deep) / 2;
    const depth: number = fits ? deep : (across * height) / width;
    return {
      placement: {
        width: across,
        depth,
        centre: {
          x: (underlay.min.x + underlay.max.x) / 2,
          z: (underlay.min.z + underlay.max.z) / 2,
        },
        turn: 0,
        metresPerPixel: across / width,
      },
      problem: fits
        ? null
        : `The underlay "${underlay.name}" is laid ${formatInspectionFour(depth)} m deep instead of ${deep} m, because an image of ${width} by ${height} pixels keeps its shape so at ${across} m of width.`,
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
  const scale: number = AutoMovieGeometryMath.hypot(dx, dz) /
    AutoMovieGeometryMath.hypot(du, dv);
  const turn: number = wrapInspectionAngle(
    AutoMovieGeometryMath.atan2(dz, dx) - AutoMovieGeometryMath.atan2(dv, du),
  );
  // The image centre from the first pin, in metres before the turn.
  const cx: number = (width / 2 - first.pixel.u) * scale;
  const cz: number = (height / 2 - first.pixel.v) * scale;
  const cos: number = AutoMovieGeometryMath.cos(turn);
  const sin: number = AutoMovieGeometryMath.sin(turn);
  return {
    placement: {
      width: width * scale,
      depth: height * scale,
      centre: {
        x: first.floor.x + cx * cos - cz * sin,
        z: first.floor.z + cx * sin + cz * cos,
      },
      turn,
      metresPerPixel: scale,
    },
    problem: null,
  };
}
