import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryIndexedMesh,
} from "../contracts";
import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";

import { prepareRecoveryMeshIncidence } from "../chart-topology/prepareRecoveryMeshIncidence";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import { findRecoveryCriticalVertices } from "../mesh-measurement/findRecoveryCriticalVertices";
import { measureRecoveryHeights } from "../mesh-measurement/measureRecoveryHeights";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import { recoveryLevelSolids } from "../test/recovery/recoveryLevelSolids";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { cutRecoveryMeshLevel } from "./cutRecoveryMeshLevel";
import { planRecoveryLevels } from "./planRecoveryLevels";
import { traceRecoveryLevelBorders } from "./traceRecoveryLevelBorders";

describe("planRecoveryLevels", (): void => {
  function prepare(solid: recoveryLevelSolids.ISolid, stepMm: number): {
    input: Parameters<typeof planRecoveryLevels>[0];
    skin: IAutoMovieRecoveryIndexedMesh;
  } {
    const frame = requireRecoveryValue(createRecoveryPlaneFrame([0, 0, 0], [0, 0, 1], [1, 0, 0]));
    const incidence = prepareRecoveryMeshIncidence(
      { triangles: solid.triangles, exactCoordinateAliases: false },
      solid.vertices,
    );
    const heights: number[] = measureRecoveryHeights(solid.vertices, frame.n);
    const criticals: IAutoMovieMeshCriticalVertex[] = findRecoveryCriticalVertices(
      incidence.mesh,
      frame.n,
      heights,
    );
    const index = createRecoveryScalarIndex(incidence.mesh.triangles, heights);
    return {
      skin: incidence.mesh,
      input: {
        skin: incidence.mesh,
        heights,
        index,
        vertexFaces: incidence.vertexFaces,
        criticals,
        stepMm,
        toleranceMm: 0.1,
        maxSections: 512,
      },
    };
  }

  test("shares one raw cut at regular nonvertex stations and keeps both sides at vertex levels", (): void => {
    for (const levels of [[0, 2, 4], [0, 2, 4, 6, 8]]) {
      const solid = recoveryLevelSolids.grid([0, 10], [0, 10], levels, () => true);
      const prepared = prepare(solid, 2);
      let reads = 0;
      const skin: IAutoMovieRecoveryIndexedMesh = {
        ...prepared.skin,
        triangles: prepared.skin.triangles.map((triangle) => new Proxy(triangle, {
          get(target, key, receiver): unknown {
            if (key === "map") ++reads;
            return Reflect.get(target, key, receiver);
          },
        })) as IAutoMovieRecoveryIndexedMesh["triangles"],
      };
      const plan = planRecoveryLevels({ ...prepared.input, skin });
      const planReads = reads;
      assert.deepEqual(plan, planRecoveryLevels(prepared.input));
      assert.ok(planReads > 0);
      assert.ok(plan.stations.some(({ heightMm }) => heightMm === 1 || heightMm === 3));

      let controlReads = 0;
      const controlSkin: IAutoMovieRecoveryIndexedMesh = {
        ...prepared.skin,
        triangles: prepared.skin.triangles.map((triangle) => new Proxy(triangle, {
          get(target, key, receiver): unknown {
            if (key === "map") ++controlReads;
            return Reflect.get(target, key, receiver);
          },
        })) as IAutoMovieRecoveryIndexedMesh["triangles"],
      };
      let skippedFaces = 0;
      for (const station of plan.stations) {
        const faces = prepared.input.index.cut(station.heightMm);
        cutRecoveryMeshLevel(controlSkin, prepared.input.heights, faces, station.heightMm, "below");
        cutRecoveryMeshLevel(controlSkin, prepared.input.heights, faces, station.heightMm, "above");
        traceRecoveryLevelBorders(controlSkin, prepared.input.heights, faces, station.heightMm);
        if (!prepared.input.heights.includes(station.heightMm)) skippedFaces += faces.length;
      }
      assert.ok(skippedFaces > 0);
      assert.equal(planReads, controlReads - skippedFaces);
      assert.ok(planReads <= controlReads - skippedFaces, `${planReads} exceeds ${controlReads - skippedFaces}`);
      assert.ok(controlReads > planReads, "the two-sided control must perform more scans");
    }
  });

  test("preserves exhaustive station order and topology across contrasting solids at N and 2N", (): void => {
    const shapes: readonly [string, recoveryLevelSolids.ISolid][] = [
      ["grid", recoveryLevelSolids.grid([0, 10, 20], [0, 10], [0, 4, 8], (i, _j, k) => k <= i)],
      ["fork", recoveryLevelSolids.fork(3, 4)],
      ["torus", recoveryLevelSolids.torus(8, 4, 10, 3)],
      ["pierced", recoveryLevelSolids.pierced("above")],
      ["flapped", recoveryLevelSolids.flapped([0, 0, 40], [40, 0, 40], [20, 0, 50])],
    ];
    function signature(contour: IRecoveryLevelContour): string {
      return JSON.stringify({
        closed: contour.closed,
        points: contour.points.map((point) => point.p.map((value) => value)),
        nodes: contour.nodes,
        rims: contour.rims,
      });
    }
    function signatures(contours: readonly IRecoveryLevelContour[]): string[] {
      return contours.map(signature).sort();
    }
    for (const [name, solid] of shapes) {
      for (const stepMm of [4, 2]) {
        const prepared = prepare(solid, stepMm);
        const plan = planRecoveryLevels(prepared.input);
        assert.ok(plan.stations.length > 0, `${name} produced stations`);
        for (let i = 1; i < plan.stations.length; i++)
          assert.ok(plan.stations[i]!.heightMm > plan.stations[i - 1]!.heightMm, `${name} stations increase`);
        for (const station of plan.stations) {
          const faces = prepared.input.index.cut(station.heightMm);
          const below = cutRecoveryMeshLevel(prepared.input.skin, prepared.input.heights, faces, station.heightMm, "below");
          const above = cutRecoveryMeshLevel(prepared.input.skin, prepared.input.heights, faces, station.heightMm, "above");
          assert.deepEqual(
            signatures([...station.before, ...station.ended.before]),
            signatures(below),
            `${name} below topology at ${station.heightMm}`,
          );
          assert.deepEqual(
            signatures([...(station.after ?? station.before), ...station.ended.after]),
            signatures(above),
            `${name} above topology at ${station.heightMm}`,
          );
        }
        assert.deepEqual(plan, planRecoveryLevels(prepare(solid, stepMm).input), `${name} deterministic`);
      }
    }
  });
});
