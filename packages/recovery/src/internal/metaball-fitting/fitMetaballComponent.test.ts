import { nclose } from "@automovie/config";
import { AutoMovieGeometryMetaball, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieMetaball,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMetaball } from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createMetaballBox } from "../test/createMetaballBox";
import { createMetaballSource } from "../test/createMetaballSource";
import type { IMetaballSurface } from "./IMetaballSurface";
import { createMetaball } from "./createMetaball";
import { fitMetaballComponent } from "./fitMetaballComponent";
import { metaballSizeRatio } from "./metaballSizeRatio";
import { metaballTriples } from "./metaballTriples";
import { prepareMetaballSurface } from "./prepareMetaballSurface";

describe("fitMetaballComponent", (): void => {
  const policy: IAutoMovieRecoveryMetaball.IPolicy = {
    exactCoordinateAliases: false, sourceOrientationSign: 1, toleranceMm: 4,
    maxElements: 4, maxIterations: 200, maxSamples: 128,
  };
  function prepare(pair: boolean, scale: number): IMetaballSurface {
    const { vertices, triangles }: IAutoMovieRecoveryMetaball.IComponent = createMetaballSource(50, 0, pair).components[0]!;
    return prepareMetaballSurface(vertices, triangles, false, 1, scale);
  }
  function never(): boolean { return false; }

  test("reports an unresolved seed even when fitting stops on cancellation", (): void => {
    const box: IMetaballSurface = createMetaballBox([2, 2, 2]);
    const { centroid, normal } = box.faces[0]!;
    let queries: number = 0;
    const part: IAutoMovieRecoveryMetaball.IPart = fitMetaballComponent("body", {
      ...box,
      nearest(center: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
        if (++queries > 64) return box.nearest(center);
        // A wall that recedes by 0.2 mm each query still cuts the ball.
        const radius: number = AutoMovieGeometrySolidVector.distance(center, centroid);
        return AutoMovieGeometrySolidVector.sub(centroid, AutoMovieGeometrySolidVector.scale(normal, 2 * radius - 0.0002));
      },
    }, { ...policy, toleranceMm: 0.01 }, (): boolean => true);
    assert.equal(part.termination, "cancelled");
    assert.equal(part.field!.balls.length, 1);
    assert.equal(part.diagnostics.length, 2);
    assert.match(part.diagnostics[0]!, /inscription.*mm/u);
    assert.equal(part.diagnostics[1], "cancelled");
  });

  test("recovers the size and the hardness of three blended balls", (): void => {
    const truth: IAutoMovieMetaball.IBall[] = [
      createMetaball("soft", [0, 0, 0], 0.04, 2),
      createMetaball("medium", [0.062, 0, 0], 0.03, 8),
      createMetaball("hard", [0.08, 0.055, 0], 0.035, 30),
    ];
    // Use 1.25 mm extraction spacing so flat triangles resolve the sharp
    // strength-30 crease within the 0.2 mm tolerance (at 2.5 mm, even exact
    // surface vertices incur 0.375 mm centroid chordal sag in the crease).
    const mesh: IAutoMovieMesh | null = AutoMovieGeometryMetaball
      .prepare({ version: 1, balls: truth }).extract({ spacing: 0.00125 }).value;
    assert.ok(mesh?.indices);
    const surface: IMetaballSurface = prepareMetaballSurface(
      metaballTriples(mesh.positions, 1), metaballTriples(mesh.indices, 1), false, 1, 1,
    );
    const part: IAutoMovieRecoveryMetaball.IPart = fitMetaballComponent("body", surface, {
      ...policy, toleranceMm: 0.2, maxElements: 3, maxIterations: 1000, maxSamples: 1024,
    }, never);
    assert.equal(part.termination, "tolerance");
    assert.equal(part.field!.balls.length, 3);
    for (const { id, center, radius, strength } of truth) {
      const found: IAutoMovieMetaball.IBall = part.field!.balls.reduce((a, b) =>
        AutoMovieGeometrySolidVector.distance(a.center, center) <= AutoMovieGeometrySolidVector.distance(b.center, center) ? a : b);
      const size: number = radius * metaballSizeRatio(strength);
      assert.ok(AutoMovieGeometrySolidVector.distance(found.center, center) <= 0.01 * size, `${id}: ${found.center}`);
      assert.ok(
        nclose(found.radius * metaballSizeRatio(found.strength) / size, 1, 0.01) &&
          nclose(found.strength / strength, 1, 0.05),
        `${id}: ${JSON.stringify(found)}`,
      );
    }
  });

  test("fits an overlapping chain within its ball and iteration budgets", (): void => {
    const truth: IAutoMovieMetaball.IBall[] = [
      createMetaball("a", [0, 0, 0], 0.04, 4),
      createMetaball("b", [0.05, 0.01, 0], 0.03, 8),
      createMetaball("c", [0.09, 0.04, 0], 0.028, 12),
      createMetaball("d", [0.1, 0.085, 0.01], 0.03, 6),
      createMetaball("e", [0.07, 0.12, 0.02], 0.026, 16),
    ];
    const mesh: IAutoMovieMesh | null = AutoMovieGeometryMetaball
      .prepare({ version: 1, balls: truth }).extract({ spacing: 0.004 }).value;
    const surface: IMetaballSurface = prepareMetaballSurface(
      metaballTriples(mesh!.positions, 1), metaballTriples(mesh!.indices!, 1), false, 1, 1,
    );
    const part: IAutoMovieRecoveryMetaball.IPart = fitMetaballComponent("body", surface, {
      ...policy, toleranceMm: 1, maxElements: 12, maxIterations: 2000, maxSamples: 512,
    }, never);
    assert.equal(part.termination, "tolerance");
    assert.ok(part.iterations > 0 && part.iterations <= 2000);
    assert.ok(part.field!.balls.length >= 2 && part.field!.balls.length <= 12);
    assert.equal(part.coverage, 1);
  });

  test("scales with the surface", (): void => {
    // A power of two keeps every rounding of the smaller fit.
    const factor: number = 1024;
    const small: IAutoMovieRecoveryMetaball.IPart = fitMetaballComponent("body", prepare(true, 0.001), policy, never);
    const large: IAutoMovieRecoveryMetaball.IPart = fitMetaballComponent("body", prepare(true, 0.001 * factor), {
      ...policy, toleranceMm: policy.toleranceMm * factor,
    }, never);
    assert.equal(large.termination, small.termination);
    assert.equal(large.field!.balls.length, small.field!.balls.length);
    assert.ok(small.field!.balls.length > 1);
    for (const [index, ball] of small.field!.balls.entries()) {
      const other: IAutoMovieMetaball.IBall = large.field!.balls[index]!;
      assert.ok(AutoMovieGeometrySolidVector.distance(AutoMovieGeometrySolidVector.scale(ball.center, factor), other.center) <= 1e-6 * other.radius);
      assert.ok(nclose(other.radius / ball.radius / factor, 1, 1e-6));
      assert.ok(nclose(other.strength / ball.strength, 1, 1e-6));
    }
  });

  test("starts from the largest inscribed ball and keeps it on a cancellation", (): void => {
    const part: IAutoMovieRecoveryMetaball.IPart = fitMetaballComponent("body", prepare(false, 0.001), policy, (): boolean => true);
    assert.deepEqual([part.termination, part.iterations, part.field!.balls.length], ["cancelled", 0, 1]);
    const { center, radius, strength }: IAutoMovieMetaball.IBall = part.field!.balls[0]!;
    // The refined octahedron contains the ball of 94.28 % of its radius, and
    // the surface may reach into the ball by the tolerance of 4 mm.
    const size: number = radius * metaballSizeRatio(strength);
    assert.ok(size >= 0.047 && size <= 0.054, `${size}`);
    const origin: AutoMovieVector3Tuple = [0, 0, 0];
    assert.ok(AutoMovieGeometrySolidVector.distance(center, origin) <= 0.007, `${center}`);
  });

  test("keeps a stated hardness and names the limit that ended the fit", (): void => {
    const surface: IMetaballSurface = prepare(true, 0.001);
    const stated: IAutoMovieRecoveryMetaball.IPart = fitMetaballComponent("body", surface, { ...policy, hardness: 8 }, never);
    assert.ok(stated.field!.balls.length > 1);
    assert.ok(stated.field!.balls.every(({ strength }): boolean => strength === 8));
    for (const [limits, termination] of [
      [{ maxElements: 1 }, "element-limit"],
      [{ maxIterations: 1 }, "iteration-limit"],
    ] as const) {
      const part: IAutoMovieRecoveryMetaball.IPart = fitMetaballComponent("body", surface, { ...policy, ...limits }, never);
      assert.equal(part.termination, termination);
      assert.deepEqual(part.diagnostics, [termination]);
      assert.ok(part.coverage < 1 && part.field!.balls.length === 1);
      assert.ok(part.iterations <= { ...policy, ...limits }.maxIterations);
    }
  });
});
