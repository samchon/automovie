import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDrape,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBalance,
  AutoMovieMotionHumanLimits,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTouch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** The horse's seat contact, 1.3 m up on a horse standing at (0, 0, 1). */
const SEAT: IAutoMovieAffordance = {
  id: "seat",
  kind: "seat",
  extent: null,
  width: 0.4,
  frame: {
    translation: { x: 0, y: 1.3, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
};

/** A horse standing still at (0, 0, 1), facing +Z. */
const HORSE: IAutoMovieMotionHumanProp = {
  subject: "horse",
  frame: {
    position: { x: 0, y: 0, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  points: {},
  fixed: true,
  affordances: [SEAT],
};

/** The seat's world origin: the horse's place plus the seat's offset. */
const ORIGIN: IAutoMovieVector3 = AutoMovieEngineVector3.add(
  HORSE.frame.position,
  SEAT.frame.translation,
);

/** The refusal a call throws, or null. */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}

/**
 * A limp body draped across a saddle (`AutoMovieMotionHumanTouch.drape`): laid
 * over `lay` from its entry onto the seat, then carried, folded at the hips as
 * far as they go, poised with its centre of mass over the seat, its free
 * segments hanging plumb, its pelvis bearing on the seat, ending lying.
 *
 * An average man stands at the origin facing +Z beside a horse standing still
 * at (0, 0, 1), its seat 1.3 m up with its frame unturned.
 *
 * Scenarios:
 *
 * 1. Draped for 2 s with the default lay, the plan lasts 2.6 s, is `laid` at
 *    0.6 s (share 0.6 / 2.6), and ends on a lying base.
 * 2. Its one support is the pelvis bearing on the horse from `laid` to the end.
 * 3. It starts at the entry root and, once laid, rests with its root a half
 *    chest depth above the seat.
 * 4. Laid, its hips stand at their full flexion (the body's range, capped at
 *    180 degrees), and its whole-body centre of mass lies over the root along
 *    the carrier's left-right axis.
 * 5. The head and the arms hang plumb: the neck's flexion and the shoulders'
 *    add up to 180 degrees (the shoulder flexed by 180 less the trunk's tilt,
 *    the neck by the tilt), unless one stops at its range.
 * 6. Hung on the carrier's right instead, the same fold results, the root in
 *    the same place.
 * 7. Planned twice, the samples agree, read forward or backward.
 * 8. No carry (`duration` 0) and no laying movement (`lay` 0) are refused on
 *    their axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the drape's timing, its support, its rest on the seat, its fold and poise, the plumb segments, the mirror, determinism and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the published drape law on a fixture body beside a standing horse and reads its plan, its samples and the balance owner's centre of mass.
 * @evidence contracts/development/testing.md#independent-expectations A 0.6 s lay before a 2 s carry gives 2.6 s with `laid` at 0.6 / 2.6; the root rests a half chest depth above the seat; static equilibrium puts the centre of mass over the single support; a plumb arm and head under a trunk tilted t take shoulder 180 - t and neck t.
 */
export async function test_motions_lexicon_drape(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const law: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDrape> =
    AutoMovieMotionHumanTouch.drape;
  const context = (
    params: IAutoMovieMotionHumanDrape,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDrape> => {
    const placed: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDrape> =
      motionActionContext(body, params, { props: [HORSE] });
    // The horse stands still, so the seat's world frame is its offset from
    // the horse's frame, both unturned.
    return {
      ...placed,
      prop: (name: string): IAutoMovieMotionHumanPropReader => ({
        ...placed.prop(name),
        site: (): IAutoMovieRigidTransform => ({
          position: ORIGIN,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }),
      }),
    };
  };
  const params: IAutoMovieMotionHumanDrape = {
    on: "horse",
    frame: "seat",
    duration: 2,
  };
  const left: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDrape> =
    context(params);
  const plan: IAutoMovieMotionHumanActionPlan = law.plan(left);

  // 1. Timing and base.
  const laid: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === "laid",
  );
  TestValidator.predicate(
    "the drape lays the body over 0.6 s, carries it 2 s and ends lying",
    nclose(plan.duration, 2.6, 1e-12) &&
      laid !== undefined &&
      nclose(laid.share, 0.6 / 2.6, 1e-12) &&
      plan.base?.kind === "lying",
  );

  // 2. The pelvis bears on the horse from `laid`.
  const bearing: readonly IAutoMovieMotionHumanContactWindow[] =
    plan.contacts.filter(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.support?.kind === "prop",
    );
  TestValidator.predicate(
    "the pelvis bears on the horse from laid to the end",
    bearing.length === 1 &&
      bearing[0]!.part === "seat" &&
      bearing[0]!.kind === "bear" &&
      bearing[0]!.support?.kind === "prop" &&
      bearing[0]!.support.subject === "horse" &&
      nclose(bearing[0]!.from, 0.6 / 2.6, 1e-12) &&
      bearing[0]!.to === 1,
  );

  // 3. From the entry onto the seat.
  const end: IAutoMovieMotionHumanPosture = plan.posture(2.6);
  TestValidator.predicate(
    "it starts at the entry and rests a half chest depth above the seat",
    vclose(plan.posture(0).root, left.entry.posture.root, 1e-9) &&
      vclose(
        end.root,
        AutoMovieEngineVector3.add(ORIGIN, {
          x: 0,
          y: body.measure.chestDepth / 2,
          z: 0,
        }),
        1e-9,
      ),
  );

  // 4. Folded at the hips' full flexion and poised over the seat.
  const joints: IAutoMovieMotionHumanLimits["joints"] =
    AutoMovieMotionHumanLimits.of(left).joints;
  const hip: number = Math.min(
    180,
    joints.leftUpperLeg?.flexion.maximum ?? 180,
    joints.rightUpperLeg?.flexion.maximum ?? 180,
  );
  const centre: IAutoMovieVector3 = AutoMovieMotionHumanBalance.centre(left, {
    posture: end,
  }).centre;
  TestValidator.predicate(
    "the hips fold fully and the centre of mass lies over the seat",
    end.joints.leftUpperLeg?.[0] === hip &&
      end.joints.rightUpperLeg?.[0] === hip &&
      // `poise` stops within 0.1 mm of the point along its axis.
      nclose(centre.x, end.root.x, 1e-4),
  );

  // 5. The head and the arms hang plumb.
  const neck: number = end.joints.neck?.[0] ?? Number.NaN;
  const shoulder: number = end.joints.leftUpperArm?.[0] ?? Number.NaN;
  TestValidator.predicate(
    "the neck and the shoulder flex by the tilt and 180 less it",
    nclose(neck + shoulder, 180, 1e-9) ||
      neck === joints.neck?.flexion.maximum ||
      shoulder === joints.leftUpperArm?.flexion.maximum,
  );

  // 6. The mirror on the carrier's right.
  const right: IAutoMovieMotionHumanPosture = law
    .plan(context({ ...params, head: "right" }))
    .posture(2.6);
  TestValidator.predicate(
    "hung on the right, the fold is the same",
    vclose(right.root, end.root, 1e-9) &&
      right.joints.leftUpperLeg?.[0] === hip &&
      // 0.1 mm of poise over a trunk lever of some 0.3 m is under 0.05 deg.
      nclose(right.joints.neck?.[0] ?? Number.NaN, neck, 0.05),
  );

  // 7. Determinism and sample order.
  const times: number[] = Array.from(
    { length: 27 },
    (_: unknown, i: number): number => i / 10,
  );
  const again: IAutoMovieMotionHumanActionPlan = law.plan(context(params));
  const forward: string = JSON.stringify(
    times.map((t: number): IAutoMovieMotionHumanPosture => plan.posture(t)),
  );
  const backward: IAutoMovieMotionHumanPosture[] = [...times]
    .reverse()
    .map((t: number): IAutoMovieMotionHumanPosture => again.posture(t))
    .reverse();
  TestValidator.predicate(
    "planned twice and read backward, the samples agree",
    forward === JSON.stringify(backward),
  );

  // 8. Refusals.
  TestValidator.predicate(
    "no carry and no laying movement are refused on their axes",
    refusal(() => law.plan(context({ ...params, duration: 0 })))?.axis ===
      "duration" &&
      refusal(() => law.plan(context({ ...params, lay: 0 })))?.axis === "lay",
  );
}
