import { AutoMovieArchetypeWearable } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropWear,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { dress } from "../../../../../packages/motions/src/dressing/internal/dress";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * How far the steadying hand's surface may sit from its place on the head,
 * metres: the arm planner's fit on a live own-body target, under 2 cm.
 */
const STEADY: number = 0.02;

/**
 * Putting on a hat or glasses held in the right hand (`dress`): the hand lays
 * the item on the head, where it is worn from the stroke, while the left hand
 * steadies it on the head.
 *
 * On an m-average performer holding the item in the right hand:
 *
 * 1. For each item the plan names `ready` with `strokeStart`, then `stroke`, then
 *    `relax`, and `stroke` is decisive.
 * 2. The item is worn on the head region's bone from `stroke` (the crown's for a
 *    hat, the nose bridge's for glasses), and the right hand's grip on it ends
 *    there, so custody passes without a gap or an overlap.
 * 3. At `stroke` the left hand's surface lies on its place on the head, read on
 *    the planned posture: a hat's palm on the left temple, glasses' index
 *    fingertip at the left ear, within 2 cm.
 * 4. The same seed replays the same plan; another seed plans validly too, its wear
 *    starting at its own stroke.
 * 5. An empty right hand is refused on `prop` with `affordance`, whatever the
 *    seed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the events, the custody handoff, the steadying hand, determinism and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body holding a staged wearable and reads the plan's events, wears, grip windows and postures.
 * @evidence contracts/development/testing.md#independent-expectations The worn bone is the region's own bone in the body's surface table, the handoff is the equality of the grip's end and the wear's start, and the steadying place is the body's own region read by the frame owner.
 */
export async function test_motions_dressing_dress(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function contextFor(
    item: IAutoMovieMotionHumanDress.Item,
    seed: string,
    holds: Partial<Record<"left" | "right", string>> = { right: "item" },
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDress.IParams> {
    const wearable: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "item",
      AutoMovieArchetypeWearable.create({
        kind: item === "hat" ? "hat" : "spectacles",
      }),
      {
        at: { x: -0.3, y: body.measure.hipHeight, z: 0.3 },
        yaw: item === "hat" ? 0 : 180,
      },
    );
    const resting: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const contact: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.at(
      resting,
      {
        target: { type: "site", site: item === "hat" ? "crown" : "noseBridge" },
        seconds: 0,
      },
    ).rotation;
    const wrist: IAutoMovieQuaternion = AutoMovieMotionHumanHand.facing({
      side: "right",
      facing: {
        fingers: item === "hat" ? "up" : "back",
        palm: item === "hat" ? "in" : "up",
      },
    });
    const hold = wearable.affordances!.find((a) => a.id === "hold")!;
    const wear = wearable.affordances!.find((a) => a.id === "wear")!;
    const pinch: IAutoMovieMotionHumanHand.IPinched | undefined =
      item === "glasses"
        ? AutoMovieMotionHumanHand.pinch(body, {
            side: "right",
            item: { type: "width", width: hold.aperture! },
          })
        : undefined;
    const seated: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(contact, { x: 0, y: 0, z: 1, w: 0 }),
      AutoMovieEngineQuaternion.inverse(wear.frame.rotation),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(wrist),
      seated,
    );
    return motionActionContext<IAutoMovieMotionHumanDress.IParams>(
      body,
      { item, prop: "item", hand: "right" },
      {
        seed,
        props: [wearable],
        ...(pinch === undefined
          ? {}
          : {
              posture: {
                ...resting.entry.posture,
                joints: { ...resting.entry.posture.joints, ...pinch.joints },
              },
            }),
        holds,
        carried: {
          right: {
            position: AutoMovieEngineVector3.subtract(
              pinch?.contact ?? body.surfaces.sockets.gripRight.point,
              AutoMovieEngineQuaternion.rotateVector(
                rotation,
                hold.frame.translation,
              ),
            ),
            rotation,
          },
        },
      },
    );
  }

  for (const item of ["hat", "glasses"] as const) {
    const context = contextFor(item, "unit");
    const plan: IAutoMovieMotionHumanActionPlan = planItem(context);

    // 1. Events.
    const stroke: number = share(plan, "stroke");
    TestValidator.predicate(
      `${item}: ready with strokeStart, then stroke, then relax`,
      share(plan, "ready") === share(plan, "strokeStart") &&
        share(plan, "strokeStart") < stroke &&
        stroke < share(plan, "relax"),
    );

    // 2. Custody.
    const region =
      body.surfaces.regions[item === "hat" ? "crown" : "noseBridge"];
    const wear: IAutoMovieMotionPropWear | undefined = (plan.wears ?? []).find(
      (w: IAutoMovieMotionPropWear): boolean => w.prop === "item",
    );
    const grip: IAutoMovieMotionHumanContactWindow | undefined =
      plan.contacts.find(
        (c: IAutoMovieMotionHumanContactWindow): boolean =>
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.subject === "item",
      );
    TestValidator.predicate(
      `${item}: worn on its region's bone from the stroke, the grip ending there`,
      wear !== undefined &&
        wear.bone === region.bone &&
        wear.from === stroke &&
        grip !== undefined &&
        grip.to === stroke,
    );

    // 3. The steadying hand.
    const seconds: number = stroke * plan.duration;
    const read = (site: string) =>
      AutoMovieMotionHumanFrame.at(context, {
        target: { type: "site", site },
        seconds,
        before: (s: number) => plan.posture(s),
      }).position;
    const hand: string = item === "hat" ? "palmLeft" : "indexTipLeft";
    const place: string = item === "hat" ? "templeLeft" : "earLeft";
    TestValidator.predicate(
      `${item}: the left hand steadies it on the head`,
      AutoMovieEngineVector3.distance(read(hand), read(place)) < STEADY,
    );

    // 4. Determinism.
    const again: IAutoMovieMotionHumanActionPlan = planItem(
      contextFor(item, "unit"),
    );
    const other: IAutoMovieMotionHumanActionPlan = planItem(
      contextFor(item, "other"),
    );
    TestValidator.equals(
      `${item}: the same seed replays`,
      JSON.stringify({ d: again.duration, e: again.events }),
      JSON.stringify({ d: plan.duration, e: plan.events }),
    );
    TestValidator.predicate(
      `${item}: another seed plans, worn from its own stroke`,
      (other.wears ?? []).some(
        (w: IAutoMovieMotionPropWear): boolean =>
          w.prop === "item" && w.from === share(other, "stroke"),
      ),
    );

    // 5. Refusal, seed-independent.
    for (const seed of ["unit", "other"]) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        dress.plan(contextFor(item, seed, {})),
      );
      TestValidator.predicate(
        `${item}: an empty hand refuses (${seed})`,
        refusal?.kind === "affordance" && refusal.axis === "prop",
      );
    }
  }
}

function planItem(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDress.IParams>,
): IAutoMovieMotionHumanActionPlan {
  try {
    return dress.plan(context);
  } catch (error) {
    throw new Error(`The stock ${context.params.item} dressing did not plan.`, {
      cause: error,
    });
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
