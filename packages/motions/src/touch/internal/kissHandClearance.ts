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
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";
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
    )(other.prepareBones(demand)(context.offset));
  const handProbes: (readonly IAutoMovieVector3[] | undefined)[] = [];
  for (const part of hand)
    handProbes[AutoMovieEngineBoneIndex[part.bone]] = part.probes;
  const neck: AutoMovieHumanoidBone[] = ["head", "neck"];
  const head: (readonly IAutoMovieVector3[] | undefined)[] = [];
  for (const part of context.body.tangle.parts)
    if (neck.includes(part.bone))
      head[AutoMovieEngineBoneIndex[part.bone]] = part.probes;
  const placeHead = prepareHumanCollidersPlaced(context.body, neck, (part) =>
    prepareMotionHumanAuditDepths(part.shapes),
  );
  const resolve = prepareResolveHumanTrunk(context.body, neck);
  const intoHand = placed.map((finger) =>
    prepareMotionHumanAuditDepths(finger.shapes)(finger),
  );
  // Each finger's probes, read from its bone once.
  const fingerProbes: readonly (readonly IAutoMovieVector3[])[] = placed.map(
    (finger: IAutoMovieMotionHumanColliders.IPlaced): readonly IAutoMovieVector3[] =>
      handProbes[AutoMovieEngineBoneIndex[finger.bone]]!,
  );
  return (posture: IAutoMovieMotionHumanPosture): number[] => {
    const depths: number[] = [];
    for (const skull of placeHead(resolve(posture))) {
      const inside = skull.prepared(skull);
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
