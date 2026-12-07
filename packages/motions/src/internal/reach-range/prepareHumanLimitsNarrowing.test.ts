import type { IAutoMovieMotionHumanLimits } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanLimitsNarrowing } from "./prepareHumanLimitsNarrowing";
import { readHumanLimits } from "./readHumanLimits";

describe("prepareHumanLimitsNarrowing", async () => {
  const body = await humanFixtureBody("m-average");
  const baseContext = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(baseContext, {
    phases: [
      { name: "lead", length: 0.25, fixed: true, event: false },
      { name: "open", length: 1.25, fixed: true },
      { name: "close", length: 0.5, fixed: true },
    ],
  });

  test("admits a timed narrowing inside the body's joint range", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const kneeOwn: IAutoMovieMotionHumanLimits.IJoint =
      readHumanLimits(context).joints.leftLowerLeg!;
    const narrowed: IAutoMovieMotionHumanLimits.IJoint = {
      flexion: {
        minimum: Math.max(kneeOwn.flexion.minimum, 0),
        maximum: Math.min(kneeOwn.flexion.maximum, 60),
      },
      abduction: { ...kneeOwn.abduction },
      twist: { ...kneeOwn.twist },
    };
    const part = prepareHumanLimitsNarrowing(context, {
      phases,
      start: "open",
      end: "close",
      joints: { leftLowerLeg: narrowed },
    });
    assert.equal(part.limits.length, 1);
    assert.equal(part.limits[0]!.start, 0.25);
    assert.equal(part.limits[0]!.end, 1.5);
    assert.deepEqual(part.limits[0]!.joints, { leftLowerLeg: narrowed });
  });

  test("refuses a closing instant earlier than the opening instant", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    assert.throws(
      () =>
        prepareHumanLimitsNarrowing(context, {
          phases,
          start: "close",
          end: "open",
          joints: {},
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "to",
    );
  });

  test("refuses an empty range or a range wider than the body's own constraint", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const kneeOwn: IAutoMovieMotionHumanLimits.IJoint =
      readHumanLimits(context).joints.leftLowerLeg!;
    assert.throws(
      () =>
        prepareHumanLimitsNarrowing(context, {
          phases,
          start: "open",
          end: "close",
          joints: {
            leftLowerLeg: {
              ...kneeOwn,
              flexion: { minimum: 45, maximum: 20 },
            },
          },
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "joints.leftLowerLeg.flexion",
    );

    assert.throws(
      () =>
        prepareHumanLimitsNarrowing(context, {
          phases,
          start: "open",
          end: "close",
          joints: {
            leftLowerLeg: {
              ...kneeOwn,
              flexion: {
                minimum: kneeOwn.flexion.minimum,
                maximum: kneeOwn.flexion.maximum + 5,
              },
            },
          },
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "joints.leftLowerLeg.flexion",
    );
  });
});
