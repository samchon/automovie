import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { palmRecess } from "./palmRecess";

describe("palmRecess", () => {
  test("seats the palm centre on the hand skin surface across adult builds", async () => {
    for (const build of ["f-small", "f-average", "m-average"] as const) {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(build);
      for (const side of ["left", "right"] as const satisfies readonly AutoMovieHumanSide[]) {
        const recess: number = palmRecess(body, side);
        assert.ok(
          recess >= 0 && recess <= 0.03,
          `${build} ${side} recess ${(recess * 1000).toFixed(2)} mm stays within hand thickness`,
        );
        const palm: IAutoMovieMotionHumanHand.IFrame = prepareOffset(body, side, "palm", "flat")();
        const seated: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          palm.point,
          palm.normal,
          -recess,
        );
        let minDistance: number = Infinity;
        for (const segment of body.colliders.segments) {
          if (segment.bone !== `${side}Hand`) continue;
          const pose = { position: segment.offset, rotation: segment.rotation };
          for (const shape of segment.shapes) {
            const d: number = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(pose)(
              seated,
              seated,
            );
            if (d < minDistance) minDistance = d;
          }
        }
        assert.ok(
          minDistance <= AutoMovieEngineFilmTolerance.REFINEMENT,
          `${build} ${side} palm centre stays ${(minDistance * 1000).toFixed(2)} mm from hand skin`,
        );
      }
    }
  });
});
