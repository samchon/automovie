import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFirefight,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFirefighting,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { testAffordance } from "../../internal/fixtures/testAffordance";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../internal/vclose";

/**
 * Keep the cloth in the same hand while its face beats above a lying partner.
 *
 * Scenarios:
 *
 * 1. One beat lasts 0.6 s. The cloth is 0.3 m above the lower goal at its start,
 *    and 20 mm off the region at the midpoint.
 * 2. The default four beats occupy 2.4 s and keep the cloth through the cut.
 * 3. A count rounding to zero is refused on `count`.
 */
export async function test_motions_tasks_beat_flames(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const cloth: IAutoMovieMotionHumanProp = {
    subject: "cloth",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    affordances: [testAffordance("face", "surface", { x: 0, y: 0, z: 0 })],
  };
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(entry, {
    target: { type: "link", link: "rightHand" },
    seconds: 0,
  });
  const options: motionActionContext.IOptions = {
    props: [cloth],
    holds: { right: "cloth" },
    carried: {
      right: {
        position: cloth.frame.position,
        rotation: AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(hand.rotation),
          AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, 180),
        ),
      },
    },
    partners: [
      {
        subject: "partner",
        body,
        plan: syntheticHumanPlan({
          duration: 10,
          posture: {
            root: { x: -0.25, y: 0.8, z: 1.55 },
            yaw: 0,
            pitch: -90,
            roll: 0,
            joints: {},
            limbs: {},
          },
        }),
      },
    ],
  };
  const params: IAutoMovieMotionHumanFirefight.IBeatFlames = {
    prop: "cloth",
    partner: "partner",
    region: "sternum",
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IBeatFlames> =
    motionActionContext(body, { ...params, count: 1 }, options);
  const law: typeof AutoMovieMotionHumanFirefighting.beatFlames =
    AutoMovieMotionHumanFirefighting.beatFlames;
  const plan: IAutoMovieMotionHumanActionPlan = law.plan(context);
  const stroke: number = second(plan, "strokeStart");
  const region: ReturnType<typeof context.aim> = context.aim(
    { kind: "person", subject: "partner", region: "sternum" },
    0,
  );
  const lower: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    region.point,
    region.normal,
    0.02,
  );
  const upper: IAutoMovieVector3 = AutoMovieEngineVector3.add(lower, {
    x: 0,
    y: 0.3,
    z: 0,
  });
  function displayed(seconds: number): IAutoMovieRigidTransform {
    return AutoMovieMotionHumanFrame.at(context, {
      target: { type: "held", prop: "cloth" },
      seconds,
      before: plan.posture,
    });
  }
  TestValidator.predicate(
    "the cloth reaches the two face positions during its beat",
    nclose(second(plan, "strokeEnd") - stroke, 0.6, 1e-12) &&
      vclose(displayed(stroke).position, upper, 0.01) &&
      vclose(displayed(stroke + 0.3).position, lower, 0.01),
  );
  const four: IAutoMovieMotionHumanActionPlan = law.plan(
    motionActionContext(body, params, options),
  );
  TestValidator.predicate(
    "four beats by default keep the cloth",
    nclose(
      second(four, "strokeEnd") - second(four, "strokeStart"),
      2.4,
      1e-12,
    ) &&
      four.holds?.some(
        (hold) => hold.prop === "cloth" && hold.side === "right",
      ) === true,
  );
  TestValidator.equals(
    "a count rounding to zero is refused",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      law.plan(motionActionContext(body, { ...params, count: 0.4 }, options)),
    )?.axis,
    "count",
  );
}

function second(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  return (
    plan.events.find((event) => event.name === name)!.share * plan.duration
  );
}
