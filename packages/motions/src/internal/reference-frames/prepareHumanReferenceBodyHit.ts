import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { frameHumanSurface } from "../../authoring/internal/frameHumanSurface";
import * as humanFrameScope from "./humanFrameScope";
import { squareHumanFrameVector } from "../../authoring/internal/squareHumanFrameVector";

/** Prepare a displayed body ray hit while preserving the refusal order. */
export function prepareHumanReferenceBodyHit(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanFrame.IHit,
    "entity" | "distance" | "links" | "delay"
  >,
): (
  ray: Pick<
    IAutoMovieMotionHumanFrame.IHit,
    "from" | "direction" | "time"
  >,
) => IAutoMovieRigidTransform {
  const distance: number = props.distance ?? 1;
  const subject: string = props.entity ?? context.subject;
  // What its preparation refuses is refused at the ray's read, after the
  // ray's own refusals.
  const cast: ReturnType<typeof humanFrameScope.prepareCast> = ((): ReturnType<
    typeof humanFrameScope.prepareCast
  > => {
    try {
      return humanFrameScope.prepareCast(context, {
        ...props,
        reach: distance,
      });
    } catch (refusal: unknown) {
      return (): never => {
        throw refusal;
      };
    }
  })();
  return (
    ray: Pick<
      IAutoMovieMotionHumanFrame.IHit,
      "from" | "direction" | "time"
    >,
  ): IAutoMovieRigidTransform => {
    if (AutoMovieEngineVector3.length(ray.direction) === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "direction",
        value: ray.direction,
        reason: "a ray needs a direction to run in",
        fix: "give a non-zero direction",
      });
    if (!(distance > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "distance",
        value: distance,
        reason: "a ray runs some distance",
        fix: "give a positive length in metres",
      });
    const found = cast(ray.time, ray.from, ray.direction);
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "direction",
        value: ray.direction,
        reason: `the ray from the given point passes ${subject}'s body within ${distance} m`,
        fix: "aim the ray at the body from outside it, or lengthen it",
      });
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      found.normal,
    );
    // The ray's direction across the normal; where the ray meets the skin
    // head-on, the world's +Z across it, or its +X under a level surface.
    const across: IAutoMovieVector3 = [
      squareHumanFrameVector(ray.direction, y),
      squareHumanFrameVector({ x: 0, y: 0, z: 1 }, y),
      squareHumanFrameVector({ x: 1, y: 0, z: 0 }, y),
    ].find(
      (v: IAutoMovieVector3): boolean =>
        AutoMovieEngineVector3.length(v) > 1e-9,
    )!;
    return frameHumanSurface(
      found.point,
      y,
      AutoMovieEngineVector3.normalize(across),
    );
  };
}
