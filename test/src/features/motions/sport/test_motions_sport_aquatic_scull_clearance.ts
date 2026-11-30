import { AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditTangle } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditTangle";
import { HumanArmTrajectoryTerms } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryTerms";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { AquaticScull } from "../../../../../packages/motions/src/sport/internal/AquaticScull";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A sculler's forearms and hands clear the trunk and each other through the
 * stroke's goals.
 *
 * Scenarios:
 *
 * 1. On both stations of the stock double scull, the three strokes write the same
 *    goals one stroke period apart, and every frame of one period fits the
 *    goals the stroke writes on both handles. Neither forearm nor hand lies in
 *    the trunk, and the left hand, crossing over and ahead, never lies in the
 *    right, deeper than the arms' course admits: the tangle audit's reading of
 *    those segments (`AutoMovieMotionHumanAuditTangle.arm`), each probe allowed
 *    the course's skin (`HumanArmTrajectoryTerms.DEPTH`) past its reference
 *    depth, as the course and the elbow search read it. The arms drawn late in
 *    the drive keep the hands off the trunk, and the left hand passing above
 *    the right keeps the crossing hands apart.
 *
 * Each frame is fitted afresh, not on the swivel the laid course continues, so
 * this reads the stroke's handle path and the arms it asks; the laid course and
 * its swept clearance are the closeout's
 * (`test_motions_sport_aquatic_closeout`).
 */
export async function test_motions_sport_aquatic_scull_clearance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model: ReturnType<typeof AutoMovieArchetypeDoubleScull.create> =
    AutoMovieArchetypeDoubleScull.create({ id: "scull" });
  const scull: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "scull",
    model,
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
  );
  let trunk: number = -Infinity;
  let hands: number = -Infinity;
  let repeats: boolean = true;
  for (const [station, phase] of STATIONS) {
    const seat: IAutoMovieVector3 = model.affordances.find(
      (site: IAutoMovieAffordance): boolean => site.id === `${station}Seat`,
    )!.frame.translation;
    const stroke: AquaticScull.IGoals = AquaticScull.goals(
      motionActionContext(
        body,
        { kind: "doubleScull", station, support: "scull", water: 0, phase },
        { at: seat, props: [scull], subject: station },
      ) as Parameters<typeof AquaticScull.goals>[0],
      station,
    );
    // The strokes repeat: every goal a stroke writes is written again one
    // period later, so one period's frames read every pose of the three.
    const period: number = stroke.plan.duration / 3;
    for (let t: number = 0; t < period; t += period / 12)
      for (const later of [t + period, t + 2 * period])
        repeats &&= sameGoals(
          stroke.plan.posture(t),
          stroke.plan.posture(later),
        );
    for (let t: number = 0; t < period; t += 1 / 30) {
      const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        poseBones(body, resolveHumanPosture(body, stroke.plan.posture(t)));
      const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
        HumanColliders.placed(body, bones);
      for (const side of ["left", "right"] as const)
        trunk = Math.max(
          trunk,
          AutoMovieMotionHumanAuditTangle.arm(
            body,
            bones,
            side,
            placed,
            [],
            undefined,
            among(side, TRUNK),
          ),
        );
      // A pair is read both ways, so the left hand against the right reads
      // the right in the left too.
      hands = Math.max(
        hands,
        AutoMovieMotionHumanAuditTangle.arm(
          body,
          bones,
          "left",
          placed,
          [],
          undefined,
          among("left", new Set<AutoMovieHumanoidBone>(["rightHand"])),
        ),
      );
    }
  }
  TestValidator.predicate(
    "the three strokes write the same goals one period apart",
    repeats,
  );
  TestValidator.predicate(
    "the forearms and hands lie no deeper in the trunk or in each other than the arm's course admits",
    trunk === 0 && hands === 0,
  );
}

/** Both stations of the stock double scull, the bow a tenth of a stroke ahead. */
const STATIONS: readonly (readonly ["bow" | "stroke", number])[] = [
  ["bow", 0.1],
  ["stroke", 0],
];

/** The trunk's segments the forearms and hands are read against. */
const TRUNK: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "hips",
  "spine",
  "chest",
  "upperChest",
]);

/**
 * Whether two stroke postures write the same root and limb goals: the shell
 * stands still here, so a repeated stroke writes them at the same places.
 */
function sameGoals(
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
): boolean {
  return (
    vclose(a.root, b.root, 1e-9) &&
    (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const).every(
      (limb): boolean => {
        const p: IAutoMovieHumanLimbGoal | undefined = a.limbs[limb];
        const q: IAutoMovieHumanLimbGoal | undefined = b.limbs[limb];
        return (
          p !== undefined &&
          q !== undefined &&
          vclose(p.point, q.point, 1e-9) &&
          (p.rotation === undefined
            ? q.rotation === undefined
            : q.rotation !== undefined && qclose(p.rotation, q.rotation, 1e-9))
        );
      },
    )
  );
}

/**
 * One arm's forearm and hand read against given segments, each probe allowed
 * the skin the arm's course admits past its reference depth.
 */
function among(
  side: "left" | "right",
  obstacles: ReadonlySet<AutoMovieHumanoidBone>,
): IAutoMovieMotionHumanAuditTangle.IAmong {
  return {
    segments: new Set<AutoMovieHumanoidBone>([
      `${side}LowerArm`,
      `${side}Hand`,
    ]),
    obstacles,
    allowance: HumanArmTrajectoryTerms.DEPTH,
  };
}
