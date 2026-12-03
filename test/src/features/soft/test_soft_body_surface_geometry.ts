import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
  IAutoMovieSoftBodySurface,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../internal/nclose";
import { softPanel } from "../internal/softPanel";

/** Supply the particle snapshot directly at the geometry boundary. */
function restSnapshot(domain: IAutoMovieSoftBodyDomain): IAutoMovieSoftBodyState {
  return {
    domain: domain.id,
    state: null,
    step: 0,
    time: 0,
    positions: domain.rest.slice(),
    velocities: new Array<number>(domain.rest.length).fill(0),
    maxSpeed: 0,
    maxStrain: 0,
    contacts: 0,
  };
}

/**
 * Prepared surface extraction preserves particle order and derives fresh mesh
 * attributes from each snapshot.
 *
 * Scenarios:
 *
 * 1. A 3-by-3 rug emits four quads in row-major order, normalized UVs,
 *    and +Y normals.
 * 2. Reading a raised snapshot from the same preparation returns fresh
 *    arrays and raises the bounds by one metre.
 * 3. A hanging panel faces +Z and spans its authored XY extent.
 * 4. One-column and one-row lattices retain vertices and UVs on the
 *    surviving axis, with fallback normals, no triangles and null bounds.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Supplies typed particle snapshots to the public prepared extractor and checks mesh topology, positions, normals, UVs, bounds and array ownership.
 * @evidence contracts/development/testing.md#independent-expectations A 3-by-3 lattice has four quads and normalized grid coordinates 0, 1/2 and 1. The XZ and X/-Y windings give +Y and +Z normals. Quarter-metre spacing gives a half-metre extent on each nondegenerate panel axis.
 * @evidence contracts/development/common.md#meaningful-documentation The panel orientations, raised snapshot and singleton axes identify which geometric attributes each scenario exercises.
 */
export function test_soft_body_surface_geometry(): void {
  const rug: IAutoMovieSoftBodyDomain = softPanel({
    columns: 3,
    rows: 3,
    axisV: { x: 0, y: 0, z: 1 },
    overrides: { id: "rug" },
  });
  const snapshot: IAutoMovieSoftBodyState = restSnapshot(rug);
  const extract: ReturnType<
    typeof AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry
  > = AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(rug);
  const surface: IAutoMovieSoftBodySurface = extract(snapshot);
  TestValidator.equals("domain", surface.domain, "rug");
  TestValidator.equals("step", surface.step, 0);
  TestValidator.equals("skin", surface.mesh.skin, null);
  TestValidator.equals(
    "row-major triangle indices",
    surface.mesh.indices,
    [
      0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7,
      8,
    ],
  );
  TestValidator.predicate(
    "positions preserve particle order",
    surface.mesh.positions.length === 27 &&
      surface.mesh.positions.every((value, index) =>
        nclose(value, snapshot.positions[index]!, 1e-12),
      ),
  );
  TestValidator.predicate(
    "rug normals face +Y",
    surface.mesh.normals?.length === 27 &&
      surface.mesh.normals.every((value, index) =>
        nclose(value, index % 3 === 1 ? 1 : 0, 1e-12),
      ),
  );
  const uvs: number[] = surface.mesh.uvs ?? [];
  TestValidator.predicate(
    "normalized UVs at the corner, centre and far corner",
    uvs.length === 18 &&
      nclose(uvs[0]!, 0, 1e-12) &&
      nclose(uvs[1]!, 0, 1e-12) &&
      nclose(uvs[8]!, 0.5, 1e-12) &&
      nclose(uvs[9]!, 0.5, 1e-12) &&
      nclose(uvs[16]!, 1, 1e-12) &&
      nclose(uvs[17]!, 1, 1e-12),
  );

  const raised: IAutoMovieSoftBodyState = {
    ...snapshot,
    positions: snapshot.positions.map((value, index) =>
      index % 3 === 1 ? value + 1 : value,
    ),
  };
  const lifted: IAutoMovieSoftBodySurface = extract(raised);
  TestValidator.predicate(
    "fresh arrays for each snapshot",
    surface.mesh.positions !== snapshot.positions &&
      lifted.mesh.positions !== raised.positions &&
      lifted.mesh.positions !== surface.mesh.positions &&
      lifted.mesh.normals !== surface.mesh.normals &&
      lifted.mesh.uvs !== surface.mesh.uvs &&
      lifted.mesh.indices !== surface.mesh.indices,
  );
  TestValidator.predicate(
    "raised bounds follow the current snapshot",
    surface.bounds !== null &&
      lifted.bounds !== null &&
      nclose(surface.bounds.min.y, 0, 1e-12) &&
      nclose(surface.bounds.max.y, 0, 1e-12) &&
      nclose(lifted.bounds.min.y, 1, 1e-12) &&
      nclose(lifted.bounds.max.y, 1, 1e-12),
  );

  const curtain: IAutoMovieSoftBodyDomain = softPanel({
    columns: 3,
    rows: 3,
  });
  const hanging: IAutoMovieSoftBodySurface =
    AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(curtain)(
      restSnapshot(curtain),
    );
  TestValidator.predicate(
    "curtain boundaries and +Z normals",
    hanging.bounds !== null &&
      nclose(hanging.bounds.min.x, 0, 1e-12) &&
      nclose(hanging.bounds.max.x, 0.5, 1e-12) &&
      nclose(hanging.bounds.min.y, -0.5, 1e-12) &&
      nclose(hanging.bounds.max.y, 0, 1e-12) &&
      hanging.mesh.normals?.length === 27 &&
      hanging.mesh.normals.every((value, index) =>
        nclose(value, index % 3 === 2 ? 1 : 0, 1e-12),
      ),
  );

  for (const [columns, rows] of [[1, 4], [4, 1]] as const) {
    const cord: IAutoMovieSoftBodyDomain = softPanel({ columns, rows });
    const line: IAutoMovieSoftBodySurface =
      AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(cord)(
        restSnapshot(cord),
      );
    TestValidator.equals("cord indices", line.mesh.indices, []);
    TestValidator.equals("cord bounds", line.bounds, null);
    TestValidator.equals("cord position count", line.mesh.positions.length, 12);
    TestValidator.predicate(
      "cord normals fall back to +Y",
      line.mesh.normals?.length === 12 &&
        line.mesh.normals.every((value, index) =>
          nclose(value, index % 3 === 1 ? 1 : 0, 1e-12),
        ),
    );
    TestValidator.predicate(
      "cord UVs vary only along the surviving axis",
      line.mesh.uvs?.length === 8 &&
        line.mesh.uvs.every((value, index) =>
          nclose(
            value,
            index % 2 === (columns === 1 ? 1 : 0) ? Math.floor(index / 2) / 3 : 0,
            1e-12,
          ),
        ),
    );
  }
}
