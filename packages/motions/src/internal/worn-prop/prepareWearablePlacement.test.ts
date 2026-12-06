import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { UP } from "../reference-frames/UP";
import { prepareWearablePlacement } from "./prepareWearablePlacement";

const HALF: number = Math.SQRT1_2;
// A cap's socket under its crown, its +Y the cap's own; a badge's socket
// behind its face, its +Y the badge's +Z.
const CAP: IAutoMovieAffordance = testAffordance("wear", "socket", { x: 0, y: 0.03, z: 0.01 });
const BADGE: IAutoMovieAffordance = testAffordance(
  "wear",
  "socket",
  { x: 0.01, y: -0.02, z: 0.004 },
  { x: HALF, y: 0, z: 0, w: HALF },
);

function wearable(...affordances: IAutoMovieAffordance[]): IAutoMovieMotionHumanProp {
  return { subject: "piece", frame: ORIGIN, points: {}, affordances };
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    AutoMovieEngineVector3.distance(actual, expected) < 1e-9,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("prepareWearablePlacement", () => {
  test("lays the wear socket on the region's point along its inward normal", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, { yaw: 30 }).entry.posture;
    for (const [region, wear] of [
      ["crown", CAP],
      ["chestLeft", BADGE],
    ] as const satisfies readonly (readonly [AutoMovieHumanoidRegion, IAutoMovieAffordance])[]) {
      const { align, place, trunk } = prepareWearablePlacement(body, wearable(wear), region);
      const at = trunk(posture);
      const into: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(wear.frame.rotation, UP);
      for (const turn of [0, 70]) {
        const frame: IAutoMovieRigidTransform = place(at, align(at, posture.yaw), turn);
        near(
          AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, wear.frame.translation),
          ),
          at.point,
        );
        near(
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, into),
          AutoMovieEngineVector3.scale(at.normal, -1),
        );
      }
    }
  });

  test("refuses a wearable without a wear socket before reading the body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    assert.throws(
      (): unknown => prepareWearablePlacement(body, wearable(testAffordance("hold", "handle", CAP.frame.translation)), "crown"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "prop" &&
        error.value === "piece",
    );
  });
});
