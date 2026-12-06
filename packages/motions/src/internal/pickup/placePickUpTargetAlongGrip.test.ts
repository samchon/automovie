import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { placePickUpTargetAlongGrip } from "./placePickUpTargetAlongGrip";

const TARGET = {
  point: { x: 3, y: 1, z: 0 },
  axis: { x: 0, y: 1, z: 0 },
  width: 0.03,
};
const BAND: IAutoMovieAffordance = {
  id: "handle",
  kind: "bar",
  extent: null,
  length: 0.8,
  frame: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
};

test("uses the handle length to shift only the grip point", (): void => {
  const placed = placePickUpTargetAlongGrip(
    {
      params: { prop: "case", handle: "handle", along: 0.75 },
      prop: (name) => {
        assert.equal(name, "case");
        return { prop: { affordances: [BAND] } };
      },
    },
    TARGET,
  );
  assert.deepEqual(placed, { ...TARGET, point: { x: 3, y: 1.2, z: 0 } });
  assert.equal(TARGET.point.y, 1);
});

test("refuses an out-of-range share before reading the prop", (): void => {
  assert.throws(
    () =>
      placePickUpTargetAlongGrip(
        {
          params: { prop: "case", handle: "handle", along: -0.1 },
          prop: () => assert.fail("the prop must only be read after admission"),
        },
        TARGET,
      ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "along",
  );
});
