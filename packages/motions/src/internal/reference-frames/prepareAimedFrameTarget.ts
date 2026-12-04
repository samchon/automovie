import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { frameHumanSurface } from "../../authoring/internal/frameHumanSurface";
import { isHumanWorldFrameTree as isWorldTree } from "./isHumanWorldFrameTree";
import {
  squareHumanFrameVector,
} from "../../authoring/internal/squareHumanFrameVector";
import type { IEntityStage } from "./IEntityStage";
import type { IEntityBinding } from "./IEntityBinding";
import type { HumanFrameAt } from "./HumanFrameAt";
import type { IEntityReader } from "./IEntityReader";
import { prepareFrameTargetTransform } from "./prepareFrameTargetTransform";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/** Orient a frame toward its target with the roll guide projected across the aim. */
export function prepareAimedFrameTarget(
  target: Extract<IAutoMovieMotionFrameTarget, { type: "aimed" }>,
  at: IEntityStage,
  toward: IEntityStage,
  roll: IEntityStage,
): IEntityStage {
  const fixed: boolean =
    isWorldTree(target.at) && isWorldTree(target.toward) && isWorldTree(target.roll);
  return (binding: IEntityBinding): IEntityReader => {
    const origin: HumanFrameAt = prepareFrameTargetTransform(binding.scope, at(binding));
    const aim: HumanFrameAt = prepareFrameTargetTransform(binding.scope, toward(binding));
    const guide: HumanFrameAt = prepareFrameTargetTransform(binding.scope, roll(binding));
    return readWorldFrameTarget((film, input) => {
      const point: IAutoMovieVector3 = origin(film, input).position;
      const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        aim(film, input).position,
        point,
      );
      if (AutoMovieEngineVector3.length(direction) === 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target.toward",
          value: target.toward,
          reason: "the aim origin and destination coincide",
          fix: "give the aim a destination apart from its origin",
        });
      const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(direction);
      const rotation: IAutoMovieQuaternion = guide(film, input).rotation;
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        { x: 0, y: 0, z: 1 },
      );
      const projected: IAutoMovieVector3 = squareHumanFrameVector(forward, y);
      if (AutoMovieEngineVector3.length(projected) < AIM_ROLL_SINE)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target.roll",
          value: target.roll,
          reason: "the roll guide's +Z is parallel to the aim within the film angle refinement",
          fix: "give a roll guide whose +Z crosses the aim",
        });
      return frameHumanSurface(
        point,
        y,
        AutoMovieEngineVector3.normalize(projected),
      );
    }, fixed);
  };
}

/** A roll guide must have a resolvable component across the aim. */
const AIM_ROLL_SINE: number = Math.sin(
  (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
);
