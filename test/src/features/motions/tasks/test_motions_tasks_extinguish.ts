import { AutoMovieArchetypeFireExtinguisher } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFirefight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFirefighting,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A held extinguisher opens its articulated lever, sweeps around the initial
 * target and returns to the centre before the lever is released.
 *
 * Scenarios:
 *
 * 1. Two fixed full 60-degree sweeps run from 0.5 to 2.9 s. The output crosses the
 *    initial heading at the mid-cycle and opens to both sides.
 * 2. The index works the lever without releasing custody. The drive is at full
 *    travel when the sweep starts, and returns to rest at 3.05 s.
 * 3. An inserted pin and a half-turn sweep are refused on their inputs.
 */
export async function test_motions_tasks_extinguish(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stock = AutoMovieArchetypeFireExtinguisher.create();
  const item: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "item",
    stock,
    {
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
    },
  );
  const params: IAutoMovieMotionHumanFirefight.IExtinguish = {
    prop: "item",
    target: { kind: "point", frame: "world", at: { x: -0.18, y: 0, z: 2.5 } },
    sweeps: 2,
    span: 60,
  };
  const beginning: IAutoMovieMotionHumanPosture = motionActionContext(body, {})
    .entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...beginning,
    limbs: {
      ...beginning.limbs,
      rightArm: {
        point: { x: -0.18, y: 1.06, z: 0.26 },
        bend: { x: -0.37, y: 0.95, z: 0.06 },
      },
    },
  };
  const wrist: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    motionActionContext(body, {}, { posture }),
    { target: { type: "link", link: "rightHand" }, seconds: 0 },
  );
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.inverse(wrist.rotation);
  const offset: IAutoMovieRigidTransform = {
    rotation,
    position: AutoMovieEngineQuaternion.rotateVector(
      rotation,
      AutoMovieEngineVector3.scale(
        stock.affordance("handle").frame.translation,
        -1,
      ),
    ),
  };
  function contextFor(
    p: IAutoMovieMotionHumanFirefight.IExtinguish,
    pulled: boolean = true,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IExtinguish> {
    const context = motionActionContext(body, p, {
      posture,
      props: [item],
      holds: { right: "item" },
      carried: { right: offset },
    });
    return {
      ...context,
      prop: (subject: string): IAutoMovieMotionHumanPropReader => ({
        ...context.prop(subject),
        state: (): Readonly<Record<string, number>> => ({
          pin: pulled ? stock.affordance("pin").travel! : 0,
        }),
      }),
    };
  }
  const context = contextFor(params);
  const law: typeof AutoMovieMotionHumanFirefighting.extinguish =
    AutoMovieMotionHumanFirefighting.extinguish;
  const plan: IAutoMovieMotionHumanActionPlan = law.plan(context);
  const opens: number = second(plan, "strokeStart");
  const closes: number = second(plan, "strokeEnd");
  TestValidator.predicate(
    "the intervals and the stream events",
    nclose(opens, 0.5, 1e-12) &&
      nclose(closes, 2.9, 1e-12) &&
      nclose(plan.duration, 3.4, 1e-12),
  );
  function yaw(seconds: number): number {
    const held: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      {
        target: { type: "held", prop: "item" },
        before: plan.posture,
        seconds,
      },
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(
        held.rotation,
        stock.affordance("nozzle").frame.rotation,
      ),
      { x: 0, y: 1, z: 0 },
    );
    return (Math.atan2(axis.x, axis.z) * 180) / Math.PI;
  }
  const centre: number = yaw(opens);
  TestValidator.predicate(
    "swings around its initial discharge direction",
    nclose(yaw(opens + 0.3) - centre, 30, 4) &&
      nclose(yaw(opens + 0.6), centre, 4) &&
      nclose(yaw(opens + 0.9) - centre, -30, 4) &&
      nclose(yaw(closes), centre, 4),
  );
  const drive: IAutoMovieMotionPropDrive | undefined = plan.drives?.find(
    (d) => d.articulation === "lever",
  );
  TestValidator.predicate(
    "opens during the sweep, then releases the lever and keeps the extinguisher",
    drive !== undefined &&
      nclose(drive.travel(opens), stock.affordance("lever").travel!, 1e-12) &&
      nclose(drive.travel(closes + 0.15), 0, 1e-12) &&
      plan.holds?.some((h) => h.prop === "item" && h.side === "right") === true,
  );
  TestValidator.equals(
    "an inserted pin refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      law.plan(contextFor(params, false)),
    )?.axis,
    "prop",
  );
  TestValidator.equals(
    "a half-turn span refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      law.plan(contextFor({ ...params, span: 180 })),
    )?.axis,
    "sweeps",
  );
}

function second(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  return (
    plan.events.find((event) => event.name === name)!.share * plan.duration
  );
}
