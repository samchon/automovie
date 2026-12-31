import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossedSurfaces } from "./ICrossedSurfaces";
import type { ICrossingPart } from "./ICrossingPart";
import { findCrossedEdges } from "./findCrossedEdges";
import { placeCrossingShape } from "./placeCrossingShape";
import { poseCrossingPart } from "./poseCrossingPart";

/** One triangle as an open surface where it was written. */
function sheet(...corners: readonly (readonly number[])[]): ICrossingPart {
  return poseCrossingPart(
    placeCrossingShape({
      shape: AutoMoviePhysicsSurfaceCrossing.prepareShape({
        positions: corners.flat(), indices: [0, 1, 2], closed: false,
      }),
      frame: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    }).slot,
  );
}

describe("findCrossedEdges", () => {
  test("cuts an edge that grazes a sheet at its true place, whichever way and side it is given", () => {
    // Over the plane z = x + y the ends lie 2^-50 m on either side, so the middle is the place.
    const least: number = 1 / 2 ** 50;
    const above: readonly number[] = [0.1, 0.1, 0.2 + least];
    const below: readonly number[] = [0.3, 0.3, 0.6 - least];
    const aside: readonly number[] = [0.1, 0.3, 0.9];
    const plane: ICrossingPart = sheet([0, 0, 0], [1, 0, 1], [0, 1, 1]);
    // The way from `below` to `aside` goes through at once, so the line runs from there to the
    // middle at (0.2, 0.2, 0.4).
    const length: number = Math.sqrt(0.1 * 0.1 + 0.1 * 0.1 + 0.2 * 0.2);
    for (const corners of [
      [above, below, aside], [below, above, aside], [aside, above, below], [aside, below, above],
    ]) {
      const mover: ICrossingPart = sheet(...corners);
      for (const second of [false, true]) {
        const found: ICrossedSurfaces = findCrossedEdges(
          second ? plane : mover, second ? mover : plane, { left: 1 },
        )!;
        const edges = [...found.edges[second ? 1 : 0].values()];
        assert.equal(edges.length, 2);
        assert.equal(edges.filter(({ shares }) => shares.length === 1 && shares[0] === 0.5).length, 1);
        assert.equal(found.edges[second ? 0 : 1].size, 0);
        assert.ok(Math.abs(found.line - length) <= 1e-12, `${found.line} m, not ${length} m`);
      }
    }
  });
});
