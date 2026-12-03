import { AutoMovieArchetypeNecklace } from "@automovie/archetypes";
import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWardrobe,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { wardrobeTemplatePlanFixtures } from "../dressing/wardrobeTemplatePlanFixtures";

/**
 * A held necklace clears the crown and transfers to the recipient at release.
 *
 * Scenarios:
 * 1. The two hands carry a rigid ribbon loop on the authored route to the nape.
 * 2. A loop whose aperture equals the recipient's head radius is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Record the placement cues, wear, and limiting aperture.
 * @evidence contracts/development/testing.md#behavioral-verification Use the public wardrobe action and prepared overhead command on a held prop and a stationary recipient.
 * @evidence contracts/development/testing.md#independent-expectations The named nape independently supplies the expected seat, and the authored clock sets the grip and wear boundaries.
 */
export async function test_motions_authoring_reach_neck_loop(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const recipient: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
  const partner = motionActionContext(recipient, {}, { at: { x: 0, y: -0.1, z: 0.4 } });
  const crown = AutoMovieMotionHumanFrame.prepareAt(partner, { target: { type: "site", site: "crown" } })(0);
  const ribbon: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop("medal", AutoMovieArchetypeNecklace.create({
    kind: "ribbon", length: 0.9, breadth: 0.22,
  }), { at: { x: 0, y: crown.position.y + 0.02, z: 0.17 }, yaw: 0 });
  // The plated side grips put both wrists beside their shoulders, as in the
  // rigid shell fixture. They leave the ribbon's aperture and sockets intact.
  const padded = wardrobeTemplatePlanFixtures.stagedWardrobeHelmet(IDENTITY);
  const prop: IAutoMovieMotionHumanProp = {
    ...ribbon,
    shapes: [...ribbon.shapes!, ...padded.shapes!.filter(({ id }) => id?.endsWith("-bar"))],
    affordances: [
      ...ribbon.affordances!.filter(({ kind }) => kind !== "handle"),
      { ...padded.affordances!.find(({ id }) => id === "brace")!, id: "holdLeft" },
      { ...padded.affordances!.find(({ id }) => id === "hold")!, id: "holdRight" },
    ],
  };
  const params: AutoMovieMotionHumanWardrobe.IPlaceOverHead = {
    prop: prop.subject, partner: "recipient", lift: 1, lower: 1, seat: 0.25, recover: 0.5,
  };
  const staged = motionActionContext(body, params, { props: [prop] });
  const phases = AutoMovieMotionHumanPhases.sequence(staged, {
    phases: [{ name: "close", length: 1, fixed: true, event: false }],
  });
  const grips = AutoMovieMotionHumanCustody.share(staged, {
    phases, prop: prop.subject, frame: { type: "world", transform: IDENTITY },
    holders: [
      { side: "left", site: "holdLeft", start: "start" },
      { side: "right", site: "holdRight", start: "start" },
    ],
    path: [{ time: "start", pose: prop.frame }],
  });
  const take: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(staged, {
    phases, base: preparedMotion.part(), parts: [grips],
  });
  const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, take)(
    0,
    take.inputs.map(() => ({ transform: prop.frame, velocity: ZERO, angularVelocity: ZERO, acceleration: ZERO })),
    undefined,
    staged.entry.posture,
  );
  function held(loop: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IPlaceOverHead> {
    return motionActionContext(body, params, {
      props: [loop], posture, holds: { left: loop.subject, right: loop.subject },
      partners: [{ subject: params.partner, body: recipient, plan: syntheticHumanPlan({ duration: 3, posture: partner.entry.posture }) }],
    });
  }

  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWardrobe.placeOverHead(held(prop));
  for (const [name, time] of [["lifted", 1], ["placed", 2], ["release", 2.25]] as const)
    assert.equal(motion.events.find((event) => event.name === name)?.time, time);
  assert.deepEqual(motion.wears, [{
    prop: prop.subject, wearer: params.partner, bone: recipient.surfaces.regions.sternum.bone,
    start: 2.25 / motion.end,
  }]);
  const course = motion.tracks.find((track) => track.type === "prop" && track.prop === prop.subject);
  assert.ok(course?.type === "prop");
  const nape = AutoMovieMotionHumanFrame.prepareAt(partner, { target: { type: "site", site: "nape" } })(0);
  assert.ok(at(course.position, 1).y > crown.position.y);
  assert.ok(AutoMovieEngineVector3.distance(at(course.position, 2), nape.position) <= AutoMovieEngineFilmTolerance.SITE);

  const narrow = held({ ...prop, affordances: prop.affordances?.map((site) =>
    site.id === "opening" ? { ...site, width: 2 * recipient.measure.headRadius } : site,
  ) ?? [] });
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => AutoMovieMotionHumanReach.measureOverHead(narrow, {
    type: "neckLoop", prop: prop.subject, partner: params.partner,
  }));
  assert.equal(refusal?.kind, "affordance");
  assert.equal(refusal?.axis, "opening");
}

/** Evaluate the exported translation polynomial at a named key. */
function at(curve: IAutoMovieMotionHumanPreparedCurve, time: number): IAutoMovieVector3 {
  const segment: number = Math.min(curve.times.indexOf(time), curve.times.length - 2);
  assert.ok(segment >= 0);
  const stride: number = curve.degree + 1;
  const elapsed: number = time - curve.times[segment]!;
  function coordinate(dimension: number): number {
    const first: number = (segment * 3 + dimension) * stride;
    let value: number = 0;
    for (let i: number = curve.degree; i >= 0; --i)
      value = value * elapsed + curve.coefficients[first + i]!;
    return value;
  }
  return { x: coordinate(0), y: coordinate(1), z: coordinate(2) };
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY = { position: ZERO, rotation: { x: 0, y: 0, z: 0, w: 1 } };
