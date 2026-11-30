import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanHand } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { HumanColliderPlacement } from "../../../../../packages/motions/src/posture/internal/HumanColliderPlacement";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieMotionHumanHand.close` closes the digits on a prop's site at an
 * instant, holds them, and opens them after its closing instant.
 *
 * Scenarios, on an m-average performer whose posture holds a right-arm goal
 * at a carton's side bar, over a reach's phases (approach 0.6 s, hold 0.5 s,
 * release 0.4 s), closing at `contact` and opening at `release`:
 *
 * 1. The part is one primitive on the right hand's channel from the
 *    `grip.closure` default before `contact` to the `grip.open` default after
 *    `release`, with `gripClosed` and `gripOpen` events and both defaults
 *    reported.
 * 2. At `contact` the hand holds exactly the angles `closed` gives for the
 *    hand where the posture shows it (its posed wrist bone) and the carton's
 *    solids at that second, from the digits the posture had as closing began.
 * 3. Before the window and after it the posture is unchanged.
 * 4. On the performer's own site (the left forearm) the hand holds exactly the
 *    angles `closed` gives on the body's own colliders, the right hand and
 *    forearm left out, as the posture places them.
 * 5. A posture whose arm carries no goal (a planned reach bakes its goals into
 *    the arm's joint angles) closes the digits where its posed hand lies.
 * 6. The same carton stripped of its shapes refuses with `affordance` on
 *    `target` as the part is built.
 * 7. An act of `Grip.on` on the carton's right handle, composed and sampled at
 *    the closing instant, closes the right hand's digits: the reach's planner
 *    removes the arm's goal, and the closure still reads the hand.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the part's shape, the identity with `closed`, the window, the own-body site, the goal-less arm, the refusal and the composed grip.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the part through the owner on a stored body and a stock carton, runs its primitive, and composes a grip through `act`.
 * @evidence contracts/development/testing.md#independent-expectations At the closing instant the minimum-jerk weight is 1, so the blend gives the closure's own angles; outside its window the weight is 0; the hand a posture shows is its posed wrist bone.
 */
export async function test_motions_authoring_hand_close(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model: ReturnType<typeof AutoMovieArchetypeBox.create> =
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    });
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    model,
    { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [carton] },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: -0.3, y: 0.95, z: 0.4 },
    bend: { x: -0.6, y: 0.9, z: 0.1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const holding: IAutoMovieMotionHumanPosture = {
    ...entry,
    limbs: { ...entry.limbs, rightArm: goal },
  };
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => holding;
  const armless: IAutoMovieMotionHumanPosture = {
    ...entry,
    limbs: { ...entry.limbs, rightArm: undefined },
  };

  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanHand.close(context, {
      phases,
      side: "right",
      target: { type: "site", entity: "carton", site: "right" },
      at: "contact",
      until: "release",
    });
  const primitive: IAutoMovieMotionHumanPrimitive = part.primitives[0]!;
  const closing: number = phases.at("contact");
  const opening: number = phases.at("release");
  TestValidator.predicate(
    "one primitive on the right hand over the closing and opening window",
    part.primitives.length === 1 &&
      JSON.stringify(primitive.channels) === JSON.stringify(["rightHand"]) &&
      nclose(primitive.from, closing - 0.15, EPSILON) &&
      nclose(primitive.to, opening + 0.2, EPSILON) &&
      JSON.stringify(part.events.map((e: IAutoMovieMotionEvent): string => e.name)) ===
        JSON.stringify(["gripClosed", "gripOpen"]) &&
      JSON.stringify(
        part.defaults.map((use: IAutoMovieMotionHumanDefault.IUse): string => use.key),
      ) === JSON.stringify(["grip.closure", "grip.open"]),
  );

  const frame: IAutoMovieRigidTransform = context
    .prop("carton")
    .frame(context.start + closing);
  const start: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of Object.keys(holding.joints) as AutoMovieHumanoidBone[])
    if (/^right(Thumb|Index|Middle|Ring|Little)/.test(bone))
      start[bone] = holding.joints[bone]!;
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(body, resolveHumanPosture(body, holding));
  // The hand where a posture shows it: its posed wrist bone.
  function shown(
    posed: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IAutoMovieMotionHumanHand.IWrist {
    const wrist: IAutoMovieResolvedBone = posed.get("rightHand")!;
    return { point: wrist.worldPosition, rotation: wrist.worldRotation };
  }
  const expected: IAutoMovieMotionHumanGrip.ICloseResult =
    AutoMovieMotionHumanHand.closed(body, {
      side: "right",
      grip: "power",
      hand: shown(bones),
      colliders: (carton.shapes ?? []).map(
        (
          shape: IAutoMoviePhysicalShape,
        ): IAutoMovieCurlChainUntilContact.ICollider => ({ shape, frame }),
      ),
      from: start,
    });
  const closed: IAutoMovieMotionHumanPosture = primitive.write(
    holding,
    closing,
    before,
  );
  TestValidator.predicate(
    "at the closing instant the hand holds the closure's angles",
    (Object.keys(expected.joints) as AutoMovieHumanoidBone[])
      .filter((bone: AutoMovieHumanoidBone): boolean => bone.startsWith("right"))
      .every((bone: AutoMovieHumanoidBone): boolean =>
        [0, 1, 2].every((axis: number): boolean =>
          nclose(closed.joints[bone]![axis]!, expected.joints[bone]![axis]!, 1e-6),
        ),
      ),
  );
  TestValidator.predicate(
    "before and after the window the posture is unchanged",
    primitive.write(holding, closing - 0.2, before) === holding &&
      primitive.write(holding, phases.duration, before) === holding,
  );

  // The performer's own site: the digits close on the body's own colliders,
  // the closing hand and its forearm left out.
  const own: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanHand.close(
    context,
    {
      phases,
      side: "right",
      target: { type: "site", site: "leftForearm" },
      at: "contact",
    },
  ).primitives[0]!;
  const selfColliders: IAutoMovieCurlChainUntilContact.ICollider[] =
    HumanColliderPlacement(body, bones)
      .filter(
        (part: HumanColliderPlacement.IPlaced): boolean =>
          !/^right(Hand|LowerArm|Thumb|Index|Middle|Ring|Little)/.test(part.bone),
      )
      .flatMap(
        (
          part: HumanColliderPlacement.IPlaced,
        ): IAutoMovieCurlChainUntilContact.ICollider[] =>
          part.shapes.map(
            (
              shape: IAutoMoviePhysicalShape,
            ): IAutoMovieCurlChainUntilContact.ICollider => ({
              shape,
              frame: part.pose,
            }),
          ),
      );
  const selfClosed: IAutoMovieMotionHumanGrip.ICloseResult =
    AutoMovieMotionHumanHand.closed(body, {
      side: "right",
      grip: "power",
      hand: shown(bones),
      colliders: selfColliders,
      from: start,
    });
  const selfWritten: IAutoMovieMotionHumanPosture = own.write(
    holding,
    closing,
    before,
  );
  TestValidator.predicate(
    "on the performer's own site the hand closes on the body's own colliders",
    (Object.keys(selfClosed.joints) as AutoMovieHumanoidBone[])
      .filter((bone: AutoMovieHumanoidBone): boolean => bone.startsWith("right"))
      .every((bone: AutoMovieHumanoidBone): boolean =>
        [0, 1, 2].every((axis: number): boolean =>
          nclose(
            selfWritten.joints[bone]![axis]!,
            selfClosed.joints[bone]![axis]!,
            1e-6,
          ),
        ),
      ),
  );
  const armlessStart: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of Object.keys(armless.joints) as AutoMovieHumanoidBone[])
    if (/^right(Thumb|Index|Middle|Ring|Little)/.test(bone))
      armlessStart[bone] = armless.joints[bone]!;
  const goalless: IAutoMovieMotionHumanGrip.ICloseResult =
    AutoMovieMotionHumanHand.closed(body, {
      side: "right",
      grip: "power",
      hand: shown(poseBones(body, resolveHumanPosture(body, armless))),
      colliders: (carton.shapes ?? []).map(
        (
          shape: IAutoMoviePhysicalShape,
        ): IAutoMovieCurlChainUntilContact.ICollider => ({ shape, frame }),
      ),
      from: armlessStart,
    });
  const angled: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanHand.close(
    context,
    {
      phases,
      side: "right",
      target: { type: "site", entity: "carton", site: "right" },
      at: "contact",
    },
  ).primitives[0]!.write(armless, closing, () => armless);
  TestValidator.predicate(
    "an arm with no goal closes the digits where its posed hand lies",
    (Object.keys(goalless.joints) as AutoMovieHumanoidBone[])
      .filter((bone: AutoMovieHumanoidBone): boolean => bone.startsWith("right"))
      .every((bone: AutoMovieHumanoidBone): boolean =>
        [0, 1, 2].every((axis: number): boolean =>
          nclose(angled.joints[bone]![axis]!, goalless.joints[bone]![axis]!, 1e-6),
        ),
      ),
  );
  const hollow: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [{ ...carton, shapes: [] }] },
  );
  TestValidator.equals(
    "a prop with no solid refuses on the target",
    refusal(
      (): unknown =>
        AutoMovieMotionHumanHand.close(hollow, {
          phases: AutoMovieMotionHumanPhases.of(hollow, {
            approach: 0.6,
            hold: 0.5,
            release: 0.4,
          }),
          side: "right",
          target: { type: "site", entity: "carton", site: "right" },
          at: "contact",
        }),
    ),
    ["affordance", "target"],
  );

  // A grip composed through the act: the reach's planner writes the arm as
  // joint angles, and the closure reads the hand those angles place.
  const gripped: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(
    context,
    {
      phases: gripped,
      base: AutoMovieMotionHumanBase.entered(context, { phases: gripped }),
      parts: [
        AutoMovieMotionHumanGrip.on(context, {
          phases: gripped,
          target: { type: "site", entity: "carton", site: "right" },
          side: "right",
          at: "contact",
          release: "release",
        }),
      ],
    },
  );
  let sampled: IAutoMovieMotionHumanPosture | undefined;
  TestValidator.equals(
    "an act of Grip.on samples through the closure without a refusal",
    refusal((): void => {
      sampled = plan.posture(gripped.at("contact"));
    }),
    null,
  );
  TestValidator.predicate(
    "the composed grip closes the right hand's digits at the closing instant",
    sampled !== undefined &&
      (["rightIndexProximal", "rightMiddleProximal"] as const).every(
        (bone: AutoMovieHumanoidBone): boolean =>
          (sampled!.joints[bone]?.[0] ?? 0) >
          (entry.joints[bone]?.[0] ?? 0) + 1,
      ),
  );
}

/* The kind and axis of the refusal a call throws; null when it returns. */
function refusal(run: () => unknown): readonly [string, string] | null {
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return refused === null ? null : [refused.kind, refused.axis];
}

/* Rounding of a second, seconds. */
const EPSILON: number = 1e-9;
