import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGarmentBodySpan } from "./IGarmentBodySpan";

/**
 * Follow the convex bodies beside a cloth, to tell what lies inside them and what lies in
 * their lee.
 *
 * @param share Share of the passing air that a body stops, from 0 to 1.
 */
export function prepareGarmentBodies(spans: readonly IGarmentBodySpan[], share: number): {
  /**
   * Take the places at the end of the next step.
   *
   * @param seconds Length of the step, or null when the bodies only go to their entry pose.
   */
  place: (xyz: Float64Array, seconds: number | null) => void;
  contains: (point: IAutoMovieVector3) => boolean;
  /**
   * Let the bodies upwind of a point shelter it from the air there.
   *
   * @reference Blender d812e0543394 (GPL-2.0), `source/blender/blenkernel/intern/effect.cc`,
   * `eff_calc_visibility`: a ray against the flow, and the product over the colliders it
   * meets of what each lets pass. Here a body stops less the shorter the ray's way through
   * it is, so the lee has no hard edge, and it stops the air relative to its own motion.
   */
  shelter: (
    point: IAutoMovieVector3,
    air: IAutoMovieVector3,
  ) => IAutoMovieVector3;
} {
  const bodies: IBody[] = spans.map((span) => ({
    ...span,
    planes: new Float64Array(4 * span.indices.length / 3),
    centre: [0, 0, 0],
    velocity: [0, 0, 0],
    inner: 0,
    outer: 0,
    placed: false,
  }));

  function place(xyz: Float64Array, seconds: number | null): void {
    for (const body of bodies) {
      const { from, count, indices, planes, centre, velocity } = body;
      const last: [number, number, number] = [...centre];
      centre.fill(0);
      for (let i: number = 0; i < 3 * count; ++i)
        centre[i %
        3]! += xyz[3 * from +
        i]! / count;
      for (let axis: number = 0; axis < 3; ++axis)
        velocity[axis] =
          body.placed && seconds !== null ? (centre[axis]! - last[axis]!) / seconds : 0;
      body.placed = true;
      body.outer = 0;
      for (let i: number = 0; i < count; ++i) {
        const k: number = 3 * (from + i);
        body.outer = Math.max(body.outer,
          Math.hypot(xyz[k]! - centre[0], xyz[k + 1]! - centre[1], xyz[k + 2]! - centre[2]));
      }
      body.inner = Infinity;
      for (let f: number = 0; 3 * f < indices.length; ++f) {
        const [a, b, c] = [0, 1, 2].map(
          (corner) => 3 * (from + indices[3 * f + corner]!),
        ) as [number, number, number];
        const [ux, uy, uz] = [
          xyz[b]! - xyz[a]!,
          xyz[b + 1]! - xyz[a + 1]!,
          xyz[b + 2]! - xyz[a + 2]!,
        ];
        const [vx, vy, vz] = [
          xyz[c]! - xyz[a]!,
          xyz[c + 1]! - xyz[a + 1]!,
          xyz[c + 2]! - xyz[a + 2]!,
        ];
        const [nx, ny, nz] = [
          uy * vz - uz * vy,
          uz * vx - ux * vz,
          ux * vy - uy * vx,
        ];
        // A face without an area bounds nothing.
        const size: number = Math.hypot(nx, ny, nz) || Infinity;
        planes[4 * f] = nx / size;
        planes[4 * f + 1] = ny / size;
        planes[4 * f + 2] = nz / size;
        planes[4 * f +
          3] =
          (nx * xyz[a]! +
          ny * xyz[a +
          1]! +
          nz * xyz[a +
          2]!) / size;
        if (size < Infinity) body.inner = Math.min(body.inner,
          planes[4 * f + 3]! - planes[4 * f]! * centre[0] - planes[4 * f + 1]! * centre[1] - planes[4 * f + 2]! * centre[2]);
      }
    }
  }

  function contains({ x, y, z }: IAutoMovieVector3): boolean {
    return bodies.some(({ planes, centre, outer }) => {
      if (Math.hypot(x - centre[0], y - centre[1], z - centre[2]) > outer)
        return false;
      for (let i: number = 0; i < planes.length; i += 4)
        if (
          planes[i]! * x + planes[i + 1]! * y + planes[i + 2]! * z > planes[i + 3]!
        )
          return false;
      return true;
    });
  }

  /** Metres of a ray inside a body, by clipping it against each face's half space. */
  function chord(
    { planes }: IBody,
    { x, y, z }: IAutoMovieVector3,
    dx: number,
    dy: number,
    dz: number,
  ): number {
    let near: number = 0;
    let far: number = Infinity;
    for (let i: number = 0; i < planes.length; i += 4) {
      const depth: number = planes[i +
        3]! -
        planes[i]! * x -
        planes[i +
        1]! * y -
        planes[i +
        2]! * z;
      const rate: number = planes[i]! * dx +
        planes[i +
        1]! * dy +
        planes[i +
        2]! * dz;
      if (rate > 0) far = Math.min(far, depth / rate);
      else if (rate < 0) near = Math.max(near, depth / rate);
      else if (depth < 0) return 0;
      if (near >= far) return 0;
    }
    return far - near;
  }

  function shelter(
    point: IAutoMovieVector3,
    air: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    if (!share) return air;
    let { x, y, z } = air;
    for (const body of bodies) {
      const [vx, vy, vz] = body.velocity;
      const [wx, wy, wz] = [air.x - vx, air.y - vy, air.z - vz];
      const speed: number = Math.hypot(wx, wy, wz);
      if (!speed) continue;
      const [dx, dy, dz] = [-wx / speed, -wy / speed, -wz / speed];
      const [ox, oy, oz] = [
        body.centre[0] - point.x,
        body.centre[1] - point.y,
        body.centre[2] - point.z,
      ];
      const along: number = ox * dx + oy * dy + oz * dz;
      if (
        along < -body.outer ||
        Math.hypot(ox - along * dx, oy - along * dy, oz - along * dz) > body.outer
      )
        continue;
      const pass: number = 1 -
        share * Math.min(1, chord(body, point, dx, dy, dz) / body.inner);
      x = vx + pass * (x - vx);
      y = vy + pass * (y - vy);
      z = vz + pass * (z - vz);
    }
    return { x, y, z };
  }
  return { place, contains, shelter };
}

/** A convex body where it stands now. */
interface IBody extends IGarmentBodySpan {
  /** Outward normal and offset of each face. */
  readonly planes: Float64Array;
  readonly centre: [number, number, number];
  readonly velocity: [number, number, number];
  /** Distance from the centre to the nearest face. */
  inner: number;
  /** Distance from the centre to the farthest vertex. */
  outer: number;
  placed: boolean;
}
