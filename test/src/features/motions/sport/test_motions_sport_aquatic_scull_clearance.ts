import { AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";
import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanArmTrajectoryTerms } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryTerms";
import { HumanColliderPlacement } from "../../../../../packages/motions/src/posture/internal/HumanColliderPlacement";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { AquaticScull } from "../../../../../packages/motions/src/sport/internal/AquaticScull";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A sculler's forearms and hands clear the trunk and each other through the
 * stroke's goals.
 *
 * Scenarios:
 *
 * 1. On both stations of the stock double scull, every frame of three strokes fits
 *    the goals the stroke writes on both handles. Neither forearm nor hand lies
 *    in the trunk, and the left hand, crossing over and ahead, never lies in
 *    the right, deeper than the skin the arms' course admits
 *    (`HumanArmTrajectoryTerms.DEPTH`): the arms drawn late in the drive keep
 *    the hands off the trunk, and the left hand passing above the right keeps
 *    the crossing hands apart.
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
    for (let t: number = 0; t <= stroke.plan.duration; t += 1 / 30) {
      const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        poseBones(body, resolveHumanPosture(body, stroke.plan.posture(t)));
      const parts: HumanColliderPlacement.IPlaced[] = HumanColliderPlacement(
        body,
        bones,
      );
      for (const arm of parts)
        if (/LowerArm$|Hand$/.test(arm.bone))
          for (const part of parts)
            if (/^(hips|spine|chest|upperChest)$/.test(part.bone))
              trunk = Math.max(trunk, depth(arm, part));
      const left: HumanColliderPlacement.IPlaced = parts.find(
        (p: HumanColliderPlacement.IPlaced): boolean => p.bone === "leftHand",
      )!;
      const right: HumanColliderPlacement.IPlaced = parts.find(
        (p: HumanColliderPlacement.IPlaced): boolean => p.bone === "rightHand",
      )!;
      hands = Math.max(hands, depth(left, right));
    }
  }
  TestValidator.predicate(
    "the forearms and hands lie no deeper in the trunk or in each other than the arm's course admits",
    trunk <= HumanArmTrajectoryTerms.DEPTH &&
      hands <= HumanArmTrajectoryTerms.DEPTH,
  );
}

/** Both stations of the stock double scull, the bow a tenth of a stroke ahead. */
const STATIONS: readonly (readonly ["bow" | "stroke", number])[] = [
  ["bow", 0.1],
  ["stroke", 0],
];

/** How deep one placed segment lies in another, metres; negative when apart. */
function depth(
  a: HumanColliderPlacement.IPlaced,
  b: HumanColliderPlacement.IPlaced,
): number {
  return Math.max(
    ...a.shapes.flatMap((s: Shape): number[] =>
      b.shapes.map(
        (q: Shape): number =>
          -AutoMovieEnginePhysics.physicalShapePairDistance(
            a.pose,
            s,
            b.pose,
            q,
          ),
      ),
    ),
  );
}

/** A placed collider's shape. */
type Shape = HumanColliderPlacement.IPlaced["shapes"][number];
