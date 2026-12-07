import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { wallRunHumanWallRunEdge } from "./wallRunHumanWallRunEdge";

describe("wallRunHumanWallRunEdge", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const wall: IAutoMovieMotionHumanProp = {
    subject: "wall",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 3 }, rotation: identity },
    points: {},
    affordances: [
      {
        id: "crest",
        kind: "ledge",
        frame: { translation: { x: 0, y: 2.2, z: -0.1 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
      },
    ],
  };
  const context = motionActionContext(body, {}, { props: [wall] });

  test("reads the named top edge's world position from the wall prop", () => {
    const edge = wallRunHumanWallRunEdge(context, "wall", "crest");
    assert.ok(Math.hypot(edge.x, edge.y - 2.2, edge.z - 2.9) < 1e-12);
  });

  test("refuses an undeclared top affordance on the top axis", () => {
    assert.throws(
      () => wallRunHumanWallRunEdge(context, "wall", "missing"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "top" &&
        error.value === "missing",
    );
  });
});
