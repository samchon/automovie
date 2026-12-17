import { AutoMovieCoreBoneIndex, AutoMovieCorePhysics } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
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
  type Rest = ReturnType<typeof prepareTouchRest>;
  type Lies = ReturnType<Rest["at"]>;
  type Query = ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance>;
  interface IPrepared {
    distances: Query[] | undefined;
    boneProbes: readonly IAutoMovieVector3[] | undefined;
  }
  const regions: readonly AutoMovieHumanoidRegion[] = typeof region === "string"
    ? [region]
    : region;
  const readers: Rest[] = regions.map((site: AutoMovieHumanoidRegion): Rest =>
    prepareTouchRest(partner, site, hand),
  );
  // The audit and placement use profile order, including repeated bones.
  // Bind probes before a partial pose can omit a placed segment. Shape
  // corners are read separately because clearance can grow the shapes.
  const parts: readonly IAutoMovieMotionHumanAuditTangleModel.IPart[] =
    partner.tangle.parts.filter(
      (part: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
        segments.includes(part.bone),
    );
  let next: number = 0;
  function prepare(
    segment: IAutoMovieMotionHumanColliders.ISegment,
  ): IPrepared {
    const index: number = AutoMovieCoreBoneIndex[segment.bone as AutoMovieHumanoidBone];
    const part: IAutoMovieMotionHumanAuditTangleModel.IPart | undefined =
      partner.rest[index] === undefined ? undefined : parts[next++];
    const distances: Query[] | undefined = readers.some(
      ({ neighbors }: Rest): boolean => neighbors[index] === true,
    )
      ? segment.shapes.map(
          (
            shape: IAutoMovieMotionHumanColliders.ISegment["shapes"][number],
          ): Query =>
            AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape),
        )
      : undefined;
    return {
      distances,
      boneProbes: part === undefined || part.surface === part.probes.length
        ? undefined
        : part.probes.slice(part.surface),
    };
  }
  const place: ReturnType<typeof prepareHumanCollidersPlaced<IPrepared>> =
    prepareHumanCollidersPlaced(partner, segments, prepare);
  type Classify = ReturnType<ReturnType<typeof prepareTouchPartnerRest>>;
  return (bones: IAutoMovieResolvedBones): Classify => {
    const placed: ReturnType<typeof place> = place(bones);
    const lies: Lies[] = readers.map((read: Rest): Lies => read.at(bones));
    return (profile?: IHumanArmObstacle[]): ReturnType<Classify> => {
      const clear: IHumanArmObstacle[] = [];
      const rests: IHumanArmObstacle[] = [];
      for (const { prepared, bone, pose, shapes } of placed) {
        const obstacle: IHumanArmObstacle = { bone, pose, shapes };
        if (prepared.boneProbes !== undefined)
          obstacle.boneProbes = prepared.boneProbes;
        profile?.push(obstacle);
        let group: IHumanArmObstacle[] = clear;
        for (const read of lies)
          if (read(obstacle, prepared.distances)) {
            group = rests;
            break;
          }
        group.push(obstacle);
      }
      return { clear, rests };
    };
  };
}
