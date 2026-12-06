import { AutoMovieEngineBoneIndex, AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";
import { AutoMovieMotionHumanEvaluator } from "@automovie/motions";
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { measure } from "../collider-audit/auto-movie-motion-human-audit-tangle/measure";
import { HUMAN_MOTION_AUDIT_LIMITS } from "../human-motion-verdict/HUMAN_MOTION_AUDIT_LIMITS";
import { wipe } from "./wipe";

describe("wipe", () => {
  let body: IAutoMovieMotionHumanBody;
  // The household capture's counter: 225 mm below the elbow, 0.4 m ahead.
  let top: number;
  before(async () => {
    body = await humanFixtureBody("m-average");
    top = body.measure.shoulderHeight - body.measure.upperArm - 0.225;
  });

  /** The context of a wipe of `count` circles by `hand` on the counter `x` metres across. */
  function context(
    hand: AutoMovieHumanSide,
    x: number,
    count: number,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams> {
    return motionActionContext(body, { hand, on: { kind: "point", at: { x, y: top, z: 0.4 }, frame: "world" }, count });
  }

  for (const [hand, x] of [
    ["right", -0.15],
    ["left", 0.15],
  ] as const)
    test(`brackets the ${hand} hand's circles by its cues, keeps the body untangled and withdraws without an elbow jump`, () => {
      const wiping = context(hand, x, 3);
      const motion: IAutoMovieMotionHumanPrepared = wipe(wiping);
      const time = (name: string): number | undefined =>
        motion.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)?.time;
      const strokeStart: number = time("strokeStart")!;
      const strokeEnd: number = time("strokeEnd")!;
      assert.equal(time("ready"), strokeStart);
      assert.equal(time("relax"), strokeEnd);
      assert.ok(0 < strokeStart && strokeStart < strokeEnd && strokeEnd < motion.end);

      // A microsecond either side of the handover from the circles to the
      // withdrawal leaves the continuous motion negligible.
      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
      const display = motionActionContext.prepareDisplay(body);
      const elbow: number = AutoMovieEngineBoneIndex[`${hand}LowerArm`];
      const bones = (seconds: number) => display(read(seconds, [], undefined, wiping.entry.posture)).bones;
      const at = (seconds: number) => bones(seconds)[elbow]!.worldPosition;
      // The approach and the withdrawal pass the hip: no segment passes into
      // another past the film bound.
      const tangle = measure(
        {
          end: motion.end,
          bones: () => bones,
          segments: () => [{ name: "wipe", offset: 0, entryTime: 0, end: motion.end, plan: motion }],
        },
        "a",
        body,
      );
      assert.ok(tangle.worst.value <= HUMAN_MOTION_AUDIT_LIMITS.tangle);

      const step: number = 1e-6;
      const handover = at(strokeEnd);
      assert.ok(
        Math.max(
          AutoMovieEngineVector3.distance(at(strokeEnd - step), handover),
          AutoMovieEngineVector3.distance(handover, at(strokeEnd + step)),
        ) <= AutoMovieEngineFilmTolerance.JUMP,
      );
    });

  test("refuses a fractional count on the count", () => {
    assert.throws(
      (): unknown => wipe(context("right", -0.15, 2.5)),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === "count",
    );
  });
});
