import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { opposite as humanArmMirrorOpposite } from "../arm-trajectory/human-arm-mirror/opposite";
import { HUMAN_BODY_FIT_TOLERANCE } from "../body-fit/HUMAN_BODY_FIT_TOLERANCE";
import type { IHumanBodyFitMeritMerit } from "../body-fit/IHumanBodyFitMeritMerit";
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { HUMAN_FIT_VARIABLES_BODY } from "../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import { prepareHumanFitVariablesVector } from "../body-fit/variables/prepareHumanFitVariablesVector";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import type { Angles } from "./Angles";
import type { Candidate } from "./Candidate";
import type { IPlacedContact } from "./IPlacedContact";
import { sameAxes } from "./sameAxes";

/**
 * Solve one side of a bilaterally specified hands-on-surface, feet-on-floor
 * stance and reflect the clinical joint configuration across its sagittal
 * plane. Both actual sides must pass the original full-body evaluation.
 */
export function preparePairedFloorSupport(
  body: IAutoMovieMotionHumanBody,
): (
  preferred: IAutoMovieMotionHumanPosture,
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  bearing: readonly RegExp[],
  merit: IHumanBodyFitMeritMerit,
) => Candidate {
  const vector: ReturnType<typeof prepareHumanFitVariablesVector> =
    prepareHumanFitVariablesVector(HUMAN_FIT_VARIABLES_BODY);
  const halfFits: Map<number, ReturnType<typeof prepareHumanBodyFitFit>> = new Map();
  function halfFitFor(
    forward: IAutoMovieVector3,
  ): ReturnType<typeof prepareHumanBodyFitFit> {
    const mask: number = (forward.x !== 0 ? 1 : 0) | (forward.z !== 0 ? 2 : 0);
    let fit: ReturnType<typeof prepareHumanBodyFitFit> | undefined = halfFits.get(
      mask,
    );
    if (fit === undefined) {
      fit = prepareHumanBodyFitFit({
        body,
        variables: HUMAN_FIT_VARIABLES_BODY.filter(
          (v: IAutoMovieMotionHumanJacobian.IVariable): boolean => {
            if (v.kind === "heading") return v.axis === "pitch";
            if (v.kind === "place")
              return v.axis === "y" || (v.axis === "x" && (mask & 1) !== 0) || (v.axis === "z" && (mask & 2) !== 0);
            return (
              v.bone.startsWith("left") ||
              (!v.bone.startsWith("right") && v.axis === 0)
            );
          },
        ),
      });
      halfFits.set(mask, fit);
    }
    return fit;
  }
  return (preferred, from, contacts, targets, bearing, merit) => {
    const placed: readonly IPlacedContact[] = contacts.map(
      (
        contact: IAutoMovieMotionHumanSupport.IContact,
        i: number,
      ): IPlacedContact => ({
        contact,
        target: targets[i]!,
      }),
    );
    const feet: readonly IPlacedContact[] = placed.filter(
      ({ contact }: IPlacedContact): boolean => contact.part.endsWith("Foot"),
    );
    const hands: readonly IPlacedContact[] = placed.filter(
      ({ contact }: IPlacedContact): boolean => contact.part.endsWith("Hand"),
    );
    const handsOn: boolean = hands.every(
      ({ contact }: IPlacedContact): boolean => contact.target === "on",
    );
    const handsFloor: boolean =
      hands.every(
        ({ contact }: IPlacedContact): boolean => contact.target === undefined,
      ) &&
      (preferred.joints.leftLowerLeg?.[0] ?? 0) < 35 &&
      (preferred.joints.rightLowerLeg?.[0] ?? 0) < 35;
    if (
      feet.length !== 2 ||
      hands.length !== 2 ||
      contacts.length !== feet.length + hands.length ||
      feet[0]!.contact.part === feet[1]!.contact.part ||
      hands[0]!.contact.part === hands[1]!.contact.part ||
      feet.some(
        ({ contact }: IPlacedContact): boolean => contact.target !== undefined,
      ) ||
      (!handsOn && !handsFloor) ||
      preferred.roll !== 0 ||
      hands[0]!.contact.kind !== hands[1]!.contact.kind ||
      feet[0]!.contact.kind !== feet[1]!.contact.kind
    )
      return undefined;
    // Require symmetric left/right preferred joints when solving floor stances.
    if (handsFloor) {
      for (const bone of Object.keys(
        preferred.joints,
      ) as AutoMovieHumanoidBone[]) {
        if (!bone.startsWith("left")) continue;
        const lAngles: Angles | undefined = preferred.joints[bone];
        const rAngles: Angles | undefined = preferred.joints[humanArmMirrorOpposite(
          bone,
        )];
        if (
          lAngles === undefined ||
          rAngles === undefined ||
          lAngles[0] !== rAngles[0] ||
          lAngles[1] !== rAngles[1] ||
          lAngles[2] !== rAngles[2]
        )
          return undefined;
      }
    }
    const forward: IAutoMovieVector3 = humanFrameForward(preferred.yaw);
    const across: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    const mid: IAutoMovieVector3 =
      handsFloor && (hands[0]!.target.axes?.length ?? 3) === 0
        ? preferred.root
        : AutoMovieCoreVector3.prepareLerp(
            hands[0]!.target.goal,
            hands[1]!.target.goal,
          )(0.5);
    const left: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = targets.filter(
      (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
        t.bone.startsWith("left"),
    );
    const right: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = targets.filter(
      (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
        t.bone.startsWith("right"),
    );
    if (
      left.length !== right.length ||
      left.length + right.length !== targets.length
    )
      return undefined;
    // The right targets of each bone, in their order.
    const mirrors: IAutoMovieMotionHumanBodyFitTypes.ITarget[][] = [];
    for (const r of right) {
      const index: number = AutoMovieCoreBoneIndex[r.bone];
      mirrors[index] = [...(mirrors[index] ?? []), r];
    }
    for (const l of left) {
      const r: IAutoMovieMotionHumanBodyFitTypes.ITarget | undefined = mirrors[
        AutoMovieCoreBoneIndex[humanArmMirrorOpposite(l.bone)]
      ]?.find((t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
        sameAxes(t.axes, l.axes),
      );
      if (
        r === undefined ||
        l.on !== undefined ||
        r.on !== undefined ||
        l.bound !== undefined ||
        r.bound !== undefined ||
        l.normal?.world.y !== r.normal?.world.y ||
        (l.normal !== undefined &&
          (l.normal.world.x !== 0 || l.normal.world.z !== 0)) ||
        (r.normal !== undefined &&
          (r.normal.world.x !== 0 || r.normal.world.z !== 0))
      )
        return undefined;
      const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        l.goal,
        mid,
      );
      const mirrored: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        l.goal,
        across,
        -2 * AutoMovieCoreVector3.dot(offset, across),
      );
      if (
        AutoMovieCoreVector3.distance(mirrored, r.goal) >
        HUMAN_BODY_FIT_TOLERANCE
      )
        return undefined;
    }
    const half: IAutoMovieMotionHumanPosture = halfFitFor(forward)({
      posture: preferred,
      start: handsFloor ? preferred : from,
      targets: left,
      bearing: bearing.filter(
        (r: RegExp): boolean =>
          r.test("leftFoot") ||
          r.test("leftToes") ||
          (handsFloor && r.test("leftHand")),
      ),
    }).posture;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of Object.keys(half.joints) as AutoMovieHumanoidBone[]) {
      const angles: Angles = half.joints[bone]!;
      if (bone.startsWith("left")) {
        joints[bone] = angles;
        joints[humanArmMirrorOpposite(bone)] = angles;
      } else if (!bone.startsWith("right")) joints[bone] = [angles[0], 0, 0];
    }
    const root: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      half.root,
      across,
      AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.subtract(mid, half.root),
        across,
      ),
    );
    const pose: IAutoMovieMotionHumanPosture = {
      ...half,
      root,
      roll: 0,
      joints,
      limbs: {},
    };
    return merit.holds(merit.evaluate(vector(pose)).misses) ? pose : undefined;
  };
}
