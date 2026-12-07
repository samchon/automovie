import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanFrameAt } from "./HumanFrameAt";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import type { IEntityStage } from "./IEntityStage";
import { humanFrameHeading } from "./humanFrameHeading";
import { humanFrameTurn } from "./humanFrameTurn";
import { isHumanWorldFrameTree as isWorldTree } from "./isHumanWorldFrameTree";
import { prepareFrameTargetTransform } from "./prepareFrameTargetTransform";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/** Interpolate two live origins and keep the axis choice on the same sample. */
export function prepareBetweenFrameTarget(
  subject: string,
  target: Extract<IAutoMovieMotionFrameTarget, { type: "between" }>,
  share: number,
  a: IEntityStage,
  b: IEntityStage,
): IEntityStage {
  const axes: NonNullable<typeof target.axes> = target.axes ?? "a";
  const world: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const fixed: boolean =
    axes !== "root" && isWorldTree(target.a) && isWorldTree(target.b);
  return (binding: IEntityBinding): IEntityReader => {
    const first: HumanFrameAt = prepareFrameTargetTransform(
      binding.scope,
      a(binding),
    );
    const second: HumanFrameAt = prepareFrameTargetTransform(
      binding.scope,
      b(binding),
    );
    const heading = axes === "root"
      ? binding.scope.reader(subject).root
      : undefined;
    return readWorldFrameTarget((film, input) => {
      const from: IAutoMovieRigidTransform = first(film, input);
      const to: IAutoMovieRigidTransform = second(film, input);
      return {
        position: AutoMovieEngineVector3.addScaled(
          from.position,
          AutoMovieEngineVector3.subtract(to.position, from.position),
          share,
        ),
        rotation: heading !== undefined
          ? humanFrameTurn(humanFrameHeading(heading(film, input).rotation))
          : axes === "a"
            ? from.rotation
            : axes === "b"
              ? to.rotation
              : world,
      };
    }, fixed);
  };
}
