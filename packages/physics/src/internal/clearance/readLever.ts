import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { centreDifference } from "./centreDifference";
import { lowerSum } from "./lowerSum";
import { turnDirection } from "./turnDirection";
import { upperDiv } from "./upperDiv";
import { upperHypot3 } from "./upperHypot3";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

const { binary64SumProductsSign } = AutoMovieGeometryBinary64Operations;

/**
 * Outward-rounded lever from a link's turning axis (or origin) to a point attached to
 * `outer`.
 *
 * When `link === outer`, evaluates directly from the local coordinates `(localX, localY, localZ)`
 * without world translation or quaternion rotation. For ancestor links, subtracts link origins
 * before adding the rotated local offset `(ox, oy, oz)` via {@link centreDifference} so large
 * common world translations (e.g. `2^54`) cannot erase a local offset, divides axial levers
 * by a certified positive lower bound on `||axis||`, and encloses `hypotBinary64`'s `< 3 ulps`
 * rounding error alongside rotation and cross-product rounding.
 */
export function readLever(
  joint: AutoMoviePhysicsClearancePreparing.ILink,
  link: number,
  outer: number,
  places: Float64Array,
  ox: number,
  oy: number,
  oz: number,
  scratch: Float64Array,
  localX: number = ox,
  localY: number = oy,
  localZ: number = oz,
): number {
  if (link === outer) {
    if (localX === 0 && localY === 0 && localZ === 0) return 0;
    const { line } = joint;
    if (line === null) return upperHypot3(localX, localY, localZ);
    const ax: number = line.x;
    const ay: number = line.y;
    const az: number = line.z;
    const aScale: number = Math.abs(ax) + Math.abs(ay) + Math.abs(az);
    const aLenLo: number = lowerSum(
      AutoMovieGeometryMath.hypot(ax, ay, az),
      -(8 * (Number.EPSILON * aScale + Number.MIN_VALUE)),
    );
    if (!(aLenLo > 0)) return upperHypot3(localX, localY, localZ);
    const cx: number = localY * az - localZ * ay;
    const cy: number = localZ * ax - localX * az;
    const cz: number = localX * ay - localY * ax;
    if (
      cx === 0 &&
      cy === 0 &&
      cz === 0 &&
      binary64SumProductsSign([[localY, az], [-localZ, ay]]) === 0 &&
      binary64SumProductsSign([[localZ, ax], [-localX, az]]) === 0 &&
      binary64SumProductsSign([[localX, ay], [-localY, ax]]) === 0
    )
      return 0;
    const crossScale: number =
      Math.abs(localY * az) + Math.abs(localZ * ay) +
      Math.abs(localZ * ax) + Math.abs(localX * az) +
      Math.abs(localX * ay) + Math.abs(localY * ax);
    if (cx === 0 && cy === 0 && cz === 0 && crossScale === 0) return 0;
    const numHi: number = upperSum(
      upperHypot3(cx, cy, cz),
      upperSum(upperProduct(8 * Number.EPSILON, crossScale), 8 * Number.MIN_VALUE),
    );
    return upperDiv(numHi, aLenLo);
  }
  const at: number = 7 * link;
  const from: number = 7 * outer;
  const dx: number = centreDifference(places[at]!, places[from]!, 0, ox);
  const dy: number = centreDifference(places[at + 1]!, places[from + 1]!, 0, oy);
  const dz: number = centreDifference(places[at + 2]!, places[from + 2]!, 0, oz);
  const rScale: number =
    Math.abs(dx) + Math.abs(dy) + Math.abs(dz) +
    Math.abs(ox) + Math.abs(oy) + Math.abs(oz);
  if (rScale === 0) return 0;
  const { line } = joint;
  const rErr: number = upperSum(
    upperProduct(64 * Number.EPSILON, rScale),
    64 * Number.MIN_VALUE,
  );
  if (line === null) return upperSum(upperHypot3(dx, dy, dz), rErr);
  turnDirection(places, at, 1, line.x, line.y, line.z, scratch);
  const ax: number = scratch[0]!, ay: number = scratch[1]!, az: number = scratch[2]!;
  const aScale: number = Math.abs(ax) + Math.abs(ay) + Math.abs(az);
  const aLenLo: number = lowerSum(
    AutoMovieGeometryMath.hypot(ax, ay, az),
    -(32 * (Number.EPSILON * aScale + Number.MIN_VALUE)),
  );
  if (!(aLenLo > 0)) return upperSum(upperHypot3(dx, dy, dz), rErr);
  const cx: number = dy * az - dz * ay;
  const cy: number = dz * ax - dx * az;
  const cz: number = dx * ay - dy * ax;
  const numErr: number = upperSum(
    upperProduct(64 * Number.EPSILON, upperProduct(rScale, upperSum(aScale, 1))),
    64 * Number.MIN_VALUE,
  );
  return upperDiv(upperSum(upperHypot3(cx, cy, cz), numErr), aLenLo);
}
