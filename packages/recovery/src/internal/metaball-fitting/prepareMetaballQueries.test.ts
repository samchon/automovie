import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMetaballFace } from "./IMetaballFace";
import { prepareMetaballQueries } from "./prepareMetaballQueries";
import { prepareMetaballTrials } from "./prepareMetaballTrials";

describe("prepareMetaballQueries", (): void => {
  test("binds fixed geometry once across repeated and interleaved queries", (): void => {
    let fixedReads: number = 0;
    let origins: number = 0;
    const a: AutoMovieVector3Tuple = [0, 0, 0];
    const b: AutoMovieVector3Tuple = [1, 0, 0];
    const c: AutoMovieVector3Tuple = [0, 1, 0];
    const target: IMetaballFace = {
      get a(): AutoMovieVector3Tuple { ++fixedReads; return a; },
      get b(): AutoMovieVector3Tuple { ++fixedReads; return b; },
      get c(): AutoMovieVector3Tuple { ++fixedReads; return c; },
      get normal(): AutoMovieVector3Tuple { ++fixedReads; return [0, 0, 1]; },
      get centroid(): AutoMovieVector3Tuple { ++origins; return [1 / 3, 1 / 3, a[2]]; },
      area: 0.5,
    };
    const origin: IMetaballFace = {
      a: [0, 0, 3], b: [1, 0, 3], c: [0, 1, 3],
      centroid: [0.25, 0.25, 3], normal: [0, 0, 1], area: 0.5,
    };
    const initial: ReturnType<typeof prepareMetaballQueries> = prepareMetaballQueries([target]);
    assert.equal(fixedReads, 3);
    assert.equal(origins, 0);
    for (const vertex of [a, b, c]) vertex[2] = 1;
    const moved: ReturnType<typeof prepareMetaballQueries> = prepareMetaballQueries([target]);
    assert.equal(fixedReads, 6);
    assert.equal(origins, 0);
    let expectedOrigins: number = 0;
    for (const query of [initial, moved, moved, initial, moved]) {
      const height: number = query === moved ? 1 : 0;
      assert.equal(query.ray(origin, [0, 0, -1]), 3 - height);
      assert.equal(origins, expectedOrigins);
      assert.equal(query.ray(target, [0, 0, -1]), Infinity);
      ++expectedOrigins;
      assert.equal(origins, expectedOrigins);
      assert.equal(query.distance([2, 0, height]), 1);
      assert.equal(query.distance([0.25, 0.25, 3]), 3 - height);
      assert.equal(query.inside([2, 2, 3]), false);
      assert.equal(fixedReads, 6);
    }
  });

  test("keeps closed-shell membership independent across translated snapshots", (): void => {
    const a: AutoMovieVector3Tuple = [0, 0, 0];
    const b: AutoMovieVector3Tuple = [1, 0, 0];
    const c: AutoMovieVector3Tuple = [0, 1, 0];
    const d: AutoMovieVector3Tuple = [0, 0, 1];
    const vertices: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple][] = [[a, c, b], [a, b, d], [b, c, d], [c, a, d]];
    function prepare(): {
      readonly faces: IMetaballFace[];
      readonly queries: ReturnType<typeof prepareMetaballQueries>;
    } {
      const faces: IMetaballFace[] = vertices.map(([p, q, r]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple]): IMetaballFace => {
        const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(q, p), AutoMovieGeometrySolidVector.sub(r, p));
        return {
          a: p, b: q, c: r,
          area: AutoMovieGeometrySolidVector.norm(n) / 2, normal: AutoMovieGeometrySolidVector.unit(n)!,
          centroid: AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sum(p, q, r), 1 / 3),
        };
      });
      return { faces, queries: prepareMetaballQueries(faces) };
    }
    const { queries: original } = prepare();
    for (const vertex of [a, b, c, d]) vertex[0] += 2;
    const { faces: movedFaces, queries: moved } = prepare();
    for (const x of [0.125, 2.125, -1, 2.125, 0.125]) {
      assert.equal(original.inside([x, 0.125, 0.125]), x === 0.125);
      assert.equal(moved.inside([x, 0.125, 0.125]), x === 2.125);
    }
    assert.equal(moved.inside(movedFaces[0]!.centroid), false);
    assert.ok(Math.abs(moved.ray(movedFaces[0]!, [0, 0, 1]) - 1 / 3) <= 1e-12);
    assert.equal(moved.ray(movedFaces[0]!, [0, 0, -1]), Infinity);
    // The nearest point lies on a face, an edge and a corner of the moved shell.
    for (const [point, expected] of [
      [[2.25, 0.25, -1], [2.25, 0.25, 0]],
      [[2.5, -1, -1], [2.5, 0, 0]],
      [[1, -1, -1], [2, 0, 0]],
    ] as [AutoMovieVector3Tuple, AutoMovieVector3Tuple][])
      assert.ok(AutoMovieGeometrySolidVector.distance(moved.nearest(point), expected) <= 1e-12, `${moved.nearest(point)}`);
  });

  test("skips resting-ball scans when a probe distance produces NaN or overflow", (): void => {
    let restReads: number = 0;
    const restingBall = {
      id: "rest",
      get center(): AutoMovieVector3Tuple {
        ++restReads;
        return [0, 0, 0];
      },
      radius: 1,
      strength: 1,
    };
    const freeBall = { id: "free", center: [0, 0, 0] as AutoMovieVector3Tuple, radius: 0.5, strength: 1 };
    const nanReuse = prepareMetaballTrials(
      [freeBall, restingBall],
      [0],
      { distances: [{ value: 0, gradient: [] }] } as unknown as Parameters<typeof prepareMetaballTrials>[2],
      { probes: [{ centroid: [Number.NaN, 0, 0] }] } as unknown as Parameters<typeof prepareMetaballTrials>[3],
    );
    assert.equal(restReads, 0);
    assert.equal(nanReuse([freeBall, restingBall])(0), undefined);

    // Positive control: a well-separated finite probe scans resting balls and permits reuse.
    const okReuse = prepareMetaballTrials(
      [freeBall, restingBall],
      [0],
      { distances: [{ value: 1, gradient: [] }] } as unknown as Parameters<typeof prepareMetaballTrials>[2],
      { probes: [{ centroid: [10, 0, 0] }] } as unknown as Parameters<typeof prepareMetaballTrials>[3],
    );
    assert.equal(restReads, 1);
    assert.notEqual(okReuse([freeBall, restingBall])(0), undefined);
  });
});
