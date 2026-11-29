import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMovieMotionWeaponContact,
  IAutoMovieMotionWeaponPath,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * An act offers its parts' weapons to the performance: each weapon's capsules
 * read the posture without the modifiers that ride it, a committed stop
 * reaches each weapon's own contacts and prepares every modifier again, and
 * the one weapon carrying a strike record gives the plan its record.
 *
 * On a 2 s still base, a head primitive holds the neck's first angle at 20
 * degrees, and a `ride` modifier sets it to 99 over the whole action. The
 * weapon `fist` sweeps one capsule whose path's x is the neck angle it reads.
 *
 * Scenarios:
 *
 * 1. The plan's posture reads 99 at 1 s, the fist's capsule reads its free
 *    course, 20, and the plan's weapons are that capsule.
 * 2. A stop with contacts of `fist` and `kick` gives the fist only its own,
 *    and prepares the ride a second time.
 * 3. The plan's record is the fist's.
 * 4. A weapon riding a modifier the act lacks is refused on
 *    `parts[1].weapons[0].rides`; two weapons each carrying a record are
 *    refused as `affordance` on `weapons`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the free course, the capsules, the stop routing, the re-preparation, the record and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts with a probe weapon and modifier and reads the plan's posture, weapons, stop and record.
 * @evidence contracts/development/testing.md#independent-expectations The free course is the primitive's own 20 degrees and the ridden posture the modifier's 99; the routing and the call counts are the probes' own records.
 */
export async function test_motions_authoring_act_weapon(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const base: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({
    duration: 2,
  });
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "act", length: 2, fixed: true, event: false }],
    });
  let prepared: number = 0;
  const ride: IAutoMovieMotionHumanModifier = {
    name: "ride",
    stage: "contact",
    channels: ["head"],
    influence: { from: 0, to: 2, rise: 0, fall: 0, peak: 1 },
    prepare: (): void => {
      ++prepared;
    },
    write: (
      props: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => ({
      ...props.posture,
      joints: { ...props.posture.joints, neck: [99, 0, 0] },
    }),
  };
  const received: IAutoMovieMotionWeaponContact[][] = [];
  const record: IAutoMovieMotionHumanStrikingRecord.IRecord = {
    limb: "rightHand",
    offset: { x: 0, y: 0, z: 0 },
    planned: { x: 0, y: 0, z: 0 },
    reached: { x: 0, y: 0, z: 0 },
    status: "reached",
    stop: (): number | undefined => undefined,
  };
  const fist = (
    rides: readonly string[] = ["ride"],
    recorded: boolean = true,
  ): IAutoMovieMotionHumanAuthoring.IWeapon => ({
    rides,
    capsules: (
      course: IAutoMovieMotionHumanPrimitive.Reader,
    ): readonly IAutoMovieMotionWeaponPath[] => [
      {
        id: "fist",
        limb: "rightArm",
        radius: 0.05,
        from: 0,
        to: 2,
        path: (seconds: number): IAutoMovieVector3 => ({
          x: course(seconds).joints.neck?.[0] ?? 0,
          y: 0,
          z: 0,
        }),
      },
    ],
    stop: (events: readonly IAutoMovieMotionWeaponContact[]): void => {
      received.push([...events]);
    },
    ...(recorded
      ? { record: (): IAutoMovieMotionHumanStrikingRecord.IRecord => record }
      : {}),
  });
  const act = (
    ...weapons: IAutoMovieMotionHumanAuthoring.IWeapon[]
  ): IAutoMovieMotionHumanActionPlan =>
    AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base,
      parts: [
        { ...empty(), primitives: [primitive()], modifiers: [ride] },
        { ...empty(), weapons },
      ],
    });

  const plan: IAutoMovieMotionHumanActionPlan = act(fist());
  TestValidator.predicate(
    "the posture is ridden, the capsule reads the free course",
    plan.posture(1).joints.neck?.[0] === 99 &&
      plan.weapons?.length === 1 &&
      plan.weapons[0]!.id === "fist" &&
      plan.weapons[0]!.path(1).x === 20,
  );

  const before: number = prepared;
  plan.stop!([
    { weapon: "fist", against: "b", seconds: 1 },
    { weapon: "kick", against: "b", seconds: 1.2 },
  ]);
  TestValidator.predicate(
    "a stop reaches the weapon's own contacts and prepares the ride again",
    received.length === 1 &&
      received[0]!.length === 1 &&
      received[0]![0]!.weapon === "fist" &&
      prepared === before + 1,
  );
  TestValidator.predicate("the plan's record is the weapon's", plan.record?.() === record);

  const refusal = (
    run: () => unknown,
  ): IAutoMovieMotionHumanRefusal | null => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
      throw error;
    }
    return null;
  };
  const stray = refusal(() => act(fist(["sway"])));
  const doubled = refusal(() => act(fist(), fist()));
  TestValidator.predicate(
    "a ride the act lacks, and two records, are refused",
    stray?.kind === "parameter" &&
      stray.axis === "parts[1].weapons[0].rides" &&
      doubled?.kind === "affordance" &&
      doubled.axis === "weapons",
  );
}

/*
 * A part that contributes nothing.
 */
function empty(): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: [],
    modifiers: [],
    events: [],
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
  };
}

/*
 * The head primitive: the neck's first angle at 20 degrees over the action.
 */
function primitive(): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["head"],
    from: 0,
    to: 2,
    write: (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => ({
      ...posture,
      joints: { ...posture.joints, neck: [20, 0, 0] },
    }),
  };
}
