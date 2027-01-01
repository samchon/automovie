import {
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryMeshSeparationOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieMesh,
  IAutoMovieSoftBounds,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { bounds } from "./bounds";
import type { garmentBranchMargins } from "./garmentBranchMargins";
import { separated } from "./separated";

/**
 * Check the actual posed surfaces at a fitting stance.
 *
 * A gap query alone misses an edge piercing the interior of a triangle.
 * Check crossing first and test containment only on closed solids. Prepare
 * each surface only when its bounds meet a layer, once per placement.
 */
export function branchClearance(
  obstacles: readonly IAutoMovieGarmentWearer.IObstacle[],
  preparation?: IAutoMovieWorkObserver,
): (
  mesh: IAutoMovieMesh,
  box: IAutoMovieSoftBounds,
  margins: ReturnType<typeof garmentBranchMargins>,
  work?: IAutoMovieWorkObserver,
) => string[] {
  const checks = obstacles.map(({ id, mesh, closed }) => {
    const box: IAutoMovieSoftBounds = bounds(mesh.positions, preparation);
    let crossing: AutoMovieGeometryMeshCrossingQuery | undefined;
    let gap: AutoMovieGeometryMeshSeparationOperations.IMeshGapSurface | undefined;
    let within: ((point: readonly number[]) => { readonly inside: boolean }) | undefined;
    return {
      id, box,
      crosses(other: IAutoMovieMesh, work?: IAutoMovieWorkObserver): boolean {
        if (!crossing) {
          work?.debit("operations");
          crossing = AutoMovieGeometryMeshCrossingQuery.prepare(mesh);
        }
        work?.debit("operations");
        return crossing.crosses(other);
      },
      inside(other: IAutoMovieMesh, work?: IAutoMovieWorkObserver): boolean {
        if (!closed) return false;
        const p = other.positions;
        for (let i = 0; i < p.length; i += 3) {
          work?.debit("operations");
          if (p[i]! < box.min.x || p[i]! > box.max.x ||
              p[i + 1]! < box.min.y || p[i + 1]! > box.max.y ||
              p[i + 2]! < box.min.z || p[i + 2]! > box.max.z) continue;
          // Overlap of the two boxes need not place any vertex inside this one.
          if (!within) {
            work?.debit("operations");
            within = AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(mesh, true);
          }
          work?.debit("operations");
          if (within([p[i]!, p[i + 1]!, p[i + 2]!]).inside) return true;
        }
        return false;
      },
      surface(work?: IAutoMovieWorkObserver): AutoMovieGeometryMeshSeparationOperations.IMeshGapSurface {
        if (!gap) {
          work?.debit("operations");
          gap = AutoMovieGeometryMeshSeparationOperations.prepareMeshGapSurface(mesh, id);
        }
        return gap;
      },
    };
  });
  return (mesh, box, { maximum, faces }, work): string[] => {
    const findings: string[] = [];
    let garment: AutoMovieGeometryMeshSeparationOperations.IMeshGapSurface | undefined;
    for (const check of checks) {
      work?.debit("operations");
      if (separated(box, check.box, maximum)) continue;
      if (check.crosses(mesh, work)) findings.push(`The layer crosses ${check.id}.`);
      else if (check.inside(mesh, work))
        findings.push(`The layer enters ${check.id}.`);
      else if (maximum > 0) {
        if (!garment) {
          work?.debit("operations");
          garment = AutoMovieGeometryMeshSeparationOperations.prepareMeshGapSurface(mesh, "layer");
        }
        const obstacle = check.surface(work);
        work?.debit("operations");
        const { distance, first } = AutoMovieGeometryMeshSeparationOperations.locateMeshGap(
          garment,
          obstacle,
          faces ? { first: faces } : undefined,
        );
        if (faces && distance < 0)
          findings.push(`The layer lacks ${-distance} m of clearance from ${check.id} at [${first.join(", ")}] m.`);
        else if (!faces && distance < maximum)
          findings.push(`The layer is ${distance} m from ${check.id} at [${first.join(", ")}] m. It needs ${maximum} m.`);
      }
    }
    return findings;
  };
}
