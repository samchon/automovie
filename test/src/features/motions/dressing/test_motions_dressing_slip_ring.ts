import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSlipRing,
  IAutoMovieMotionPropWear,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { slipRing } from "../../../../../packages/motions/src/dressing/internal/slipRing";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * Slipping a ring onto a partner's finger (`slipRing`): the right hand lays
 * the ring on the partner's presented ring finger while the left palm steadies
 * the partner's forearm, leading and lagging the ring hand.
 *
 * On an m-average dresser holding a ring in the right hand, facing a partner
 * 0.45 m ahead who presents the left hand, the arm raised forward:
 *
 * 1. The plan names `ready` with `strokeStart`, then `strokeEnd`, then
 *    `relax`.
 * 2. The ring is worn on the partner's left ring finger's proximal phalanx
 *    from `strokeEnd`, and the right hand's grip on it ends there.
 * 3. The left hand is on the partner's forearm before the right hand leaves
 *    its rest and is still there when the right hand is back: the left arm
 *    holds a goal at `strokeStart` and at `relax`.
 * 4. The same seed replays the same plan.
 * 5. Slipping a ring onto oneself refuses on `partner`, and an empty right
 *    hand on `prop`, whatever the seed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the events, the custody handoff, the steadying hand's lead and lag, determinism and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on stored bodies with a presenting partner and reads the plan's events, wears, grip windows and postures.
 * @evidence contracts/development/testing.md#independent-expectations The worn bone is the named phalanx of the partner's rig, the handoff is the equality of the grip's end and the wear's start, and the lead and lag are the steadying arm's goal at the ring hand's instants.
 */
export async function test_motions_dressing_slip_ring(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0.45 },
    180,
  );
  const { leftArm: _presented, ...limbs } = standing.limbs;
  const presenting: IAutoMovieMotionHumanPosture = {
    ...standing,
    limbs,
    joints: {
      ...standing.joints,
      leftUpperArm: [60, 0, 0],
      leftLowerArm: [30, 0, 0],
      leftHand: [0, 0, 0],
    },
  };
  const partner: motionActionContext.IPartner = {
    subject: "b",
    body,
    plan: {
      ...syntheticHumanPlan({ duration: 10 }),
      posture: (): IAutoMovieMotionHumanPosture => presenting,
    },
  };
  function contextFor(
    params: IAutoMovieMotionHumanSlipRing,
    seed: string = "unit",
    holds: Partial<Record<"left" | "right", string>> = { right: "ring" },
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing> {
    return motionActionContext(body, params, {
      seed,
      props: [ring()],
      partners: [partner],
      holds,
      carried: {
        right: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    });
  }
  const params: IAutoMovieMotionHumanSlipRing = {
    prop: "ring",
    partner: "b",
    hand: "left",
    finger: "ring",
  };
  const plan: IAutoMovieMotionHumanActionPlan = slipRing.plan(contextFor(params));

  // 1. Events.
  const seated: number = share(plan, "strokeEnd");
  TestValidator.predicate(
    "ready with strokeStart, then strokeEnd, then relax",
    share(plan, "ready") === share(plan, "strokeStart") &&
      share(plan, "strokeStart") < seated &&
      seated < share(plan, "relax"),
  );

  // 2. Custody.
  const wear: IAutoMovieMotionPropWear | undefined = (plan.wears ?? []).find(
    (w: IAutoMovieMotionPropWear): boolean => w.prop === "ring",
  );
  const grip: IAutoMovieMotionHumanContactWindow | undefined = plan.contacts.find(
    (c: IAutoMovieMotionHumanContactWindow): boolean =>
      c.kind === "grip" &&
      c.support.kind === "prop" &&
      c.support.subject === "ring",
  );
  TestValidator.predicate(
    "worn on the partner's ring finger from strokeEnd, the grip ending there",
    wear !== undefined &&
      wear.wearer === "b" &&
      wear.bone === "leftRingProximal" &&
      wear.from === seated &&
      grip !== undefined &&
      grip.to === seated,
  );

  // 3. The steadying hand leads and lags.
  const at = (name: string): number => share(plan, name) * plan.duration;
  TestValidator.predicate(
    "the left palm holds the forearm from before the stroke to after the ring hand leaves",
    plan.posture(at("strokeStart")).limbs.leftArm !== undefined &&
      plan.posture(at("relax")).limbs.leftArm !== undefined,
  );

  // 4. Determinism.
  const again: IAutoMovieMotionHumanActionPlan = slipRing.plan(contextFor(params));
  TestValidator.equals(
    "the same seed replays",
    JSON.stringify({ d: again.duration, e: again.events }),
    JSON.stringify({ d: plan.duration, e: plan.events }),
  );

  // 5. Refusals.
  TestValidator.predicate(
    "a ring for oneself refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      slipRing.plan(contextFor({ ...params, partner: "a" })),
    )?.axis === "partner",
  );
  for (const seed of ["unit", "other"]) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      slipRing.plan(contextFor(params, seed, {})),
    );
    TestValidator.predicate(
      `an empty hand refuses (${seed})`,
      refusal?.kind === "affordance" && refusal.axis === "prop",
    );
  }
}

/*
 * A plan event's share.
 */
function share(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share;
}

/*
 * A ring held at its origin, its `wear` socket on the hole's axis.
 */
function ring(): IAutoMovieMotionHumanProp {
  return {
    subject: "ring",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [
      {
        id: "wear",
        kind: "socket",
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        extent: null,
      },
    ],
  };
}
