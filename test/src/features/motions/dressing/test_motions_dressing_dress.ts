import { AutoMovieArchetypeWearable } from "@automovie/archetypes";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropWear,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanDress,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanPropFrame } from "../../../../../packages/motions/src/perform/internal/HumanPropFrame";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/**
 * How far the steadying hand's surface may sit from its place on the head,
 * metres: the arm planner's fit on a live own-body target, under 2 cm.
 */
const STEADY: number = 0.02;

/** The arm planner's 1 mm linear fit tolerance, in metres. */
const PLAYBACK_SEAT: number = 0.001;

/** Gravity's up for the standing body. */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Putting on a hat or glasses held in the right hand (`dress`): the hand lays
 * the item on the head, where it is worn from the stroke, while the left hand
 * steadies it on the head.
 *
 * On an m-average performer holding the item in the right hand:
 *
 * Scenarios:
 *
 * 1. For each item the plan names `ready` with `strokeStart`, then `stroke`, then
 *    `relax`, and `stroke` is decisive.
 * 2. The item is worn on the head region's bone from `stroke` (the crown's for a
 *    hat, the nose bridge's for glasses), and the right hand's grip on it ends
 *    there, so custody passes without a gap or an overlap. At the transfer the
 *    upright spectacles' socket meets the bridge and stays there in playback
 *    after the empty hand withdraws.
 * 3. At `stroke` the left hand's surface lies on its place on the head, read on
 *    the planned posture: a hat's palm on the left temple, glasses' index
 *    fingertip at the left ear, within 2 cm.
 * 4. Sampling the stroke after first reading the release preserves its contact.
 *    Another seed seats the item at its own stroke.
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
        fingers: item === "hat" ? "up" : "in",
        palm: item === "hat" ? "in" : "down",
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
    const seated: IAutoMovieQuaternion =
      item === "glasses"
        ? upright(AutoMovieEngineQuaternion.rotateVector(contact, UP))
        : AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(contact, {
              x: 0,
              y: 0,
              z: 1,
              w: 0,
            }),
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
    const plan: IAutoMovieMotionHumanActionPlan =
      item === "glasses"
        ? assertSpectaclesPlayback(context, "unit")
        : planItem(context);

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
    if (item === "glasses") assertSpectaclesSeat(context, plan, stroke);

    // 3. The steadying hand.
    const seconds: number = stroke * plan.duration;
    function read(site: string, at: number): IAutoMovieVector3 {
      return AutoMovieMotionHumanFrame.at(context, {
        target: { type: "site", site },
        seconds: at,
        before: (s: number) => plan.posture(s),
      }).position;
    }
    const hand: string = item === "hat" ? "palmLeft" : "indexTipLeft";
    const place: string = item === "hat" ? "templeLeft" : "earLeft";
    const firstHand: IAutoMovieVector3 = read(hand, seconds);
    TestValidator.predicate(
      `${item}: the left hand steadies it on the head`,
      AutoMovieEngineVector3.distance(firstHand, read(place, seconds)) < STEADY,
    );

    // 4. Shuffled reads and the alternate seed.
    read(hand, share(plan, "relax") * plan.duration);
    TestValidator.predicate(
      `${item}: replaying the stroke contact`,
      vclose(read(hand, seconds), firstHand),
    );
    const varied = contextFor(item, "other");
    const other: IAutoMovieMotionHumanActionPlan = planItem(varied);
    TestValidator.predicate(
      `${item}: another seed plans, worn from its own stroke`,
      (other.wears ?? []).some(
        (w: IAutoMovieMotionPropWear): boolean =>
          w.prop === "item" && w.from === share(other, "stroke"),
      ),
    );
    if (item === "glasses") {
      assertSpectaclesSeat(varied, other, share(other, "stroke"));
    }

    // 5. Refusal, seed-independent.
    for (const seed of ["unit", "other"]) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        AutoMovieMotionHumanDress.dress.plan(contextFor(item, seed, {})),
      );
      TestValidator.predicate(
        `${item}: an empty hand refuses (${seed})`,
        refusal?.kind === "affordance" && refusal.axis === "prop",
      );
    }
  }
}

