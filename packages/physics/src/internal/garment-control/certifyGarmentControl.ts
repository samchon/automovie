import { AutoMovieGeometryMeshCrossingQuery as Crossing } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieGarmentControl,
  IAutoMovieMesh,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieResult,
  IAutoMovieSoftBodyBoundarySample,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import { prepareGarmentSurfaces } from "../garment-motion/prepareGarmentSurfaces";
import { measureGarmentEdges } from "../garment-wear/measureGarmentEdges";

/**
 * Measure a motion that was solved by a coarser mesh against the full solve of it.
 *
 * @param full History of the garment's own mesh.
 * @param shown History of the coarser mesh, on the garment's particles.
 * @param below The garments under this one as they are shown beside the coarser mesh.
 */
export function certifyGarmentControl(
  domain: IAutoMovieMotionIndexedCloth,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  worn: Motion.IWorn & Required<Pick<Motion.IWorn, "control">>,
  full: Motion.IHistory,
  shown: Motion.IHistory,
  below: readonly Motion.ILayer[] = [],
): IAutoMovieResult<IAutoMovieGarmentControl.ICertificate, IAutoMovieConstraintError, null> {
  // A garment that is cut is solved in full at any level, so both have the same cloth in the end.
  const { indices } = shown.cut?.domain ?? domain;
  const flat = measureGarmentEdges(shown.cut?.topology ?? worn.topology);
  const beside = prepareGarmentSurfaces(
    domain,
    boundaries,
    worn,
    Float64Array.from(domain.rest),
    worn.control.spacing,
    below,
  );
  if (!beside.success) return beside;

  const gaps: number[] = [];
  let extension: number = -1;
  let intersections: number = 0;
  for (const [step, frame] of shown.frames.entries()) {
    const reference: Float64Array = full.frames[step]!;
    const apart = (
      a: Float64Array,
      i: number,
      b: Float64Array,
      j: number,
    ): number =>
      Math.hypot(
        a[3 * i]! - b[3 * j]!,
        a[3 * i + 1]! - b[3 * j + 1]!,
        a[3 * i + 2]! - b[3 * j + 2]!,
      );
    for (let i: number = 0; 3 * i < frame.length; ++i)
      gaps.push(apart(frame, i, reference, i));
    for (let i: number = 0; i < indices.length; ++i) {
      const [a, b] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
      extension =
        Math.max(extension, apart(frame, a, frame, b) / flat(a, b) - 1);
    }
    const places: Float64Array = beside.value.at(worn.frames[step]!, step);
    const cloth: Crossing = Crossing.prepare(mesh(frame, indices));
    let from: number = 0;
    for (const { positions, indices: faces } of beside.value.surfaces) {
      intersections +=
        cloth.measure(mesh(places.subarray(from, from + positions.length), faces), { allPairs: true }).length;
      from += positions.length;
    }
  }
  gaps.sort((a, b) => a - b);
  return { success: true, value: {
    drift: {
      mean: gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length,
      // The smallest gap that at least 95 of 100 stay within.
      p95: gaps[Math.ceil(0.95 * gaps.length) - 1]!, maximum: gaps.at(-1)!,
    },
    extension, intersections,
  } };
}

function mesh(
  positions: Float64Array,
  indices: ArrayLike<number>,
): IAutoMovieMesh {
  return {
    positions: Array.from(positions),
    indices: Array.from(indices),
    normals: null,
    uvs: null,
    skin: null,
  };
}
