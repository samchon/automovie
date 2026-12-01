import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionHumanAuditDepths } from "../../audit/internal/prepareMotionHumanAuditDepths";
import { prepareHumanTrunkResolve } from "../../compose/internal/HumanTrunk";
import { prepareHumanCollidersPlaced } from "../../posture/internal/HumanColliderPlacement";

/*
 * Prepare the displayed hand and measure its penetration into the moving head
 * and neck in both directions.
 * Parameter context: The original held presentation and kisser's measured body.
 * Parameter side: The already presented hand.
 * Returns: Directed positive skin depths in metres for that actual hand and
 * each posed head and neck.
 */
export function kissHandClearance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => number[] {
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    context.params.partner,
  );
  const hand: IAutoMovieMotionHumanAuditTangleModel.IPart[] =
    other.body.tangle.parts.filter(
      (part: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
        part.bone.startsWith(side) &&
        /Hand|Thumb|Index|Middle|Ring|Little/.test(part.bone),
    );
  const demand: Set<AutoMovieHumanoidBone> = new Set(
    hand.map((part) => part.bone),
  );
  const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(
      other.body,
      demand,
    )(other.bones(context.start, demand));
  const handProbes: Map<AutoMovieHumanoidBone, readonly IAutoMovieVector3[]> =
    new Map(hand.map((part) => [part.bone, part.probes]));
  const neck: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>([
    "head",
    "neck",
  ]);
  const head: Map<AutoMovieHumanoidBone, readonly IAutoMovieVector3[]> =
    new Map(
      context.body.tangle.parts
        .filter((p) => neck.has(p.bone))
        .map((p) => [p.bone, p.probes]),
    );
  const resolve: ReturnType<typeof prepareHumanTrunkResolve> =
    prepareHumanTrunkResolve(context.body, neck);
  const colliders: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(context.body, neck);
  const intoHand: ReturnType<typeof prepareMotionHumanAuditDepths>[] =
    placed.map((shape) => prepareMotionHumanAuditDepths(shape));
  return (posture: IAutoMovieMotionHumanPosture): number[] => {
    const depths: number[] = [];
    for (const skull of colliders(resolve(posture))) {
      const inside: ReturnType<typeof prepareMotionHumanAuditDepths> =
        prepareMotionHumanAuditDepths(skull);
      for (let i: number = 0; i < placed.length; ++i) {
        const finger: IAutoMovieMotionHumanColliders.IPlaced = placed[i]!;
        depths.push(
          Math.max(0, ...inside(handProbes.get(finger.bone)!, finger)),
        );
        depths.push(Math.max(0, ...intoHand[i]!(head.get(skull.bone)!, skull)));
      }
    }
    return depths;
  };
}
