import type {
  IAutoMovieSoftBodySurface,
  IAutoMovieSoftBounds,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderSoftPropView } from "../../scene/geometry/IAutoMovieRenderSoftPropView";
import type { ICordCurve } from "./ICordCurve";
import type { ICordFrame } from "./ICordFrame";
import type { ISoftPropCordSurface } from "./ISoftPropCordSurface";
import type { ISoftPropCordTopology } from "./ISoftPropCordTopology";
import { frameCord } from "./frameCord";
import { measureCordError } from "./measureCordError";
import { smoothCord } from "./smoothCord";
import { softPropCordTopology } from "./softPropCordTopology";

/**
 * Draw an unindexed cord in world metres, or return null if it collapses.
 *
 * The tube follows a smooth curve through the particles. Its sections have as
 * many sides, and its curve as many chords, as keep both within half a pixel of
 * the round shape ({@link measureCordError}). A cord whose last particle is at
 * the first is a ring; any other has flat ends. The first texture coordinate
 * goes once around the cord and the second runs in metres along it.
 *
 * @param radius One radius for all particles or one for each, metres.
 * @param previous The triangles of an earlier frame, used again if they fit.
 */
export function softPropCordSurface(
  surface: IAutoMovieSoftBodySurface,
  radius: number | readonly number[],
  previous: ISoftPropCordTopology | undefined,
  view?: IAutoMovieRenderSoftPropView,
): ISoftPropCordSurface | null {
  const positions: ArrayLike<number> = surface.mesh.positions;
  const given: readonly number[] =
    typeof radius === "number"
      ? new Array<number>(positions.length / 3 | 0).fill(radius)
      : radius;
  const widest: number = Math.max(...given);
  if (
    Math.fround(widest) <= 0 ||
    given.some((value: number): boolean => value < 0) ||
    given.length * 3 !== positions.length ||
    surface.bounds !== null ||
    (surface.mesh.indices?.length ?? 0) !== 0 ||
    positions.length < 6
  )
    throw new Error(
      `Soft prop domain "${surface.domain}" needs an unindexed cord of at least two particles, with one positive radius or one for each particle.`,
    );

  const points: number[] = [];
  const radii: number[] = [];
  for (let offset: number = 0; offset < positions.length; offset += 3) {
    const x: number = positions[offset]!;
    const y: number = positions[offset + 1]!;
    const z: number = positions[offset + 2]!;
    // Detects overflow of this code's own Float32 tube buffer, which a
    // binary64 particle past Float32 range rounds to an infinity.
    if (
      Math.abs(Math.fround(x)) === Infinity ||
      Math.abs(Math.fround(y)) === Infinity ||
      Math.abs(Math.fround(z)) === Infinity
    )
      throw new Error(
        `Soft prop domain "${surface.domain}" has an unrepresentable cord particle.`,
      );
    const end: number = points.length;
    if (
      end === 0 ||
      points[end - 3] !== x ||
      points[end - 2] !== y ||
      points[end - 1] !== z
    ) {
      points.push(x, y, z);
      radii.push(given[offset / 3]!);
    }
  }
  if (points.length < 6) return null;

  const error: number = measureCordError(points, widest, view);
  const curve: ICordCurve = smoothCord(
    {
      points,
      radii,
      // Three points at least, because a cord that only returns is no ring.
      closed:
        points.length > 9 &&
        points.slice(0, 3).every((value, i) => value === points.at(i - 3)),
    },
    error,
  );
  const frames: readonly ICordFrame[] = frameCord(curve);
  const sides: number =
    widest <= error
      ? 3
      : Math.max(3, Math.ceil(Math.PI / Math.acos(1 - error / widest)));
  const vertices: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const box: THREE.Box3 = new THREE.Box3();
  const outward: THREE.Vector3 = new THREE.Vector3();
  const normal: THREE.Vector3 = new THREE.Vector3();
  const vertex: THREE.Vector3 = new THREE.Vector3();
  function aim(frame: ICordFrame, side: number): void {
    const angle: number = (side / sides) * Math.PI * 2;
    outward
      .copy(frame.normal)
      .multiplyScalar(-Math.cos(angle))
      .addScaledVector(frame.binormal, Math.sin(angle));
  }
  function push(frame: ICordFrame, width: number, u: number, v: number): void {
    normals.push(Math.fround(normal.x), Math.fround(normal.y), Math.fround(normal.z));
    // The extents follow the exact Float32 vertices uploaded to the mesh.
    vertex.set(
      Math.fround(frame.place.x + width * outward.x),
      Math.fround(frame.place.y + width * outward.y),
      Math.fround(frame.place.z + width * outward.z),
    );
    vertices.push(vertex.x, vertex.y, vertex.z);
    uvs.push(Math.fround(u), Math.fround(v));
    box.expandByPoint(vertex);
  }
  const last: number = frames.length - 1;
  frames.forEach((frame: ICordFrame, ring: number): void => {
    // A cord that gets thinner turns its surface towards its thin end.
    const [from, to]: readonly [number, number] = curve.closed
      ? [ring === 0 ? last - 1 : ring - 1, ring === last ? 1 : ring + 1]
      : [Math.max(0, ring - 1), Math.min(last, ring + 1)];
    const total: number = frames[last]!.length;
    const run: number = frames[to]!.length - frames[from]!.length;
    const slope: number =
      (curve.radii[to]! - curve.radii[from]!) / (run > 0 ? run : run + total);
    for (let side: number = 0; side <= sides; ++side) {
      aim(frame, side);
      normal.copy(outward).addScaledVector(frame.tangent, -slope).normalize();
      push(frame, curve.radii[ring]!, side / sides, frame.length);
    }
  });
  if (!curve.closed)
    for (const [ring, turn] of [
      [0, -1],
      [last, 1],
    ] as const)
      for (let side: number = 0; side < sides; ++side) {
        const frame: ICordFrame = frames[ring]!;
        const width: number = curve.radii[ring]!;
        aim(frame, side);
        normal.copy(frame.tangent).multiplyScalar(turn);
        push(
          frame,
          width,
          width * outward.dot(frame.normal),
          width * outward.dot(frame.binormal),
        );
      }
  const bounds: IAutoMovieSoftBounds = {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
  };
  const topology: ISoftPropCordTopology =
    previous?.ringCount === frames.length &&
    previous.sides === sides &&
    previous.closed === curve.closed
      ? previous
      : softPropCordTopology(frames.length, sides, curve.closed);
  return {
    surface: {
      domain: surface.domain,
      step: surface.step,
      bounds,
      mesh: {
        positions: vertices,
        normals,
        uvs,
        indices: topology.indices,
        skin: null,
      },
    },
    topology,
    source: {
      radius: typeof radius === "number" ? radius : curve.radii,
      points: curve.points,
    },
  };
}
