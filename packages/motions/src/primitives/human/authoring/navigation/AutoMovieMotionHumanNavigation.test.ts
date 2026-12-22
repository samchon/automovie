import { AutoMovieGeometrySpace } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanWalkableFloor,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanBase as Base } from "../locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanNavigation as Navigation } from "./AutoMovieMotionHumanNavigation";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation.test.ts",
  line: 16,
  column: 3,
};

function walkableFloor(): IAutoMovieMotionHumanWalkableFloor {
  const corners = (
    x: readonly [number, number],
    z: readonly [number, number],
  ): IAutoMovieVector3[] => [
    { x: x[0], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[1] },
    { x: x[0], y: 0, z: z[1] },
  ];
  return {
    area: {
      outer: AutoMovieGeometrySpace.footprintRing(corners([-2, 2], [-1, 5])),
      holes: [],
    },
    obstacles: [{ footprint: corners([-0.5, 0.5], [1.5, 2.5]), top: 1 }],
  };
}

describe("AutoMovieMotionHumanNavigation", () => {
  test("walkPath pairs a world destination with the walkable floor and admits in Base.travel", () => {
    const floor = walkableFloor();
    const to: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
    const route = Navigation.walkPath({ floor, to });
    assert.deepEqual(route, {
      target: {
        type: "world",
        transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      within: floor,
    });

    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "navigation-walk-path",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "walk",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: "travel", name: "route" },
            parts: [],
            policy: {},
          },
          binding: {
            timing: { phases: [{ name: "walk", length: 8, fixed: true }] },
            operands: {
              route: Base.travel<"walk" | "start" | "end">({
                ...route,
                steps: { lead: "right", length: 0.6, period: 0.6, swing: 0.4, lift: 0.05 },
                start: "start",
                end: "end",
              }),
            },
          },
        }]),
      ],
    };
    const [action] = performance.performers[0]!.actions;
    assert.ok(action?.program.type === "program");
    const compiled = motionSession().motion.author.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));

    const prepared = motionSession().motion.author.prepare(performance);
    assert.equal(prepared.success, false);
    assert.ok(prepared.errors.some((error) => error.kind === "service"));
  });
});
