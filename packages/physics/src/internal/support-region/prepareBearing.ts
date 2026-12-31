import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ISupportContact } from "./ISupportContact";

/** Prepare the forces of one contact about the mean of all. */
export function prepareBearing(
  { point, normal, friction, pull }: ISupportContact,
  middle: IAutoMovieVector3,
  arm: IAutoMovieVector3 = {
    x: point.x - middle.x,
    y: point.y - middle.y,
    z: point.z - middle.z,
  },
): IBearing {
  const nx: number = normal.x;
  const ny: number = normal.y;
  const nz: number = normal.z;
  const ax: number = Math.abs(nx);
  const ay: number = Math.abs(ny);
  const az: number = Math.abs(nz);
  // The axis farthest from the normal gives the best conditioned tangent: normal x axis.
  let tx: number;
  let ty: number;
  let tz: number;
  if (ax <= ay && ax <= az) {
    tx = 0;
    ty = nz;
    tz = -ny;
  } else if (ay <= az) {
    tx = -nz;
    ty = 0;
    tz = nx;
  } else {
    tx = ny;
    ty = -nx;
    tz = 0;
  }
  const tLen: number = Math.sqrt(tx * tx + ty * ty + tz * tz);
  const invT: number = tLen > 0 ? 1 / tLen : 0;
  let cosine: number;
  let sine: number;
  if (friction === 0) {
    cosine = 1;
    sine = 0;
  } else if (friction === Infinity) {
    cosine = 0;
    sine = 1;
  } else if (friction < 1e150) {
    const hyp: number = Math.sqrt(1 + friction * friction);
    cosine = 1 / hyp;
    sine = friction / hyp;
  } else {
    cosine = 1 / AutoMovieGeometryMath.hypot(1, friction);
    sine = 1 / AutoMovieGeometryMath.hypot(1, 1 / friction);
  }
  const reach: "cone" | "line" | "space" =
    pull < Infinity ? "cone" : friction > 0 ? "space" : "line";
  return {
    arm,
    normal,
    tangent: { x: tx * invT, y: ty * invT, z: tz * invT },
    cosine,
    sine,
    cosineSq: cosine * cosine,
    reach,
    reachKind: reach === "cone" ? 0 : reach === "line" ? 1 : 2,
    pull: pull < Infinity ? pull : 0,
  };
}
