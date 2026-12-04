import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanCollidersCast } from "../../posture/internal/prepareHumanCollidersCast";
import { prepareReferencePlacedBody } from "./prepareReferencePlacedBody";
import { prepareReferenceOnlyBodyBones } from "./prepareReferenceOnlyBodyBones";

/** Cast against the selected placed body at an action-local second. */
export function prepareReferenceBodyCast(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    entity?: string;
    before?: (t: number) => IAutoMovieMotionHumanPosture;
    delay?: number;
    reach: number;
    links?: readonly AutoMovieHumanoidBone[];
  },
): (
  t: number,
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
) => IAutoMovieMotionHumanColliders.IHit | undefined {
  const { body, bones } = prepareReferencePlacedBody(context, props);
  const tested: (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBones =
    props.links === undefined
      ? (bones: IAutoMovieResolvedBones): IAutoMovieResolvedBones => bones
      : prepareReferenceOnlyBodyBones(
          props.links.map(
            (link: AutoMovieHumanoidBone): number =>
              AutoMovieEngineBoneIndex[link],
          ),
        );
  const cast: ReturnType<typeof prepareHumanCollidersCast> =
    prepareHumanCollidersCast(body);
  return (
    t: number,
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IAutoMovieMotionHumanColliders.IHit | undefined =>
    cast(tested(bones(t)))(from, direction, props.reach);
}
