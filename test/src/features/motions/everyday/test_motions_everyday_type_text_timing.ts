import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanActions,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Typing can hesitate between keys while keeping the same presses.
 *
 * Scenarios:
 *
 * 1. A novice types two home keys with the 34 WPM nominal interval.
 * 2. A 0.4 s hesitation after the first press lengthens the gap and action by 0.4
 *    s. Both index fingertips reach their original key centers.
 * 3. A hesitation after the last press is refused on the key index.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios state the nominal cadence, authored pause and out-of-range key.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public law on one stored body and two typed keyboard sites. Reads clock events and displayed fingertips.
 * @evidence contracts/development/testing.md#independent-expectations The 34 WPM range endpoint, the authored 0.4-second gap, the standard key pitch and the key travel give independent bounds.
 */
export async function test_motions_everyday_type_text_timing(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const home: IAutoMovieVector3 = {
    x: 0,
    y: body.measure.shoulderHeight - body.measure.upperArm - 0.005,
    z:
      body.rest.get("rightUpperArm")!.z +
      body.measure.forearm +
      0.5 * body.measure.hand,
  };
  const keyboard: IAutoMovieMotionHumanProp = {
    subject: "keyboard",
    frame: { position: home, rotation: { x: 0, y: 1, z: 0, w: 0 } },
    points: {},
    affordances: [
      {
        id: "homeRow",
        kind: "surface",
        frame: AutoMovieEngineTransform.identity(),
        extent: null,
      },
      {
        id: "keys",
        kind: "surface",
        frame: AutoMovieEngineTransform.identity(),
        extent: null,
        width: 0.21,
      },
    ],
  };
  const context = motionActionContext(
    body,
    { keyboard: "keyboard", text: "fj" },
    { props: [keyboard] },
  );
  const skill = { ...context.skill, axes: { ...context.skill.axes, speed: 0 } };
  function typing(
    pauseAfter?: IAutoMovieMotionHumanTypeText.IPause,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanActions.typeText.plan({
      ...context,
      skill,
      params: {
        ...context.params,
        ...(pauseAfter === undefined ? {} : { pauseAfter }),
      },
    });
  }
  function instant(
    plan: IAutoMovieMotionHumanActionPlan,
    index: number,
  ): number {
    return plan.events[index]!.share * plan.duration;
  }
  const baseline: IAutoMovieMotionHumanActionPlan = typing();
  const paused: IAutoMovieMotionHumanActionPlan = typing({
    key: 1,
    seconds: 0.4,
  });
  TestValidator.equals(
    "press names",
    paused.events.map((event): string => event.name),
    ["press1", "press2"],
  );
  const nominal = baseline.variations?.find(
    (use): boolean => use.key === "typeText.interval",
  );
  TestValidator.predicate(
    "the novice interval and the two press instants",
    nominal !== undefined &&
      nclose(nominal.value, 60 / (34 * 5)) &&
      nclose(instant(baseline, 0), 0.3) &&
      nclose(instant(paused, 0), 0.3) &&
      nclose(instant(paused, 1) - instant(baseline, 1), 0.4) &&
      nclose(paused.duration - baseline.duration, 0.4),
  );
  for (const [i, region, sign] of [
    [1, "indexTipRight", -1],
    [0, "indexTipLeft", 1],
  ] as const) {
    const tip: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[region];
    const displayed: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
      target: {
        type: "offset",
        of: { type: "link", link: tip.bone },
        transform: {
          position: tip.point,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      seconds: instant(paused, i),
      before: paused.posture,
    }).position;
    TestValidator.predicate(
      region + " presses its home key to full travel within 2 mm",
      vclose(
        displayed,
        { ...home, x: sign * 1.5 * 0.01905, y: home.y - 0.004 },
        0.002,
      ),
    );
  }
  let refusal: string | undefined;
  try {
    typing({ key: 2, seconds: 0.4 });
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    refusal = error.axis;
  }
  TestValidator.equals(
    "a pause requires a following key",
    refusal,
    "pauseAfter.key",
  );
}
