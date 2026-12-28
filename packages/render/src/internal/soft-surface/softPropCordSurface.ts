import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSoftBodySurface,
  IAutoMovieSoftBounds,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderSoftPropView } from "../../scene/geometry/IAutoMovieRenderSoftPropView";
import type { ICordCurve } from "./ICordCurve";
import type { ICordFrame } from "./ICordFrame";
import type { ISoftPropCordSurface } from "./ISoftPropCordSurface";
import type { ISoftPropCordTopology } from "./ISoftPropCordTopology";
import { countCordSides } from "./countCordSides";
import { findSoftPropCordFault } from "./findSoftPropCordFault";
import { frameCord } from "./frameCord";
import { measureCordError } from "./measureCordError";
import { smoothCord } from "./smoothCord";
import { softPropCordTopology } from "./softPropCordTopology";

/**
 * Draw an unindexed cord in world metres, or return null if it collapses or
 * {@link findSoftPropCordFault} says why it cannot be drawn.
 *
 * The tube follows a smooth curve through the particles. Its sections have as
 * many sides, and its curve as many chords, as keep both within half a pixel of
 * the round shape ({@link measureCordError}). A cord whose last particle is at
 * the first is a ring; any other has flat ends, or half a ball on each. The first
 * texture coordinate goes once around the cord, from where its twist puts it, and
 * the second runs in metres along it.
 *
 * @param line The radius for all particles or for each, metres, the twist and the ends.
 * @param previous The triangles of an earlier frame, used again if they fit.
 */
export function softPropCordSurface(
  surface: IAutoMovieSoftBodySurface,
  { radius, twist, ends }: Omit<IAutoMovieRenderSoftPropFrame.ILine, "type">,
  previous: ISoftPropCordTopology | undefined,
  view?: IAutoMovieRenderSoftPropView,
): ISoftPropCordSurface | null {
  const positions: ArrayLike<number> = surface.mesh.positions;
  const given: readonly number[] =
    typeof radius === "number"
      ? new Array<number>(positions.length / 3 | 0).fill(radius)
      : radius;
  const widest: number = Math.max(...given);
  if (findSoftPropCordFault(surface, given, twist) !== null) return null;

  const points: number[] = [];
  const radii: number[] = [];
  const twists: number[] = [];
  for (let offset: number = 0; offset < positions.length; offset += 3) {
    const x: number = positions[offset]!;
    const y: number = positions[offset + 1]!;
    const z: number = positions[offset + 2]!;

    const end: number = points.length;
    if (
      end === 0 ||
      points[end - 3] !== x ||
      points[end - 2] !== y ||
      points[end - 1] !== z
    ) {
      points.push(x, y, z);
      radii.push(given[offset / 3]!);
      twists.push(twist?.[offset / 3] ?? 0);
    }
  }
  if (points.length < 6) return null;

  const error: number = measureCordError(points, widest, view);
  const curve: ICordCurve = smoothCord(
    {
      points,
      radii,
      twists,
      // Three points at least, because a cord that only returns is no ring.
      closed:
        points.length > 9 &&
        points.slice(0, 3).every((value, i) => value === points.at(i - 3)),
    },
    error,
  );
  const frames: readonly ICordFrame[] = frameCord(curve);
  const sides: number = countCordSides(widest, error);
  const cosRing: Float64Array = new Float64Array(sides + 1);
  const sinRing: Float64Array = new Float64Array(sides + 1);
  for (let side: number = 0; side <= sides; ++side) {
    const angle: number = (side / sides) * Math.PI * 2;
    cosRing[side] = AutoMovieGeometryMath.cos(angle);
    sinRing[side] = AutoMovieGeometryMath.sin(angle);
  }
  const vertices: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const box: THREE.Box3 = new THREE.Box3();
  const outward: THREE.Vector3 = new THREE.Vector3();
  const normal: THREE.Vector3 = new THREE.Vector3();
  const vertex: THREE.Vector3 = new THREE.Vector3();
  const domePlace: THREE.Vector3 = new THREE.Vector3();
  function aim(frame: ICordFrame, side: number): void {
    outward
      .copy(frame.normal)
      .multiplyScalar(-cosRing[side]!)
      .addScaledVector(frame.binormal, sinRing[side]!);
  }
  function push(place: THREE.Vector3, width: number, u: number, v: number): void {
    normals.push(
      Math.fround(normal.x),
      Math.fround(normal.y),
      Math.fround(normal.z),
    );
    // The extents follow the exact Float32 vertices uploaded to the mesh.
    vertex.set(
      Math.fround(place.x + width * outward.x),
      Math.fround(place.y + width * outward.y),
      Math.fround(place.z + width * outward.z),
    );
    vertices.push(vertex.x, vertex.y, vertex.z);
    uvs.push(Math.fround(u), Math.fround(v));
    box.expandByPoint(vertex);
  }
  const last: number = frames.length - 1;
  const round: boolean = ends === "round" && !curve.closed;
  /** Rings of half a ball, from its pole to the last one before the end of the tube. */
  const steps: number = round ? Math.ceil(sides / 4) : 0;
  function pushDome(ring: number, turn: 1 | -1): void {
    const frame: ICordFrame = frames[ring]!;
    const width: number = curve.radii[ring]!;
    for (let step: number = 0; step < steps; ++step) {
      const angle: number = (Math.PI /
        2) *
        ((turn < 0 ? step : step + 1) /
        steps);
      const [across, along]: readonly [number, number] = turn < 0
        ? [AutoMovieGeometryMath.sin(angle), -AutoMovieGeometryMath.cos(angle)]
        : [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
      domePlace.copy(frame.place).addScaledVector(frame.tangent, width * along);
      // The arc from the end of the tube, so the texture runs on at its scale.
      const arc: number = turn < 0 ? angle - Math.PI / 2 : angle;
      for (let side: number = 0; side <= sides; ++side) {
        aim(frame, side);
        normal.copy(outward).multiplyScalar(across).addScaledVector(
          frame.tangent,
          along,
        );
        push(domePlace, width * across, side / sides, frame.length + width * arc);
      }
    }
  }
  pushDome(0, -1);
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
      push(frame.place, curve.radii[ring]!, side / sides, frame.length);
    }
  });
  pushDome(last, 1);
  const capped: boolean = !curve.closed && !round;
  if (capped)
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
          frame.place,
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
    previous?.ringCount === frames.length + 2 * steps &&
    previous.sides === sides &&
    previous.capped === capped
      ? previous
      : softPropCordTopology(frames.length + 2 * steps, sides, capped);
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
