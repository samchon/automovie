import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";

import { motionActionContext } from "./motionActionContext";

/**
 * A hand shape's joint angles as the public hand owner writes them
 * (`AutoMovieMotionHumanHand.shape`): the shape's primitive read in the middle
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
  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanHand.shape(context, {
      phases,
      side,
      shape,
      from: "start",
      to: "end",
    });
  const written: IAutoMovieMotionHumanPosture = part.primitives[0]!.write(
    context.entry.posture,
    phases.duration / 2,
  );
  return Object.fromEntries(
    Object.entries(written.joints).filter(
      ([bone]: [string, unknown]): boolean =>
        bone.startsWith(side) && /(Thumb|Index|Middle|Ring|Little)/.test(bone),
    ),
  ) as IAutoMovieMotionHumanPosture["joints"];
}
