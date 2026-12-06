import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISeatedAnkleCrossShape } from "./ISeatedAnkleCrossShape";
import { prepareSeatedAnkleCrossDistances } from "./prepareSeatedAnkleCrossDistances";
import { sweepPlane } from "./fit-seated-ankle-cross-sweep/sweepPlane";
import { projectedGap } from "./fit-seated-ankle-cross-sweep/projectedGap";

/*
 * An axis from a real material witness certifies a pair only when the actual
 * projected solids are farther apart than the same swept displacement bound.
 * The exact pair distance remains authoritative whenever the plane falls
 * short.
 *
 * This uses the axial projection in Gottschalk, Lin and Manocha (1996), section
 * 5, https://www.cs.cornell.edu/trajectories/cs667/2005sp/readings/gottschalk96.pdf,
 * alongside a displacement bound as in Tang, Kim and Manocha (2009),
 * https://gamma-web.iacs.umd.edu/papers/documents/articles/2009/tang09.pdf.
 */
/**
 * Prepare conservative swept clearance for a seated ankle cross.
 *
 * Use a projected gap only above the displacement bound.
 * Read the exact collider pair when projection cannot certify separation.
 */
export function fitSeatedAnkleCrossSweep(
  carrying: readonly ISeatedAnkleCrossShape[],
  movingShapes: readonly IAutoMoviePhysicalShape[],
  contactNormal: IAutoMovieVector3,
  distances: ReturnType<typeof prepareSeatedAnkleCrossDistances>,
): (
  index: number,
  moving: ISeatedAnkleCrossShape,
  sweep: number,
) => number {
  // Each carrying collider's bounds and nearest-point readers, prepared once.
  const bounds = carrying.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape.shape),
  );
  const nearest = carrying.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape.shape),
  );
  const lowest = movingShapes.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowestFromParent(shape),
  );
  const contact = carrying.map((shape, index) =>
    sweepPlane(contactNormal, shape, bounds[index]!),
  );
  return (index, moving, sweep) => {
    // The fixed shape is the carrying leg's at its place in the list.
    const fixed = carrying[index]!;
    const readLowest = lowest[moving.slot]!;
    const retained = projectedGap(contact[index], moving, readLowest);
    if (retained > sweep) return retained;

    const center = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(moving.bounds.min, moving.bounds.max),
      0.5,
    );
    const witness = nearest[index]!(fixed.pose, center, center);
    const candidate = sweepPlane(witness.normal, fixed, bounds[index]!);
    const separation = projectedGap(candidate, moving, readLowest);
    if (candidate !== undefined && separation > sweep) return separation;
    return distances[fixed.slot]![moving.slot]!(fixed.pose, moving.pose);
  };
}
