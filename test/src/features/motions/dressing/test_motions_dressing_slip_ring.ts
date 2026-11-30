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
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSlipRing,
  IAutoMovieMotionPropWear,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGetDressed,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../internal/vclose";

/**
 * Slipping a ring onto a partner's finger (`slipRing`): the right hand lays the
 * ring on the partner's presented ring finger while the left palm steadies the
 * partner's forearm, leading and lagging the ring hand.
 *
 * On an m-average dresser holding a ring in the right hand, facing a partner
 * 0.8 m ahead who presents the left hand:
 *
 * Scenarios:
 *
 * 1. The plan names `ready` with `strokeStart`, then `strokeEnd`, then `relax`.
 * 2. The ring is worn on the partner's left ring finger's proximal phalanx from
 *    `strokeEnd`, and the right hand's grip on it ends there.
 * 3. The left hand is on the partner's forearm before the right hand leaves its
 *    rest and is still there when the right hand is back: the left arm stays
 *    beneath the forearm at `strokeStart` and at `relax`.
 * 4. Reading the earlier contact again after the later one preserves its frame.
 * 5. Slipping a ring onto oneself refuses on `partner`, and an empty right hand on
 *    `prop`, whatever the seed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the events, the custody handoff, the steadying hand's lead and lag, out-of-order reads and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on stored bodies with a presenting partner and reads the plan's events, wears, grip windows and postures.
 * @evidence contracts/development/testing.md#independent-expectations The worn bone is the named phalanx of the partner's rig, the handoff is the equality of the grip's end and the wear's start, and the lead and lag are the steadying arm's goal at the ring hand's instants.
 */
export async function test_motions_dressing_slip_ring(): Promise<void> {
  const slipRing: typeof AutoMovieMotionHumanGetDressed.slipRing =
    AutoMovieMotionHumanGetDressed.slipRing;
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const present: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanGetDressed.presentHand.plan(
      motionActionContext(
        body,
        { side: "left", hold: 1 },
        { at: { x: 0, y: 0, z: 0.8 }, yaw: 180 },
      ),
    );
  const presenting: IAutoMovieMotionHumanPosture = present.posture(
    share(present, "ready") * present.duration,
  );
  // This fixture holds the presentation still. Like Godot's skeleton pose
  // reader, retain its admitted bones and return fresh requested frames.
  const displayed = body.poseResolution.read(
    resolveHumanPosture(body, presenting),
  );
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
    const context = motionActionContext(body, params, {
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
    const fixed: IAutoMovieMotionHumanPerformerReader = {
      ...context.performer(partner.subject),
      bones: (_seconds, requested) => displayed.map(requested),
    };
    return {
      ...context,
      performer: (subject) =>
        subject === partner.subject ? fixed : context.performer(subject),
    };
  }
  const params: IAutoMovieMotionHumanSlipRing = {
    prop: "ring",
    partner: "b",
    hand: "left",
    finger: "ring",
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing> =
    contextFor(params);
  const plan: IAutoMovieMotionHumanActionPlan = slipRing.plan(context);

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
  const grip: IAutoMovieMotionHumanContactWindow | undefined =
    plan.contacts.find(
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
  function palmAt(seconds: number): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.at(context, {
      target: { type: "site", site: "palmLeft" },
      seconds,
      before: (time: number): IAutoMovieMotionHumanPosture =>
        plan.posture(time),
    }).position;
  }
  const start: number = share(plan, "strokeStart") * plan.duration;
  const firstPalm: IAutoMovieVector3 = palmAt(start);
  for (const name of ["strokeStart", "relax"] as const) {
    const seconds: number = share(plan, name) * plan.duration;
    const palm: IAutoMovieVector3 =
      name === "strokeStart" ? firstPalm : palmAt(seconds);
    const faces: readonly IAutoMovieVector3[] = (
      ["front", "back", "left", "right"] as const
    ).map(
      (face): IAutoMovieVector3 =>
        AutoMovieMotionHumanFrame.at(context, {
          target: {
            type: "segment",
            entity: "b",
            link: "leftLowerArm",
            share: 0.5,
            face,
          },
          seconds,
        }).position,
    );
    const underside: IAutoMovieVector3 = faces.reduce(
      (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 =>
        a.y < b.y ? a : b,
    );
    const gap: number = AutoMovieEngineVector3.distance(palm, underside);
    TestValidator.predicate(
      `the steadying palm is on the forearm's underside at ${name} (gap ${gap.toFixed(4)} m)`,
      gap < 0.01,
    );
  }

  // 4. The prepared contact can be read out of order.
  TestValidator.predicate(
    "replaying the earlier palm frame",
    vclose(palmAt(start), firstPalm),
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
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
      },
    ],
  };
}
