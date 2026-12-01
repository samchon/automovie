import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionWeaponPath,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanWeapon } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/** The launch phase and the delivery to the planned contact, seconds. */
const LAUNCH: number = 0.3;
const DELIVERY: number = 0.4;

/**
 * The settling tail a weapon stays live past its contact, seconds: the
 * defaults entry `weapon.tail`.
 */
const TAIL: number = 0.1;

/**
 * The weapon owner offers a limb to the performance as a chain of capsules at
 * the body's girths, live over the window it names plus the settling tail, read
 * on the act's free trajectory and ridden by a modifier only after a stop; and it
 * re-times a feint's delivery.
 *
 * On a still standing base, a strike's phases are `launch` (0.3 s) and `impact`
 * (0.4 s).
 *
 * Scenarios:
 *
 * 1. A right arm offered from `launch` to `impact` gives three capsules,
 *    `rightArm.upperArm`, `rightArm.forearm` and `rightArm.fist`, live from the
 *    start until 0.3 + 0.1 s, and the part reports the `weapon.tail` it read.
 * 2. The upper arm tapers from the arm's girth to the forearm's; the forearm and
 *    the fist keep the forearm's.
 * 3. Its axes are the arm's segments: the upper arm's capsule is as long as the
 *    upper arm, the forearm's as long as the forearm.
 * 4. A left leg gives `thigh`, `shin` and `foot` at the leg's girths: the thigh
 *    tapers from the thigh's radius to the shank's.
 * 5. The ride is a `contact`-stage modifier named `weapon.rightArm`, the weapon's
 *    only ride. A stop that met nothing leaves the posture and the capsules as
 *    they were.
 * 6. A window closing at or before its opening is refused on `to`, with the
 *    seconds after the opening as feasible.
 * 7. A feint showing 0.4 of a 0.5 s delivery names `shown` at 0.2 s and ends at
 *    0.4 s. A share of 0 or 1 is refused on `share`, with (0, 1) as feasible.
 * 8. The same offer gives the same capsule ends twice.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the capsule ids, the window, the girths, the segment lengths, the ride, the refusals, the feint's instants and the repeat.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts from the owner's parts and reads the plan's weapons, posture and stop, and builds a feint's phases.
 * @evidence contracts/development/testing.md#independent-expectations The radii and segment lengths are the body's own measures; the window and the feint's instants are sums of the phase lengths and the share computed by hand.
 */
