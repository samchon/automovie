import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetString,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { IDENTITY } from "./IDENTITY";
import { readFrameTargetAffordance } from "./readFrameTargetAffordance";

/**
 * Find where a string is stopped or sounded.
 *
 * A string's site is a bar that lies midway from the bridge to the nut. A fret
 * bar `fret<n>` shows where a fingertip stops the strings. Without one, each
 * semitone of equal temperament shortens the string by the twelfth root of 2.
 */
export function readStringFrameTargetOffset(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "subject">,
  { entity, site, fret }: IAutoMovieMotionFrameTargetString,
): IAutoMovieResult<IAutoMovieMotionFrameTargetOffset, IAutoMovieMotionError, null> {
  const string: ReturnType<typeof readFrameTargetAffordance<"length">> =
    readFrameTargetAffordance(context, { entity, site }, "length");
  if (!string.success) return string;
  if (fret === undefined) return { ...string, value: place(0) };
  const stop: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "target.fret",
    fret,
    { kind: "range", minimum: 0, maximum: null, unit: "", whole: true },
  );
  if (!stop.success) return stop;
  const bar: IAutoMovieAffordance | undefined = context
    .prop(entity)
    .prop.affordances?.find(
      ({ id }: IAutoMovieAffordance): boolean => id === `fret${fret}`,
    );
  return {
    ...string,
    value: place(
      bar === undefined
        ? string.value.length * (2 ** (-fret / 12) - 0.5)
        : AutoMovieCoreRigidTransform.prepareRelative({
            position: string.value.frame.translation,
            rotation: string.value.frame.rotation,
          })({
            position: bar.frame.translation,
            rotation: bar.frame.rotation,
          }).position.x,
    ),
  };

  /** A place this far from the string's middle toward the nut, +X to the bridge. */
  function place(x: number): IAutoMovieMotionFrameTargetOffset {
    const of: IAutoMovieMotionFrameTargetSite = { type: "site", entity, site };
    return {
      type: "offset",
      of,
      transform: {
        position: { ...IDENTITY_POSITION, x },
        rotation: { ...IDENTITY, y: 1, w: 0 },
      },
    };
  }
}

const IDENTITY_POSITION = { x: 0, y: 0, z: 0 } as const;
