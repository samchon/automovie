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
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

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
  const demand: AutoMovieHumanoidBone[] = hand
    .map((part) => part.bone)
    .filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
  const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(
      other.body,
      demand,
    )(other.bones(context.offset, demand));
  const handProbes: (readonly IAutoMovieVector3[] | undefined)[] = [];
  for (const part of hand)
    handProbes[AutoMovieEngineBoneIndex[part.bone]] = part.probes;
  const neck: AutoMovieHumanoidBone[] = ["head", "neck"];
  const head: (readonly IAutoMovieVector3[] | undefined)[] = [];
  for (const part of context.body.tangle.parts)
    if (neck.includes(part.bone))
      head[AutoMovieEngineBoneIndex[part.bone]] = part.probes;
  const colliders: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(context.body, neck);
  const intoHand: ReturnType<typeof prepareMotionHumanAuditDepths>[] =
    placed.map((shape) => prepareMotionHumanAuditDepths(shape));
  // Each finger's probes, read from its bone once.
  const fingerProbes: readonly (readonly IAutoMovieVector3[])[] = placed.map(
    (finger: IAutoMovieMotionHumanColliders.IPlaced): readonly IAutoMovieVector3[] =>
      handProbes[AutoMovieEngineBoneIndex[finger.bone]]!,
  );
  return (posture: IAutoMovieMotionHumanPosture): number[] => {
    const depths: number[] = [];
    for (const skull of colliders(
      resolveHumanTrunk(context.body, posture, undefined, neck),
    )) {
      const inside: ReturnType<typeof prepareMotionHumanAuditDepths> =
        prepareMotionHumanAuditDepths(skull);
      for (let i: number = 0; i < placed.length; ++i) {
        const finger: IAutoMovieMotionHumanColliders.IPlaced = placed[i]!;
        depths.push(
          Math.max(
            0,
            ...inside(fingerProbes[i]!, finger),
          ),
        );
        depths.push(
          Math.max(
            0,
            ...intoHand[i]!(head[AutoMovieEngineBoneIndex[skull.bone]]!, skull),
          ),
        );
      }
    }
    return depths;
  };
}