function assertSpectaclesSeat(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDress.IParams>,
  plan: IAutoMovieMotionHumanActionPlan,
  stroke: number,
): void {
  const hand: IAutoMovieMotionFrameTarget.ILink = {
    type: "link",
    link: "rightHand",
  };
  const held: IAutoMovieRigidTransform = HumanPropFrame.relative(
    AutoMovieMotionHumanFrame.at(context, { target: hand, seconds: 0 }),
    context.prop("item").frame(0),
  );
  const seconds: number = stroke * plan.duration;
  function frame(
    target: IAutoMovieMotionFrameTarget,
  ): IAutoMovieRigidTransform {
    return AutoMovieMotionHumanFrame.at(context, {
      target,
      seconds,
      before: (s: number) => plan.posture(s),
    });
  }
  const prop: IAutoMovieRigidTransform = HumanPropFrame.compose(
    frame(hand),
    held,
  );
  const bridge: IAutoMovieRigidTransform = frame({
    type: "site",
    site: "noseBridge",
  });
  const wear = context
    .prop("item")
    .prop.affordances!.find((a) => a.id === "wear")!;
  TestValidator.predicate(
    "glasses: the holding hand seats upright glasses at the stroke",
    vclose(socketPoint(prop, wear.frame.translation), bridge.position) &&
      isUpright(
        prop.rotation,
        AutoMovieEngineQuaternion.rotateVector(bridge.rotation, UP),
      ),
  );
}

function assertSpectaclesPlayback(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDress.IParams>,
  seed: string,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const prop: IAutoMovieMotionHumanProp = context.prop("item").prop;
  const hold = prop.affordances!.find((a) => a.id === "hold")!;
  const wear = prop.affordances!.find((a) => a.id === "wear")!;
  const pinch: IAutoMovieMotionHumanHand.IPinched =
    AutoMovieMotionHumanHand.pinch(body, {
      side: "right",
      item: { type: "width", width: hold.aperture! },
    });
  // Transfer the test's prepared grip into the real performance. The entry
  // prop frame already puts the bridge between the posed pinching fingers.
  const setup: IAutoMovieMotionHumanActionLaw<never> = {
    name: "fixturePinch",
    interrupts: {},
    plan: (): IAutoMovieMotionHumanActionPlan => ({
      duration: 0.25,
      events: [],
      contacts: context.entry.supports.map((support) => ({
        ...support,
        from: 0,
        to: 1,
      })),
      holds: [{ side: "right", prop: "item", from: 0, fingers: pinch.joints }],
      posture: () => context.entry.posture,
    }),
  };
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed,
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { level: "trained" },
        },
      ],
      props: [prop],
      laws: [setup],
      composition: AutoMovieMotionHumanChain.subject("a")
        .registered(setup.name)
        .act("dress", context.params).node,
    });
  const placed: IAutoMovieMotionHumanSegment = performance
    .segments("a")
    .find((segment) => segment.name === "dress")!;
  const stroke: number =
    placed.start + share(placed.plan, "stroke") * placed.plan.duration;
  const relax: number =
    placed.start + share(placed.plan, "relax") * placed.plan.duration;
  const region = body.surfaces.regions.noseBridge;
  for (const seconds of [stroke - 1e-6, stroke, relax]) {
    const shown: IAutoMovieRigidTransform = performance.prop(
      prop.subject,
      seconds,
    );
    const bridge =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
        region,
        performance.bones("a", seconds).get(region.bone)!,
      );
    TestValidator.predicate(
      `glasses: playback keeps the upright prop on the nose across release (${seed}, ${seconds} s)`,
      AutoMovieEngineVector3.distance(
        socketPoint(shown, wear.frame.translation),
        bridge.point,
      ) <= PLAYBACK_SEAT && isUpright(shown.rotation, bridge.normal),
    );
  }
  return placed.plan;
}

function socketPoint(
  frame: IAutoMovieRigidTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
  );
}

function isUpright(
  rotation: IAutoMovieQuaternion,
  forward: IAutoMovieVector3,
): boolean {
  return (
    AutoMovieEngineQuaternion.angle(rotation, upright(forward)) <=
    (AutoMovieEngineRomTolerance * Math.PI) / 180
  );
}

function upright(forward: IAutoMovieVector3): IAutoMovieQuaternion {
  const right: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(UP, forward),
  );
  return AutoMovieEngineMath.quaternionFromBasis(
    right,
    AutoMovieEngineVector3.cross(forward, right),
    forward,
  );
}

function planItem(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDress.IParams>,
): IAutoMovieMotionHumanActionPlan {
  try {
    return AutoMovieMotionHumanDress.dress.plan(context);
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
