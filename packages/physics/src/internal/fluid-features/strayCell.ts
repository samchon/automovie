import { AutoMovieGeometryBuiltSpaceObservationOperations } from "@automovie/geometry";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStrayCellProps } from "./IStrayCellProps";

/**
 * The first bed point of the lattice standing outside the basin, or `null`.
 *
 * Measures origin plus every cell centre's X/Z and authored bed Y, not the
 * depth-shifted water surface or cell footprint. A point is accepted when any
 * root/descendant volume accepts it; subtree membership is built once and
 * volume predicates retain their own numerical limits.
 *
 * Walks every row-major cell once because arbitrary bed heights invalidate
 * inference from corner points. The caller supplies a domain admitted by
 * validateFluidDomain; local subtree records become collectible on return,
 * while the returned stray point belongs to the caller. Work is subtree
 * construction plus visited points times volume-predicate cost, with one point
 * at a time and no axis-index arrays.
 */
export function strayCell(props: IStrayCellProps): IAutoMovieVector3 | null {
  const domain: IAutoMovieFluidDomain = props.domain;
  const contains: (point: IAutoMovieVector3) => boolean = AutoMovieGeometryBuiltSpaceObservationOperations.prepareSpaceSubtreeContainment(
    props.environment.spaces,
    props.space,
  );
  for (let row: number = 0; row < domain.grid.rows; ++row)
    for (let column: number = 0; column < domain.grid.columns; ++column) {
      const point: IAutoMovieVector3 = {
        x: domain.grid.origin.x + (column + 0.5) * domain.grid.cellX,
        y:
          domain.grid.origin.y + domain.bed[row * domain.grid.columns + column],
        z: domain.grid.origin.z + (row + 0.5) * domain.grid.cellZ,
      };
      if (!contains(point)) return point;
    }
  return null;
}
