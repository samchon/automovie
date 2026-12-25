import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsContinuousContact as Contact } from "../../operations/AutoMoviePhysicsContinuousContact";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("the proof that two features on straight ways stay apart", (): void => {
  const face = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0)] as const;

  test("a corner that goes through a face is not proven, one beside it is", (): void => {
    assert.equal(Contact.isCornerApartFromFace([at(0.25, 0.25, -1), ...face], [at(0.25, 0.25, 1), ...face], 0), false);
    // Through the plane behind the long side, where there is no face.
    assert.equal(Contact.isCornerApartFromFace([at(0.8, 0.8, -1), ...face], [at(0.8, 0.8, 1), ...face], 0), true);
  });

  test("the distance to keep decides at 0.05 metres above a face", (): void => {
    const begin = [at(-1, 0.25, 0.05), ...face] as const;
    const end = [at(2, 0.25, 0.05), ...face] as const;
    assert.equal(Contact.isCornerApartFromFace(begin, end, 0.01), true);
    assert.equal(Contact.isCornerApartFromFace(begin, end, 0.08), false);
  });

  test("edges that cross are not proven, and parallel ones apart are", (): void => {
    const cross = [at(0, -1, 0), at(0, 1, 0)] as const;
    assert.equal(
      Contact.isEdgeApartFromEdge([at(-1, 0, -0.5), at(1, 0, -0.5), ...cross], [at(-1, 0, 0.5), at(1, 0, 0.5), ...cross], 0),
      false,
    );
    const along = [at(-1, 0, 0), at(1, 0, 0)] as const;
    assert.equal(
      Contact.isEdgeApartFromEdge([at(-1, 0.1, -1), at(1, 0.1, -1), ...along], [at(-1, 0.1, 1), at(1, 0.1, 1), ...along], 0.02),
      true,
    );
  });

  test("what the parts do not settle, or no number tells, counts as not proven", (): void => {
    const begin = [at(0.8, 0.8, -1), ...face] as const;
    const end = [at(0.8, 0.8, 1), ...face] as const;
    assert.equal(Contact.isCornerApartFromFace(begin, end, 0, 1e-6, 1), false);
    assert.equal(Contact.isCornerApartFromFace([at(NaN, 0, 5), ...face], [at(NaN, 0, 5), ...face], 0), false);
  });
});
