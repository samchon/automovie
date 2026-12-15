import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { reachStrike } from "./reachStrike";

describe("strike goal admission", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"), {}, { offset: 2 },
  );
  const target: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: { ...ORIGIN, position: { x: 5, y: 1, z: 0 } },
  };

  // The mark lies several arm lengths away. No level elbow can place the
  // wrist there, even though the target frame and travel are measurable.
  for (const stage of ["contact", "chamber", "windup"] as const) {
    test(`a refused ${stage} bend keeps its performer and first observation time`, (): void => {
      const props: IAutoMovieMotionHumanReach.IStrike<string> = {
        phases: requireMotionValue(AutoMovieMotionHumanPhases.of(context, {
          approach: 0.5, hold: 0.25, release: 0.25,
        })),
        limb: "rightArm",
        side: "right",
        goal: { effector: { type: "hand", side: "right" }, target },
        drive: { type: "speed", speed: 5 },
        through: { x: 0, y: 0, z: 1 },
        follow: 0.1,
        start: "start",
        time: "contact",
        end: "end",
        ...(stage === "windup"
          ? { windup: { bend: { type: "forearmLevel" } } }
          : { bend: { type: "level" }, ...(stage === "chamber" ? { windup: { target } } : {}) }),
      };
      const result: ReturnType<typeof reachStrike> = reachStrike(context, props);
      const finding: IAutoMovieMotionError = readMotionFinding(result);
      assert.equal(result.value, null);
      assert.equal(finding.kind, "reach");
      assert.equal(finding.axis, "elbow");
      assert.equal(finding.location?.subject, context.subject);
      const film: number | undefined = finding.location?.filmTime;
      assert.ok(film !== undefined && film > context.offset && film < context.offset + props.phases.time("contact"));
    });
  }
});