export async function test_motions_authoring_weapon(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const m = body.measure;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "launch", length: LAUNCH, fixed: true },
        { name: "impact", length: DELIVERY, fixed: true },
      ],
    });
  const base: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({
    duration: phases.duration,
  });
  function offer(
    limb: AutoMovieHumanLimb,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanWeapon.offer(context, {
      phases,
      weapon: { type: "limb", limb },
      from: "launch",
      to: "impact",
    });
  }
  function act(
    part: IAutoMovieMotionHumanAuthoring.IPart,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base,
      parts: [part],
    });
  }
  function ends(
    weapons: readonly IAutoMovieMotionWeaponPath[],
  ): IAutoMovieVector3[] {
    return [...weapons[0]!.chain!.ends(context.start + LAUNCH / 2)];
  }

  // 1. The arm's capsules and their window.
  const offered: IAutoMovieMotionHumanAuthoring.IPart = offer("rightArm");
  TestValidator.predicate(
    "the part reports the settling tail it read",
    offered.defaults.length === 1 &&
      offered.defaults[0]!.key === "weapon.tail" &&
      offered.defaults[0]!.value === TAIL,
  );
  const arm: IAutoMovieMotionHumanActionPlan = act(offered);
  const weapons: readonly IAutoMovieMotionWeaponPath[] = arm.weapons ?? [];
  TestValidator.equals(
    "an arm's capsule ids",
    weapons.map((w: IAutoMovieMotionWeaponPath): string => w.id),
    ["rightArm.upperArm", "rightArm.forearm", "rightArm.fist"],
  );
  TestValidator.predicate(
    "the weapon is live from the launch until the contact plus the tail",
    weapons.every(
      (w: IAutoMovieMotionWeaponPath): boolean =>
        // The owner forms the same sums in the same order.
        w.from === context.start + 0 &&
        w.to === context.start + LAUNCH + TAIL,
    ),
  );

  // 2. The arm's girths.
  TestValidator.predicate(
    "the upper arm tapers to the forearm's girth, which the fist keeps",
    weapons[0]!.radius === m.upperArmRadius &&
      weapons[0]!.tailRadius === m.forearmRadius &&
      weapons[1]!.radius === m.forearmRadius &&
      weapons[1]!.tailRadius === undefined &&
      weapons[2]!.radius === m.forearmRadius,
  );

  // 3. The axes are the arm's segments.
  const armEnds: IAutoMovieVector3[] = ends(weapons);
  TestValidator.predicate(
    "the capsules' axes are the upper arm and the forearm",
    armEnds.length === 4 &&
      nclose(
        AutoMovieEngineVector3.distance(armEnds[0]!, armEnds[1]!),
        m.upperArm,
        1e-3,
      ) &&
      nclose(
        AutoMovieEngineVector3.distance(armEnds[1]!, armEnds[2]!),
        m.forearm,
        1e-3,
      ),
  );

  // 4. A leg.
  const leg: readonly IAutoMovieMotionWeaponPath[] =
    act(offer("leftLeg")).weapons ?? [];
  TestValidator.predicate(
    "a leg's capsules at the leg's girths",
    leg.map((w: IAutoMovieMotionWeaponPath): string => w.id).join() ===
      "leftLeg.thigh,leftLeg.shin,leftLeg.foot" &&
      leg[0]!.radius === m.thighRadius &&
      leg[0]!.tailRadius === m.shankRadius,
  );

  // 5. The ride.
  const part: IAutoMovieMotionHumanAuthoring.IPart = offer("rightArm");
  TestValidator.predicate(
    "the ride is the weapon's contact-stage modifier",
    part.modifiers.length === 1 &&
      part.modifiers[0]!.name === "weapon.rightArm" &&
      part.modifiers[0]!.stage === "contact" &&
      part.weapons?.length === 1 &&
      part.weapons[0]!.rides.join() === "weapon.rightArm",
  );
  const ridden: IAutoMovieMotionHumanActionPlan = act(part);
  const posed: string = JSON.stringify(ridden.posture(LAUNCH));
  const freeEnds: IAutoMovieVector3[] = ends(ridden.weapons ?? []);
  ridden.stop!([]);
  TestValidator.predicate(
    "a stop that met nothing changes nothing",
    JSON.stringify(ridden.posture(LAUNCH)) === posed &&
      JSON.stringify(ends(ridden.weapons ?? [])) === JSON.stringify(freeEnds),
  );

  // 6. A window out of order.
  const late: IAutoMovieMotionHumanRefusal | null = refusal(() =>
    AutoMovieMotionHumanWeapon.offer(context, {
      phases,
      weapon: { type: "limb", limb: "rightArm" },
      from: "impact",
      to: "launch",
    }),
  );
  TestValidator.predicate(
    "a window closing before it opens is refused on to",
    late !== null &&
      late.kind === "parameter" &&
      late.axis === "to" &&
      JSON.stringify(late.feasible) ===
        JSON.stringify({
          kind: "range",
          minimum: LAUNCH,
          maximum: null,
          unit: "s",
          open: "minimum",
        }) &&
      late.fix.length > 0 &&
      !late.fix.includes(". "),
  );

  // 7. A feint.
  const feint = AutoMovieMotionHumanWeapon.feint(context, {
    delivery: 0.5,
    share: 0.4,
  });
  TestValidator.predicate(
    "a feint shows its share and returns in the same time",
    feint.at("delivery") === 0 &&
      nclose(feint.at("shown"), 0.2, 1e-12) &&
      nclose(feint.at("end"), 0.4, 1e-12) &&
      nclose(feint.duration, 0.4, 1e-12),
  );
  for (const share of [0, 1]) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(() =>
      AutoMovieMotionHumanWeapon.feint(context, { delivery: 0.5, share }),
    );
    TestValidator.predicate(
      `a feint showing a share of ${share} is refused on share`,
      found !== null &&
        found.kind === "parameter" &&
        found.axis === "share" &&
        JSON.stringify(found.feasible) ===
          JSON.stringify({
            kind: "range",
            minimum: 0,
            maximum: 1,
            unit: "",
            open: "both",
          }),
    );
  }

  // 8. Determinism.
  TestValidator.predicate(
    "the same offer gives the same capsule ends",
    JSON.stringify(ends(act(offer("rightArm")).weapons ?? [])) ===
      JSON.stringify(armEnds),
  );
}

/*
 * The refusal a call throws, or null when it returns.
 */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}
