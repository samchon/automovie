import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactMovement } from "./IImpactMovement";

/**
 * Compose the mass matrix of a tree of links in its unknown speeds.
 *
 * All links behind one movement act as one rigid body with the summed mass, first
 * moment and inertia. The momentum of that body at one unit of the movement, read along
 * each movement that carries it too, is one entry. Two movements of which none carries
 * the other share no entry.
 *
 * @param movements The unknown speeds, a carrier before what it carries.
 * @param origin The common point of all moments, metres.
 * @returns The matrix row by row.
 * @reference RBDL 7dfbd4b1e8ce (zlib), src/Dynamics.cc, `CompositeRigidBodyAlgorithm`: the
 *   composite bodies, method only; https://github.com/rbdl/rbdl
 * @reference Featherstone, Rigid Body Dynamics Algorithms, 2008, chapter 6.
 */
export function composeMass(
  links: readonly AutoMoviePhysicsImpact.ILink[],
  movements: readonly IImpactMovement[],
  origin: Vector,
): Float64Array {
  const size: number = movements.length;
  const matrix: Float64Array = new Float64Array(size * size);
  // Mass, first moment, and xx, yy, zz, yz, zx, xy of the inertia about the origin.
  const own: readonly Float64Array[] = links.map(
    ({ mass, centre, inertia }) => {
      const m: number = mass ?? 0;
      const { x, y, z } = V.subtract(centre, origin);
      return Float64Array.of(
        m,
        m * x,
        m * y,
        m * z,
        inertia[0] + m * (y * y + z * z),
        inertia[1] + m * (z * z + x * x),
        inertia[2] + m * (x * x + y * y),
        inertia[3] - m * y * z,
        inertia[4] - m * z * x,
        inertia[5] - m * x * y,
      );
    },
  );
  for (const [row, { link, last, turn, way }] of movements.entries()) {
    const whole: Float64Array = new Float64Array(10);
    for (let index: number = last; index >= link; --index)
      for (let k: number = 0; k < 10; ++k) whole[k] += own[index][k];
    const [m, hx, hy, hz, xx, yy, zz, yz, zx, xy] = whole;
    const first: Vector = { x: hx, y: hy, z: hz };
    const spin: Vector = V.add(V.cross(first, way), {
      x: xx * turn.x + xy * turn.y + zx * turn.z,
      y: xy * turn.x + yy * turn.y + yz * turn.z,
      z: zx * turn.x + yz * turn.y + zz * turn.z,
    });
    const push: Vector = V.subtract(V.scale(way, m), V.cross(first, turn));
    for (let column: number = 0; column <= row; ++column) {
      const carrier: IImpactMovement = movements[column];
      if (carrier.link > link || carrier.last < last) continue;
      const entry: number = V.dot(carrier.turn, spin) +
        V.dot(carrier.way, push);
      matrix[row * size + column] = entry;
      matrix[column * size + row] = entry;
    }
  }
  return matrix;
}
