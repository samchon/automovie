import { AutoMovieCoreBoneIndex, AutoMovieCorePhysics } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanArmObstacle } from "../arm-trajectory/kinematics/IHumanArmObstacle";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { prepareTouchRest } from "./prepareTouchRest";

/**
 * Place the partner's audited segments and partition them for a resting hand.
 * Classify after the caller admits the hand's contact. When requested, append
 * each obstacle in profile order before partitioning it for the hand.
 */
export function prepareTouchPartnerRest(
  partner: IAutoMovieMotionHumanBody,
  segments: readonly AutoMovieHumanoidBone[],
  region: AutoMovieHumanoidRegion | readonly AutoMovieHumanoidRegion[],
  hand: number,
): (bones: IAutoMovieResolvedBones) => (profile?: IHumanArmObstacle[]) => {
  clear: IHumanArmObstacle[];
  rests: IHumanArmObstacle[];
} {
  const regions = typeof region === "string" ? [region] : region;
  const readers = regions.map((region) =>
    prepareTouchRest(partner, region, hand),
  );
  // The audit and placement use profile order, including repeated bones.
  // Bind probes before a partial pose can omit a placed segment. Shape
  // corners are read separately because clearance can grow the shapes.
  const parts: readonly IAutoMovieMotionHumanAuditTangleModel.IPart[] =
    partner.tangle.parts.filter((part) => segments.includes(part.bone));
  let next: number = 0;
  const place = prepareHumanCollidersPlaced(partner, segments, (segment) => {
    const index = AutoMovieCoreBoneIndex[segment.bone as AutoMovieHumanoidBone];
    const part: IAutoMovieMotionHumanAuditTangleModel.IPart | undefined =
      partner.rest[index] === undefined ? undefined : parts[next++];
    const distances = readers.some(({ neighbors }) => neighbors[index])
      ? segment.shapes.map((shape) =>
          AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape),
        )
      : undefined;
    return {
      distances,
      boneProbes: part === undefined || part.surface === part.probes.length
        ? undefined
        : part.probes.slice(part.surface),
    };
  });
  return (bones) => {
    const placed = place(bones);
    const lies = readers.map((read) => read.at(bones));
    return (profile?: IHumanArmObstacle[]) => {
      const clear: IHumanArmObstacle[] = [];
      const rests: IHumanArmObstacle[] = [];
      for (const { prepared, ...segment } of placed) {
        const obstacle: IHumanArmObstacle = segment;
        if (prepared.boneProbes !== undefined)
          obstacle.boneProbes = prepared.boneProbes;
        profile?.push(obstacle);
        (lies.some((read) => read(obstacle, prepared.distances)) ? rests : clear).push(obstacle);
      }
      return { clear, rests };
    };
  };
}
