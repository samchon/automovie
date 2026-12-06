import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";

import { motionActionContext } from "../../features/internal/motionActionContext";
import { preparedMotion } from "../../features/internal/prepared/preparedMotion";

/**
 * A hand shape's joint angles as the public hand owner writes them
 * (`AutoMovieMotionHumanHand.shape`): the prepared motion read in the middle
 * of its window, where its influence is whole, over a standing body's entry
 * posture.
 *
 * @param body The body.
 * @param side The hand.
 * @param shape The working shape.
 * @returns The hand's finger and thumb angles, clinical degrees, by bone.
 */
export function motionHandShape(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
): IAutoMovieMotionHumanPosture["joints"] {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 1, hold: 1, release: 1 },
  );
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanHand.shape(context, {
      phases,
      side,
      shape,
      start: "start",
      end: "end",
    });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const written: IAutoMovieMotionHumanPosture = read(
    phases.end / 2,
    [],
    undefined,
    context.entry.posture,
  );
  return Object.fromEntries(
    Object.entries(written.joints).filter(
      ([bone]: [string, unknown]): boolean =>
        bone.startsWith(side) && /(Thumb|Index|Middle|Ring|Little)/.test(bone),
    ),
  ) as IAutoMovieMotionHumanPosture["joints"];
}
