import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IPickUpLoadHit } from "./IPickUpLoadHit";

/** A seated carry must also clear the legs with the load, beyond the hand. */
export function preparePickUpLoad(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  subject: string,
  closed: number,
) {
  const reader = context.prop(subject);
  const prop = reader.prop;
  if (!prop.shapes?.length || prop.motion || prop.fixed || prop.mounted ||
      prop.hasArticulations || prop.held || prop.worn || prop.soft ||
      reader.holderAt?.(context.offset) || reader.mountAt?.(context.offset) ||
      reader.launchAt?.(context.offset)) return undefined;
  const shapes: readonly IAutoMoviePhysicalShape[] = prop.shapes;
  const frame = reader.frame(context.offset);
  const hand: number = side === "left"
    ? AutoMovieCoreBoneIndex.leftHand
    : AutoMovieCoreBoneIndex.rightHand;
  const pairs = new Map(context.body.colliders.segments
    .filter(({ bone }) => /^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/.test(bone))
    .map((part) => [part.shapes, part.shapes.flatMap((shape) =>
      shapes.map((solid) => ({
        name: solid.id,
        distance: AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, solid),
      })),
    )] as const));
  const limit = -AutoMovieCoreFilmTolerance.RIGID;
  const near = limit + AutoMovieCoreFilmTolerance.REFINEMENT;
  function bind(wrist: IAutoMovieResolvedBone) {
    const held = AutoMovieCoreRigidTransform.prepareRelative(
      AutoMovieCoreRigidTransform.bone(wrist),
    )(frame);
    return () => {
      const result: { hit?: IPickUpLoadHit; nearby: typeof nearby } = {
        nearby,
      };
      function nearby(
        time: number,
        bones: IAutoMovieResolvedBones,
        placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
      ): boolean {
        if (time < closed || result.hit !== undefined) return false;
        const load = AutoMovieCoreRigidTransform.prepareCompose(
          AutoMovieCoreRigidTransform.bone(bones[hand]!),
        )(held);
        let refine: boolean = false;
        for (const { bone, pose, shapes } of placed) {
          const checks = pairs.get(shapes);
          if (checks === undefined) continue;
          for (const pair of checks) {
            const gap = pair.distance(pose, load, near);
            if (gap < limit) {
              result.hit = { time, bones, bone, name: pair.name, gap };
              return false;
            }
            if (gap < near) refine = true;
          }
        }
        return refine;
      }
      return result;
    };
  }
  return { bind, frame, shapes };
}
