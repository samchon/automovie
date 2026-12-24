import * as THREE from "three";

import type { ILooseSurface } from "./ILooseSurface";
import { cordChains } from "./cordChains";

/**
 * Draw a cord as a round tube with an end on both sides, from point to point.
 *
 * The first side of the tube is carried along the cord without a turn of its own. A
 * closed cord spreads over its length what is left between the last ring and the first.
 * Its texture runs along it in the scale of the circumference. Between two points of
 * different radius the tube is a cone, and its normals lean with it.
 *
 * @param cells Two point numbers for each piece.
 * @param radiusOf The radius at a point, metres.
 * @param places Places of the points without strain, for the length of the texture.
 */
export function looseCord(
  cells: ArrayLike<number>,
  radiusOf: (point: number) => number,
  places: ArrayLike<number>,
): ILooseSurface {
  const chains: ReturnType<typeof cordChains> = cordChains(cells);
  const points: number[] = [];
  const triangles: number[] = [];
  const coordinates: number[] = [];
  const starts: number[] = [];
  for (const { points: chain, closed } of chains) {
    const start: number = points.length;
    starts.push(start);
    let way: number = 0;
    for (const [i, point] of chain.entries()) {
      if (i) {
        const before: number = chain[i - 1]!;
        way +=
          Math.hypot(...[0, 1, 2].map((axis): number => places[3 * point + axis]! - places[3 * before + axis]!)) /
          (Math.PI * (radiusOf(before) + radiusOf(point)));
      }
      // The ring closes with a second vertex at its first place, where the texture ends.
      for (let side: number = 0; side <= AROUND; ++side) {
        points.push(point);
        coordinates.push(side / AROUND, way);
        if (i === chain.length - 1 || side === AROUND) continue;
        const at: number = start + i * (AROUND + 1) + side;
        triangles.push(
          at,
          at + 1,
          at + AROUND + 1,
          at + 1,
          at + AROUND + 2,
          at + AROUND + 1,
        );
      }
    }
    if (closed) continue;
    for (const end of [0, 1]) {
      const cap: number = points.length;
      for (let side: number = 0; side < AROUND; ++side) {
        points.push(chain.at(-end)!);
        coordinates.push(
          0.5 + Math.cos((2 * Math.PI * side) / AROUND) / 2,
          0.5 + Math.sin((2 * Math.PI * side) / AROUND) / 2,
        );
        if (side > 1)
          triangles.push(cap, ...(end ? [cap + side - 1, cap + side] : [cap + side, cap + side - 1]));
      }
    }
  }
  return {
    points: Uint32Array.from(points),
    sides: new Uint8Array(points.length),
    triangles,
    coordinates: Float32Array.from(coordinates),
    place: (now, positions, normals): void => {
      for (const [number, { points: chain, closed }] of chains.entries()) {
        const at: readonly THREE.Vector3[] = chain.map((point): THREE.Vector3 => new THREE.Vector3().fromArray(now, 3 * point));
        const radii: readonly number[] = chain.map(radiusOf);
        /** The points before and after one, by their places in the chain. */
        function beside(i: number): readonly [before: number, after: number] {
          const last: number = at.length - 1;
          return [
            i > 0 ? i - 1 : closed ? last - 1 : i,
            i < last ? i + 1 : closed ? 1 : i,
          ];
        }
        const tangents: readonly THREE.Vector3[] = at.map((
          _,
          i,
        ): THREE.Vector3 => {
          const [before, after]: readonly [number, number] = beside(i);
          return at[after]!.clone().sub(at[before]!).normalize();
        });
        /** Growth of the radius for each metre along the cord. */
        const slopes: readonly number[] = at.map((_, i): number => {
          const [before, after]: readonly [number, number] = beside(i);
          const length: number = at[after]!.distanceTo(at[before]!);
          return length > 0 ? (radii[after]! - radii[before]!) / length : 0;
        });
        const first: THREE.Vector3 = squareTo(tangents[0]!);
        const sides: THREE.Vector3[] = [first];
        for (const tangent of tangents.slice(1)) {
          const side: THREE.Vector3 = sides.at(-1)!.clone();
          side.addScaledVector(tangent, -side.dot(tangent));
          sides.push(side.lengthSq() > 0 ? side.normalize() : squareTo(tangent));
        }
        const last: THREE.Vector3 = sides.at(-1)!;
        const turn: number = closed ? Math.atan2(tangents[0]!.dot(last.clone().cross(first)), last.dot(first)) : 0;
        let vertex: number = starts[number]!;
        function put(
          i: number,
          out: THREE.Vector3,
          normal: THREE.Vector3,
        ): void {
          at[i]!.clone().addScaledVector(out, radii[i]!).toArray(positions, 3 * vertex);
          normal.toArray(normals, 3 * vertex);
          ++vertex;
        }
        const ring = (i: number, side: number): THREE.Vector3 =>
          sides[i]!.clone().applyAxisAngle(tangents[i]!, (2 * Math.PI * side) / AROUND + (turn * i) / (at.length - 1));
        for (const i of at.keys())
          for (let side: number = 0; side <= AROUND; ++side) {
            // The last ring of a closed cord is the first one, without the rounding of the turn.
            const from: number = closed && i === at.length - 1 ? 0 : i;
            const out: THREE.Vector3 = ring(from, side);
            put(from, out, out.clone().addScaledVector(tangents[from]!, -slopes[from]!).normalize());
          }
        if (closed) continue;
        for (const end of [0, at.length - 1]) {
          const normal: THREE.Vector3 = tangents[end]!.clone().multiplyScalar(end ? 1 : -1);
          for (let side: number = 0; side < AROUND; ++side)
            put(end, ring(end, side), normal);
        }
      }
    },
  };
}

/** Sides of the tube. Its silhouette misses the circle by a thirtieth of the radius. */
const AROUND: number = 12;

/** Some unit vector square to a direction, x for a direction without a length. */
function squareTo({ x, y, z }: THREE.Vector3): THREE.Vector3 {
  const square: THREE.Vector3 = Math.abs(x) <= Math.abs(z)
    ? new THREE.Vector3(0, z, -y)
    : new THREE.Vector3(-z, 0, x);
  if (square.lengthSq() === 0) square.set(1, 0, 0);
  return square.normalize();
}
