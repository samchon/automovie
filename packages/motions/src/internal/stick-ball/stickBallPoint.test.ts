import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { stickBallPoint } from "./stickBallPoint";

test("reads the requested authored contact and refuses a missing point", () => {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const blade: IAutoMovieAffordance = {
    id: "blade",
    kind: "surface",
    extent: null,
    frame: {
      translation: { x: 0, y: 0.1, z: 0.2 },
      rotation: frame.rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const reader: IAutoMovieMotionHumanPropReader = {
    prop: {
      subject: "practice-stick",
      frame,
      points: {},
      affordances: [{ ...blade, id: "grip" }, blade],
    },
    frame: () => frame,
  };
  assert.equal(stickBallPoint(reader, "blade"), blade);
  assert.throws(
    () => stickBallPoint(reader, "scoop"),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "stick" &&
      error.value === "practice-stick" &&
      error.reason.includes("scoop"),
  );
});
