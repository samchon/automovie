import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBindPartner,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDressPartner,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropWear,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { bindPartner } from "../../../../../packages/motions/src/dressing/internal/bindPartner";
import { dressPartner } from "../../../../../packages/motions/src/dressing/internal/dressPartner";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * Dressing and binding a partner pass a held item from the hand to the
 * partner's body at one instant.
 *
 * On an m-average dresser holding a medal in the right hand, facing a partner
 * facing back from the opposite side, with the shared wrist in the dresser's
 * right arm's reach:
 *
 * 1. `dressPartner` on the partner's sternum names `stroke` before `relax`, and
 *    the medal is worn on the partner's sternum bone from `stroke`.
 * 2. The hand's grip on the medal ends at `stroke`, the share the wear begins, and
 *    no hold on the medal outlasts the act.
 * 3. `bindPartner` with a 0.05 m link to the partner's other wrist wears the
 *    restraint on the right wrist's bone tied to the left wrist's bone with
 *    that slack.
 * 4. Dressing oneself refuses on `partner`; a negative slack refuses on
 *    `link.slack`; a link to the worn bone refuses on `link.region`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the handoff instant, the worn bone, the tie and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans both laws on stored bodies and reads the plan's events, wears, grip windows and holds.
 * @evidence contracts/development/testing.md#independent-expectations Custody passes at one share: the grip window's end equals the wear's start, and the tie's bone and slack are the authored link's.
 */
export async function test_motions_dressing_dress_partner(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const facing: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0.6 },
    180,
  );
  const partner: motionActionContext.IPartner = {
    subject: "b",
    body,
    plan: {
      ...syntheticHumanPlan({ duration: 10 }),
      posture: (): IAutoMovieMotionHumanPosture => facing,
    },
  };
  function contextFor<P extends IAutoMovieMotionHumanDressPartner>(
    params: P,
  ): IAutoMovieMotionHumanActionContext<P> {
    const resting: IAutoMovieMotionHumanActionContext<P> = motionActionContext(
      body,
      params,
      { partners: [partner] },
    );
    const contact: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.at(
      resting,
      {
        target: { type: "site", entity: "b", site: params.region },
        seconds: 0,
      },
    ).rotation;
    const wrist: IAutoMovieQuaternion = AutoMovieMotionHumanHand.facing({
      side: "right",
      facing: {
        fingers: params.region === "sternum" ? "up" : "down",
        palm: "forward",
      },
    });
    const inward: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      contact,
      { x: 0, y: 0, z: 1, w: 0 },
    );
    return motionActionContext(body, params, {
      at: { x: body.measure.shoulderHalfWidth, y: 0, z: 0.15 },
      props: [medal()],
      partners: [partner],
      holds: { right: "medal" },
      carried: {
        right: {
          position: body.surfaces.sockets.gripRight.point,
          rotation: AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(wrist),
            inward,
          ),
        },
      },
    });
  }

  const dressed: IAutoMovieMotionHumanActionPlan = dressPartner.plan(
    contextFor<IAutoMovieMotionHumanDressPartner>({
      prop: "medal",
      partner: "b",
      region: "sternum",
    }),
  );
  const stroke: number = share(dressed, "stroke");
  TestValidator.predicate(
    "stroke before relax",
    stroke < share(dressed, "relax"),
  );
  const wear: IAutoMovieMotionPropWear | undefined = (dressed.wears ?? []).find(
    (w: IAutoMovieMotionPropWear): boolean => w.prop === "medal",
  );
  TestValidator.predicate(
    "worn on the partner's sternum bone from the stroke",
    wear !== undefined &&
      wear.wearer === "b" &&
      wear.bone === body.surfaces.regions.sternum.bone &&
      wear.from === stroke,
  );
  const grip: IAutoMovieMotionHumanContactWindow | undefined =
    dressed.contacts.find(
      (c: IAutoMovieMotionHumanContactWindow): boolean =>
        c.kind === "grip" &&
        c.support.kind === "prop" &&
        c.support.subject === "medal",
    );
  TestValidator.predicate(
    "the grip ends as the wear begins",
    grip !== undefined && grip.to === stroke,
  );
  TestValidator.predicate(
    "no hold outlasts the act",
    (dressed.holds ?? []).every((h) => h.prop !== "medal"),
  );

  const bound: IAutoMovieMotionHumanActionPlan = bindPartner.plan(
    contextFor<IAutoMovieMotionHumanBindPartner>({
      prop: "medal",
      partner: "b",
      region: "wristRight",
      link: { type: "region", region: "wristLeft", slack: 0.05 },
    }),
  );
  const tied: IAutoMovieMotionPropWear | undefined = (bound.wears ?? []).find(
    (w: IAutoMovieMotionPropWear): boolean => w.prop === "medal",
  );
  TestValidator.predicate(
    "tied to the other wrist with the slack",
    tied !== undefined &&
      tied.bone === body.surfaces.regions.wristRight.bone &&
      tied.link !== undefined &&
      tied.link.type === "bone" &&
      tied.link.bone === body.surfaces.regions.wristLeft.bone &&
      tied.link.slack === 0.05,
  );

  TestValidator.equals(
    "dressing oneself refuses",
    refusal(() =>
      dressPartner.plan(
        contextFor<IAutoMovieMotionHumanDressPartner>({
          prop: "medal",
          partner: "a",
          region: "sternum",
        }),
      ),
    ),
    "partner",
  );
  TestValidator.equals(
    "a negative slack refuses",
    refusal(() =>
      bindPartner.plan(
        contextFor<IAutoMovieMotionHumanBindPartner>({
          prop: "medal",
          partner: "b",
          region: "wristRight",
          link: { type: "region", region: "wristLeft", slack: -0.01 },
        }),
      ),
    ),
    "link.slack",
  );
  TestValidator.equals(
    "a link to the worn bone refuses",
    refusal(() =>
      bindPartner.plan(
        contextFor<IAutoMovieMotionHumanBindPartner>({
          prop: "medal",
          partner: "b",
          region: "wristRight",
          link: { type: "region", region: "wristRight", slack: 0.05 },
        }),
      ),
    ),
    "link.region",
  );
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
 * The axis a plan refuses on, or none when it plans.
 */
function refusal(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    throw error;
  }
  return undefined;
}

/*
 * A medal held at its origin.
 */
function medal(): IAutoMovieMotionHumanProp {
  return {
    subject: "medal",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [],
  };
}
