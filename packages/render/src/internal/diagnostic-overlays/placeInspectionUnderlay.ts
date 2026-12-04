import type {
  IAutoMovieInspectionGrid,
  IAutoMovieInspectionUnderlay,
} from "@automovie/interface";

/*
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
 *   ratio: a width-to-depth ratio more than 1% from the image's width-to-height
 *   ratio throws naming both ratios and the pin form, because it would stretch
 *   the image along one axis, far below what a reader notices yet enough to
 *   misplace a mark. Its scale is the rectangle's width over the image's.
 *
 * It also throws for a texture with no pixel size yet, whose image is missing.
 */
export function placeInspectionUnderlay(
  underlay: IAutoMovieInspectionUnderlay,
  size: placeInspectionUnderlay.ISize,
): placeInspectionUnderlay.IPlacement {
  const { width, height }: placeInspectionUnderlay.ISize = size;
  if (width <= 0 || height <= 0)
    throw new Error(
      `Inspection underlay "${underlay.name}" has a texture of ${width} x ${height} pixels; a reference image needs its pixels loaded before it is laid`,
    );
  if (underlay.kind === "corners") {
    const across: number = underlay.max.x - underlay.min.x;
    const deep: number = underlay.max.z - underlay.min.z;
    const ratio: number = across / deep;
    const image: number = width / height;
    if (Math.abs(ratio / image - 1) > ASPECT_TOLERANCE)
      throw new Error(
        `Inspection underlay "${underlay.name}" spans a ${across} by ${deep} m rectangle, width over depth ${round(ratio)}, over an image of ${width} by ${height} pixels, width over height ${round(image)}; the ratios differ by more than 1%, which stretches the image. Place it by two pins instead, as name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`,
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
  const turn: number = normalize(Math.atan2(dz, dx) - Math.atan2(dv, du));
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

/*
 * Types of the underlay placement.
 */
export namespace placeInspectionUnderlay {
  /*
   * The texture's size in pixels.
   */
  export interface ISize {
    /*
     * Pixels across.
     */
    width: number;

    /*
     * Pixels down.
     */
    height: number;
  }

  /*
   * Where the image lies on the floor.
   */
  export interface IPlacement {
    /*
     * The image's width on the floor, metres, along its turned x.
     */
    width: number;

    /*
     * The image's height on the floor, metres, along its turned z.
     */
    depth: number;

    /*
     * Floor point under the image's centre, world metres.
     */
    centre: IAutoMovieInspectionGrid.IFloorPoint;

    /*
     * Turn from x toward z in the top view, radians in (-π, π].
     */
    turn: number;

    /*
     * Metres of floor per image pixel.
     */
    metresPerPixel: number;
  }
}

/*
 * Largest relative difference between a corner rectangle's aspect ratio and
 * its image's: 1%, far below a visible stretch, yet it catches a swapped or
 * mis-scaled side.
 */
const ASPECT_TOLERANCE: number = 0.01;

/*
 * An angle in (-π, π].
 */
function normalize(angle: number): number {
  const wrapped: number = angle % (2 * Math.PI);
  return wrapped > Math.PI
    ? wrapped - 2 * Math.PI
    : wrapped <= -Math.PI
      ? wrapped + 2 * Math.PI
      : wrapped;
}

/*
 * A ratio to four significant digits for a message.
 */
function round(value: number): string {
  return String(Number(value.toPrecision(4)));
}
