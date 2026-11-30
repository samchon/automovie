import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCoatPartner,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGetDressed,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * Hold the coat open, then attach it to the wearer on release.
 *
 * Scenarios:
 *
 * 1. Carry a real jacket by its back collar up to a partner. Keep the grip open
 *    for the two authored seconds and the settle before it transfers.
 * 2. End the grip and start the wear at the same event.
 */
export async function test_motions_dressing_coat_partner(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const jacket: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "coat",
    AutoMovieArchetypeStageJacket.create(),
    { at: { x: -0.2, y: 0.9, z: 0.12 }, yaw: 0 },
  );
  const options = { props: [jacket] };
  const grasp: IAutoMovieMotionHumanGrip.IHeld = AutoMovieMotionHumanGrip.at(
    motionActionContext(body, {}, options),
    {
      side: "right",
      target: { type: "site", entity: jacket.subject, site: "backCollar" },
      seconds: 0,
    },
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    grasp.goal.rotation!,
  );
  const partner = motionActionContext(
    body,
    {},
    { at: { x: -0.25, y: 0, z: 0.38 } },
  );
  const params: IAutoMovieMotionHumanCoatPartner = {
    prop: jacket.subject,
    partner: "wearer",
    hold: 2,
  };
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanGetDressed.coatPartner.plan(
      motionActionContext(body, params, {
        ...options,
        partners: [
          {
            subject: params.partner,
            body,
            plan: {
              ...syntheticHumanPlan({ duration: 10 }),
              posture: () => partner.entry.posture,
            },
          },
        ],
        holds: { right: params.prop },
        carried: {
          right: {
            position: AutoMovieEngineQuaternion.rotateVector(
              inverse,
              AutoMovieEngineVector3.subtract(
                jacket.frame.position,
                grasp.goal.point,
              ),
            ),
            rotation: AutoMovieEngineQuaternion.multiply(
              inverse,
              jacket.frame.rotation,
            ),
          },
        },
      }),
    );
  const ready: number = plan.events.find(
    (e) => e.name === "collarReady",
  )!.share;
  const worn: number = plan.events.find((e) => e.name === "jacketWorn")!.share;
  TestValidator.predicate(
    "the authored hold is followed by the fixed collar settle",
    nclose((worn - ready) * plan.duration, 2.28),
  );
  TestValidator.predicate(
    "wear begins as the carrying grip ends",
    (plan.wears ?? []).some(
      (w) =>
        w.prop === params.prop &&
        w.wearer === params.partner &&
        w.bone === "chest" &&
        w.from === worn,
    ) &&
      plan.contacts.some(
        (c) =>
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.subject === params.prop &&
          c.to === worn,
      ),
  );
}
