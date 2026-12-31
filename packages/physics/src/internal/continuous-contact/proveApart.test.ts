import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsContinuousContact } from "../../operations/AutoMoviePhysicsContinuousContact";
import { proveApart } from "./proveApart";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("the proof that two features on straight ways stay apart", (): void => {
  const face = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0)] as const;

  test("a corner that goes through a face is not proven, one beside it is", (): void => {
    assert.equal(AutoMoviePhysicsContinuousContact.isCornerApartFromFace([at(0.25, 0.25, -1), ...face], [at(0.25, 0.25, 1), ...face], 0), false);
    // Through the plane behind the long side, where there is no face.
    assert.equal(AutoMoviePhysicsContinuousContact.isCornerApartFromFace([at(0.8, 0.8, -1), ...face], [at(0.8, 0.8, 1), ...face], 0), true);
  });

  test("the distance to keep decides at 0.05 metres above a face", (): void => {
    const begin = [at(-1, 0.25, 0.05), ...face] as const;
    const end = [at(2, 0.25, 0.05), ...face] as const;
    assert.equal(AutoMoviePhysicsContinuousContact.isCornerApartFromFace(begin, end, 0.01), true);
    assert.equal(AutoMoviePhysicsContinuousContact.isCornerApartFromFace(begin, end, 0.08), false);
  });

  test("edges that cross are not proven, and parallel ones apart are", (): void => {
    const cross = [at(0, -1, 0), at(0, 1, 0)] as const;
    assert.equal(
      AutoMoviePhysicsContinuousContact.isEdgeApartFromEdge([at(-1, 0, -0.5), at(1, 0, -0.5), ...cross], [at(-1, 0, 0.5), at(1, 0, 0.5), ...cross], 0),
      false,
    );
    const along = [at(-1, 0, 0), at(1, 0, 0)] as const;
    assert.equal(
      AutoMoviePhysicsContinuousContact.isEdgeApartFromEdge([at(-1, 0.1, -1), at(1, 0.1, -1), ...along], [at(-1, 0.1, 1), at(1, 0.1, 1), ...along], 0.02),
      true,
    );
  });

  test("a fixed separating direction proves tilted separation with a single-box budget, while a rotating clear pair still needs subdivision", (): void => {
    // Behind the long side of the triangle: direction (1, 1, 0) separates both ends without subdividing boxes.
    const behindBegin = [at(0.8, 0.8, -1), ...face] as const;
    const behindEnd = [at(0.8, 0.8, 1), ...face] as const;
    assert.equal(AutoMoviePhysicsContinuousContact.isCornerApartFromFace(behindBegin, behindEnd, 0, 1e-6, 1), true);

    // A corner sweeping parallel to a tilted face stays apart along the face normal with 1-box budget.
    const tilted = [at(0, 0, 0), at(1, 0, 1), at(0, 1, 1)] as const;
    assert.equal(
      AutoMoviePhysicsContinuousContact.isCornerApartFromFace([at(0.2, 0.2, 0.6), ...tilted], [at(0.4, 0.4, 1.0), ...tilted], 0.05, 1e-6, 1),
      true,
    );
    // Positive control: a corner crossing the tilted face is still refused.
    assert.equal(
      AutoMoviePhysicsContinuousContact.isCornerApartFromFace([at(0.2, 0.2, 0.6), ...tilted], [at(0.2, 0.2, -0.2), ...tilted], 0, 1e-6, 256),
      false,
    );

    // A corner that orbits past a moving triangle has no single separating direction over [0, 1]:
    // at t=0 it is at (-0.2, -0.2, 0) and at t=1 at (1.2, 1.2, 0) while the triangle shifts along +z.
    const rotatingBegin = [at(0.25, 0.25, -0.5), at(0, 0, 0), at(1, 0, 0), at(0, 1, 0)] as const;
    const rotatingEnd = [at(0.25, 0.25, 0.5), at(2, 0, 0), at(3, 0, 0), at(2, 1, 0)] as const;
    // Wait: at t=0.5 the corner is at (0.25, 0.25, 0) while the triangle spans x in [1, 2], so they never meet,
    // yet no fixed direction separates t=0 (z<0, x in [0,1]) and t=1 (z>0, x<2).
    assert.equal(AutoMoviePhysicsContinuousContact.isCornerApartFromFace(rotatingBegin, rotatingEnd, 0, 1e-6, 1), false);
    assert.equal(AutoMoviePhysicsContinuousContact.isCornerApartFromFace(rotatingBegin, rotatingEnd, 0, 1e-6, 256), true);
  });

  test("bounds spread calls to <= 3*(2*boxes - 1), short-circuits on first separating axis, and returns false on budget exhaustion", (): void => {
    const corners: readonly IAutoMovieVector3[] = [
      at(5, 0, 0), at(0, 0, 0), at(1, 0, 0), at(0, 1, 0),
      at(5, 0, 0), at(0, 0, 0), at(1, 0, 0), at(0, 1, 0),
    ];
    const tol = { time: 1e-6, u: 1e-6, v: 1e-6 };
    const rounding = { touching: 1e-12, separated: 1e-12 };

    // 1. First-axis separation calls spread exactly once.
    let calls: number = 0;
    const clear = proveApart(
      corners,
      0.1,
      {
        triangle: true,
        rounding,
        spread: () => {
          ++calls;
          return [4, 5];
        },
      },
      tol,
      10,
    );
    assert.equal(clear, true);
    assert.equal(calls, 1, "first separating axis must short-circuit after 1 spread call");

    // Without a box nothing is read, however far apart the features are.
    calls = 0;
    const spread = (): readonly [number, number] => {
      ++calls;
      return [4, 5];
    };
    assert.equal(proveApart(corners, 0.1, { triangle: true, rounding, spread }, tol, 0), false);
    assert.equal(calls, 0);
    const beside = [at(5, 0, 0), ...face] as const;
    const edges = [at(5, 0, 0), at(5, 1, 0), face[0], face[1]] as const;
    for (const boxes of [0, 1]) {
      assert.equal(AutoMoviePhysicsContinuousContact.isCornerApartFromFace(beside, beside, 0.1, 1e-6, boxes), boxes === 1);
      assert.equal(AutoMoviePhysicsContinuousContact.isEdgeApartFromEdge(edges, edges, 0.1, 1e-6, boxes), boxes === 1);
    }

    // 2. Ambiguous overlap exhausting box budget `boxes` calls spread <= 3*(2*boxes - 1) and returns false.
    for (const boxes of [1, 4, 16]) {
      calls = 0;
      const exhausted = proveApart(
        corners,
        0.1,
        {
          triangle: true,
          rounding,
          spread: () => {
            ++calls;
            return [-1, 1];
          },
        },
        tol,
        boxes,
      );
      assert.equal(exhausted, false);
      assert.ok(calls <= 3 * (2 * boxes - 1), `boxes=${boxes}: spread calls ${calls} > ${3 * (2 * boxes - 1)}`);
    }
  });
});
